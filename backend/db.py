"""
Persistence layer for IEEEfy.

Uses Supabase (see supabase_db.py) when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
are set, otherwise falls back to a local SQLite file (ieeefy.db).
"""
import json
import os
import sqlite3
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

DB_PATH = os.path.join(os.path.dirname(__file__), "ieeefy.db")
STORAGE_DIR = os.path.join(os.path.dirname(__file__), "storage")
os.makedirs(STORAGE_DIR, exist_ok=True)


def get_conn() -> sqlite3.Connection:
    os.makedirs(STORAGE_DIR, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    conn = get_conn()
    cur = conn.cursor()
    cur.executescript(
        """
        CREATE TABLE IF NOT EXISTS profiles (
            id TEXT PRIMARY KEY,
            full_name TEXT,
            email TEXT UNIQUE,
            role TEXT DEFAULT 'student',
            institution_name TEXT,
            credits_balance INTEGER DEFAULT 100,
            created_at TEXT
        );

        CREATE TABLE IF NOT EXISTS projects (
            id TEXT PRIMARY KEY,
            user_id TEXT,
            title TEXT NOT NULL,
            authors TEXT,
            template_id TEXT NOT NULL,
            target_pages INTEGER DEFAULT 6,
            github_url TEXT,
            base_paper_text TEXT,
            repo_summary_json TEXT,
            description TEXT,
            key_points_json TEXT,
            outline_script_json TEXT,
            paper_content_json TEXT,
            media_slots_json TEXT,
            latex_source TEXT,
            source_map_json TEXT,
            compiled_pdf_path TEXT,
            compiled_docx_path TEXT,
            compiled_zip_path TEXT,
            page_count INTEGER DEFAULT 1,
            similarity_score REAL DEFAULT 14.2,
            ai_score REAL DEFAULT 18.6,
            is_paid INTEGER DEFAULT 0,
            plagiarism_shield_unlocked INTEGER DEFAULT 0,
            viva_unlocked INTEGER DEFAULT 0,
            viva_tier TEXT,
            viva_data_json TEXT,
            status TEXT DEFAULT 'draft',
            created_at TEXT,
            updated_at TEXT
        );

        CREATE TABLE IF NOT EXISTS visual_edits (
            id TEXT PRIMARY KEY,
            project_id TEXT,
            page_number INTEGER,
            bounding_box_json TEXT,
            block_id TEXT,
            user_prompt TEXT,
            previous_block TEXT,
            updated_block TEXT,
            change_summary TEXT,
            created_at TEXT
        );

        CREATE TABLE IF NOT EXISTS transactions (
            id TEXT PRIMARY KEY,
            user_id TEXT,
            project_id TEXT,
            razorpay_order_id TEXT,
            razorpay_payment_id TEXT,
            amount_inr INTEGER,
            item_type TEXT,
            status TEXT DEFAULT 'pending',
            created_at TEXT
        );

        CREATE TABLE IF NOT EXISTS contact_messages (
            id TEXT PRIMARY KEY,
            user_id TEXT,
            name TEXT,
            email TEXT NOT NULL,
            message TEXT NOT NULL,
            status TEXT DEFAULT 'new',
            created_at TEXT
        );

        CREATE TABLE IF NOT EXISTS institution_inquiries (
            id TEXT PRIMARY KEY,
            institution_name TEXT NOT NULL,
            contact_name TEXT NOT NULL,
            role TEXT NOT NULL,
            email TEXT NOT NULL,
            department TEXT,
            seat_count INTEGER DEFAULT 50,
            notes TEXT,
            status TEXT DEFAULT 'pending',
            created_at TEXT
        );
        """
    )
    conn.commit()
    conn.close()


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def upsert_profile(profile: Dict[str, Any]) -> Dict[str, Any]:
    conn = get_conn()
    cur = conn.cursor()
    email = profile.get("email", "").strip().lower()
    existing = cur.execute("SELECT * FROM profiles WHERE email = ? OR id = ?", (email, profile.get("id", ""))).fetchone()
    if existing:
        pid = existing["id"]
        cur.execute(
            """UPDATE profiles SET full_name = ?, role = ?, institution_name = ? WHERE id = ?""",
            (
                profile.get("full_name") or existing["full_name"],
                profile.get("role") or existing["role"],
                profile.get("institution_name") or existing["institution_name"],
                pid,
            ),
        )
    else:
        pid = profile.get("id") or str(uuid.uuid4())
        cur.execute(
            """INSERT INTO profiles (id, full_name, email, role, institution_name, credits_balance, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            (
                pid,
                profile.get("full_name", "Researcher"),
                email or f"{pid}@ieeefy.local",
                profile.get("role", "student"),
                profile.get("institution_name", ""),
                100,
                _now(),
            ),
        )
    conn.commit()
    row = cur.execute("SELECT * FROM profiles WHERE id = ?", (pid,)).fetchone()
    conn.close()
    return dict(row)


def _row_to_project(row: sqlite3.Row) -> Dict[str, Any]:
    d = dict(row)
    json_fields = [
        ("repo_summary_json", "repo_summary", {}),
        ("key_points_json", "key_points", []),
        ("outline_script_json", "outline_script", {}),
        ("paper_content_json", "paper_content", {}),
        ("media_slots_json", "media_slots", []),
        ("source_map_json", "source_map", []),
        ("viva_data_json", "viva_data", None),
    ]
    for src, dst, default in json_fields:
        raw = d.pop(src, None)
        try:
            d[dst] = json.loads(raw) if raw else default
        except Exception:
            d[dst] = default
    d["is_paid"] = bool(d.get("is_paid"))
    d["plagiarism_shield_unlocked"] = bool(d.get("plagiarism_shield_unlocked"))
    d["viva_unlocked"] = bool(d.get("viva_unlocked"))
    return d


def create_project(data: Dict[str, Any]) -> Dict[str, Any]:
    conn = get_conn()
    cur = conn.cursor()
    pid = data.get("id") or str(uuid.uuid4())
    now = _now()
    cur.execute(
        """INSERT INTO projects (
            id, user_id, title, authors, template_id, target_pages, github_url,
            base_paper_text, repo_summary_json, description, key_points_json,
            outline_script_json, paper_content_json, media_slots_json,
            latex_source, source_map_json, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (
            pid,
            data.get("user_id", "demo-user"),
            data["title"],
            data.get("authors", "Research Team, Dept. of Computer Science"),
            data.get("template_id", "ieee_conf"),
            int(data.get("target_pages", 6)),
            data.get("github_url", ""),
            data.get("base_paper_text", ""),
            json.dumps(data.get("repo_summary", {})),
            data.get("description", ""),
            json.dumps(data.get("key_points", [])),
            json.dumps(data.get("outline_script", {})),
            json.dumps(data.get("paper_content", {})),
            json.dumps(data.get("media_slots", [])),
            data.get("latex_source", ""),
            json.dumps(data.get("source_map", [])),
            data.get("status", "draft"),
            now,
            now,
        ),
    )
    conn.commit()
    row = cur.execute("SELECT * FROM projects WHERE id = ?", (pid,)).fetchone()
    conn.close()
    return _row_to_project(row)


def get_project(project_id: str) -> Optional[Dict[str, Any]]:
    conn = get_conn()
    row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    conn.close()
    return _row_to_project(row) if row else None


def list_projects(user_id: Optional[str] = None) -> List[Dict[str, Any]]:
    conn = get_conn()
    if user_id and user_id != "all":
        rows = conn.execute(
            "SELECT * FROM projects WHERE user_id = ? OR id = 'demo-ieee-transformer' ORDER BY updated_at DESC",
            (user_id,),
        ).fetchall()
    else:
        rows = conn.execute("SELECT * FROM projects ORDER BY updated_at DESC").fetchall()
    conn.close()
    return [_row_to_project(r) for r in rows]


def delete_project(project_id: str) -> bool:
    if project_id == "demo-ieee-transformer":
        return False
    conn = get_conn()
    cur = conn.cursor()
    cur.execute("DELETE FROM visual_edits WHERE project_id = ?", (project_id,))
    cur.execute("DELETE FROM projects WHERE id = ?", (project_id,))
    deleted = cur.rowcount > 0
    conn.commit()
    conn.close()
    return deleted


def list_transactions(user_id: Optional[str] = None) -> List[Dict[str, Any]]:
    conn = get_conn()
    if user_id and user_id != "all":
        rows = conn.execute(
            "SELECT * FROM transactions WHERE user_id = ? ORDER BY created_at DESC",
            (user_id,),
        ).fetchall()
    else:
        rows = conn.execute("SELECT * FROM transactions ORDER BY created_at DESC").fetchall()
    conn.close()
    return [dict(r) for r in rows]


def update_project(project_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    conn = get_conn()
    cur = conn.cursor()
    json_map = {
        "repo_summary": "repo_summary_json",
        "key_points": "key_points_json",
        "outline_script": "outline_script_json",
        "paper_content": "paper_content_json",
        "media_slots": "media_slots_json",
        "source_map": "source_map_json",
        "viva_data": "viva_data_json",
    }
    sets = []
    vals = []
    for k, v in updates.items():
        if k in json_map:
            sets.append(f"{json_map[k]} = ?")
            vals.append(json.dumps(v))
        elif k in ("is_paid", "plagiarism_shield_unlocked", "viva_unlocked"):
            sets.append(f"{k} = ?")
            vals.append(1 if v else 0)
        else:
            sets.append(f"{k} = ?")
            vals.append(v)
    sets.append("updated_at = ?")
    vals.append(_now())
    vals.append(project_id)
    cur.execute(f"UPDATE projects SET {', '.join(sets)} WHERE id = ?", vals)
    conn.commit()
    row = cur.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    conn.close()
    return _row_to_project(row) if row else None


def add_visual_edit(edit: Dict[str, Any]) -> Dict[str, Any]:
    conn = get_conn()
    eid = str(uuid.uuid4())
    now = _now()
    conn.execute(
        """INSERT INTO visual_edits (id, project_id, page_number, bounding_box_json, block_id, user_prompt, previous_block, updated_block, change_summary, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (
            eid,
            edit["project_id"],
            edit.get("page_number", 1),
            json.dumps(edit.get("bounding_box", {})),
            edit.get("block_id", ""),
            edit.get("user_prompt", ""),
            edit.get("previous_block", ""),
            edit.get("updated_block", ""),
            edit.get("change_summary", ""),
            now,
        ),
    )
    conn.commit()
    conn.close()
    return {"id": eid, **edit, "created_at": now}


def list_visual_edits(project_id: str) -> List[Dict[str, Any]]:
    conn = get_conn()
    rows = conn.execute(
        "SELECT * FROM visual_edits WHERE project_id = ? ORDER BY created_at DESC", (project_id,)
    ).fetchall()
    conn.close()
    out = []
    for r in rows:
        d = dict(r)
        d["bounding_box"] = json.loads(d.pop("bounding_box_json", "{}") or "{}")
        out.append(d)
    return out


def create_transaction(tx: Dict[str, Any]) -> Dict[str, Any]:
    conn = get_conn()
    tid = str(uuid.uuid4())
    now = _now()
    conn.execute(
        """INSERT INTO transactions (id, user_id, project_id, razorpay_order_id, razorpay_payment_id, amount_inr, item_type, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (
            tid,
            tx.get("user_id", "demo-user"),
            tx.get("project_id"),
            tx.get("razorpay_order_id", ""),
            tx.get("razorpay_payment_id", ""),
            int(tx.get("amount_inr", 0)),
            tx.get("item_type", "base_paper"),
            tx.get("status", "pending"),
            now,
        ),
    )
    conn.commit()
    conn.close()
    return {"id": tid, **tx, "created_at": now}


def update_transaction_by_order(order_id: str, payment_id: str, status: str) -> Optional[Dict[str, Any]]:
    conn = get_conn()
    conn.execute(
        "UPDATE transactions SET razorpay_payment_id = ?, status = ? WHERE razorpay_order_id = ?",
        (payment_id, status, order_id),
    )
    conn.commit()
    row = conn.execute("SELECT * FROM transactions WHERE razorpay_order_id = ?", (order_id,)).fetchone()
    conn.close()
    return dict(row) if row else None


def save_contact_message(data: Dict[str, Any]) -> Dict[str, Any]:
    conn = get_conn()
    mid = str(uuid.uuid4())
    now = _now()
    conn.execute(
        "INSERT INTO contact_messages (id, user_id, name, email, message, status, created_at) VALUES (?, ?, ?, ?, ?, 'new', ?)",
        (mid, data.get("user_id"), data.get("name", ""), data["email"], data["message"], now),
    )
    conn.commit()
    conn.close()
    return {"id": mid, **data, "status": "new", "created_at": now}


def save_institution_inquiry(data: Dict[str, Any]) -> Dict[str, Any]:
    conn = get_conn()
    iid = str(uuid.uuid4())
    now = _now()
    conn.execute(
        """INSERT INTO institution_inquiries (id, institution_name, contact_name, role, email, department, seat_count, notes, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'received', ?)""",
        (
            iid,
            data["institution_name"],
            data["contact_name"],
            data["role"],
            data["email"],
            data.get("department", ""),
            int(data.get("seat_count", 50)),
            data.get("notes", ""),
            now,
        ),
    )
    conn.commit()
    conn.close()
    return {"id": iid, **data, "status": "received", "created_at": now}



# ─── Backend selection ───────────────────────────────────────────────────────
# Each public function below dispatches to Supabase when it is configured,
# otherwise to the SQLite implementation above. Checked per call, so the
# .env loaded by main.py is always respected.
import functools  # noqa: E402

import supabase_db  # noqa: E402

_PUBLIC = [
    "init_db",
    "delete_project",
    "list_transactions",
    "upsert_profile",
    "create_project",
    "get_project",
    "list_projects",
    "update_project",
    "add_visual_edit",
    "list_visual_edits",
    "create_transaction",
    "update_transaction_by_order",
    "save_institution_inquiry",
    "save_contact_message",
]


def _make_dispatch(name: str):
    sqlite_fn = globals()[name]

    @functools.wraps(sqlite_fn)
    def dispatch(*args, **kwargs):
        if supabase_db.is_configured():
            return getattr(supabase_db, name)(*args, **kwargs)
        return sqlite_fn(*args, **kwargs)

    return dispatch


for _name in _PUBLIC:
    globals()[_name] = _make_dispatch(_name)


def backend_name() -> str:
    return "supabase" if supabase_db.is_configured() else "sqlite"
