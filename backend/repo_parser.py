"""
GitHub repository parser, ZIP archive extractor, and Base Paper PDF text extractor.
Filters out node_modules, binaries, lockfiles, and oversized assets.
"""
import io
import os
import re
import zipfile
from typing import Dict, Any, List, Optional
from urllib.parse import urlparse

import httpx
from pypdf import PdfReader

IGNORED_DIRS = {
    "node_modules", ".git", ".next", "dist", "build", "__pycache__", ".venv",
    "venv", "coverage", ".idea", ".vscode", "target", "out", "vendor"
}

IGNORED_EXTENSIONS = {
    ".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".svg", ".pdf",
    ".zip", ".tar", ".gz", ".woff", ".woff2", ".ttf", ".eot", ".mp4",
    ".mp3", ".exe", ".dll", ".so", ".dylib", ".pyc", ".class", ".lock"
}

IGNORED_FILES = {
    "package-lock.json", "yarn.lock", "pnpm-lock.yaml", "poetry.lock",
    "Cargo.lock", "composer.lock", ".DS_Store"
}

PRIORITY_FILES = {
    "readme.md", "package.json", "requirements.txt", "pyproject.toml",
    "main.py", "app.py", "server.py", "index.ts", "index.js", "app.tsx",
    "page.tsx", "model.py", "train.py", "schema.sql", "dockerfile"
}


def _should_keep_path(rel_path: str) -> bool:
    parts = rel_path.replace("\\", "/").split("/")
    for part in parts[:-1]:
        if part in IGNORED_DIRS or part.startswith("."):
            return False
    filename = parts[-1]
    if filename in IGNORED_FILES:
        return False
    _, ext = os.path.splitext(filename.lower())
    if ext in IGNORED_EXTENSIONS:
        return False
    return True


def _score_file(rel_path: str) -> int:
    name = os.path.basename(rel_path).lower()
    if name in PRIORITY_FILES:
        return 100
    if any(k in rel_path.lower() for k in ("src/", "app/", "core/", "model", "engine", "api/")):
        return 50
    if name.endswith((".py", ".ts", ".tsx", ".js", ".jsx", ".rs", ".go", ".java", ".cpp", ".c")):
        return 30
    return 10


def extract_pdf_text(pdf_bytes: bytes, max_chars: int = 16000) -> Dict[str, Any]:
    try:
        reader = PdfReader(io.BytesIO(pdf_bytes))
        pages_text: List[str] = []
        total_chars = 0
        for idx, page in enumerate(reader.pages):
            txt = page.extract_text() or ""
            txt = re.sub(r"\s+", " ", txt).strip()
            if txt:
                pages_text.append(f"[Page {idx + 1}] {txt}")
                total_chars += len(txt)
            if total_chars >= max_chars:
                break
        combined = "\n\n".join(pages_text)[:max_chars]
        return {
            "page_count": len(reader.pages),
            "text": combined,
            "char_count": len(combined),
        }
    except Exception as e:
        return {
            "page_count": 0,
            "text": "",
            "char_count": 0,
            "error": str(e),
        }


def parse_zip_repo(zip_bytes: bytes, max_files: int = 18, max_chars: int = 18000) -> Dict[str, Any]:
    tree: List[str] = []
    candidates: List[tuple] = []
    with zipfile.ZipFile(io.BytesIO(zip_bytes)) as zf:
        for info in zf.infolist():
            if info.is_dir() or info.file_size > 200_000:
                continue
            rel_path = info.filename
            if not _should_keep_path(rel_path):
                continue
            tree.append(rel_path)
            candidates.append((_score_file(rel_path), rel_path, info))

        candidates.sort(key=lambda x: (-x[0], x[1]))
        snippets: List[Dict[str, str]] = []
        used_chars = 0
        for _, rel_path, info in candidates[:max_files]:
            try:
                raw = zf.read(info).decode("utf-8", errors="ignore")
                excerpt = raw[:2200]
                if used_chars + len(excerpt) > max_chars:
                    break
                snippets.append({"path": rel_path, "content": excerpt})
                used_chars += len(excerpt)
            except Exception:
                continue

    return {
        "source": "zip",
        "file_count": len(tree),
        "tree": tree[:80],
        "snippets": snippets,
    }


async def parse_github_repo(github_url: str, max_files: int = 14, max_chars: int = 16000) -> Dict[str, Any]:
    if not github_url or "github.com" not in github_url:
        return {"source": "none", "file_count": 0, "tree": [], "snippets": []}

    parsed = urlparse(github_url.strip())
    parts = [p for p in parsed.path.strip("/").split("/") if p]
    if len(parts) < 2:
        return {"source": "github", "error": "Invalid GitHub repository URL", "tree": [], "snippets": []}

    owner, repo = parts[0], parts[1].replace(".git", "")
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "IEEEfy-RepoParser/1.0"}

    async with httpx.AsyncClient(timeout=15.0, headers=headers) as client:
        repo_resp = await client.get(f"https://api.github.com/repos/{owner}/{repo}")
        if repo_resp.status_code != 200:
            return {
                "source": "github",
                "repo": f"{owner}/{repo}",
                "error": f"GitHub API returned {repo_resp.status_code}. Ensure the repository is public.",
                "tree": [],
                "snippets": [],
            }
        repo_meta = repo_resp.json()
        default_branch = repo_meta.get("default_branch", "main")

        tree_resp = await client.get(
            f"https://api.github.com/repos/{owner}/{repo}/git/trees/{default_branch}?recursive=1"
        )
        if tree_resp.status_code != 200:
            return {
                "source": "github",
                "repo": f"{owner}/{repo}",
                "description": repo_meta.get("description", ""),
                "language": repo_meta.get("language", ""),
                "tree": [],
                "snippets": [],
            }

        items = tree_resp.json().get("tree", [])
        filtered_paths = [
            item["path"]
            for item in items
            if item.get("type") == "blob" and item.get("size", 0) < 180_000 and _should_keep_path(item["path"])
        ]
        scored = sorted(filtered_paths, key=lambda p: (-_score_file(p), p))

        snippets: List[Dict[str, str]] = []
        used_chars = 0
        for path in scored[:max_files]:
            raw_url = f"https://raw.githubusercontent.com/{owner}/{repo}/{default_branch}/{path}"
            try:
                f_resp = await client.get(raw_url)
                if f_resp.status_code == 200:
                    excerpt = f_resp.text[:2200]
                    if used_chars + len(excerpt) > max_chars:
                        break
                    snippets.append({"path": path, "content": excerpt})
                    used_chars += len(excerpt)
            except Exception:
                continue

        return {
            "source": "github",
            "repo": f"{owner}/{repo}",
            "description": repo_meta.get("description", ""),
            "language": repo_meta.get("language", ""),
            "stars": repo_meta.get("stargazers_count", 0),
            "file_count": len(filtered_paths),
            "tree": filtered_paths[:80],
            "snippets": snippets,
        }

