"""
IEEEfy FastAPI Microservice — Document Synthesis, Compilation, Snipping-Tool Patching,
Antigravity Plagiarism Shield, Viva Prep Studio, and Razorpay Fulfillment.
"""
import hashlib
import hmac
import json
import os
import uuid
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel

load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

import ai_engine
import compiler
import db
import repo_parser
from templates_catalog import TEMPLATES, get_template

app = FastAPI(title="IEEEfy Document & AI Engine", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    # Return JSON (which passes through the CORS middleware) instead of a bare 500,
    # so the browser shows the real error rather than a CORS "Failed to fetch".
    import logging
    import traceback

    logging.getLogger("ieeefy").error("Unhandled error on %s %s\n%s", request.method, request.url.path, traceback.format_exc())
    # Exception handlers run outside CORSMiddleware, so add the header here (CORS allows all origins).
    return JSONResponse(
        status_code=500,
        content={"detail": f"Internal error: {type(exc).__name__}: {exc}"},
        headers={"Access-Control-Allow-Origin": request.headers.get("origin") or "*"},
    )


@app.on_event("startup")
def startup_event():
    db.init_db()
    _seed_demo_project_if_empty()


def _seed_demo_project_if_empty():
    if db.list_projects("all"):
        return
    demo_id = "demo-ieee-transformer"
    sections = [
        {
            "block_id": "blk_sec_1",
            "heading": "I. INTRODUCTION",
            "content": (
                "Distributed edge inference pipelines increasingly require deterministic latency guarantees under variable thermal and bandwidth envelopes. Conventional cloud-offload architectures introduce round-trip jitter exceeding 140 ms on congested cellular links, degrading real-time industrial telemetry and autonomous vision feedback.\n\n"
                "This paper presents TensorMesh-Lite, an adaptive layer-splitting scheduler that partitions transformer encoder blocks across heterogeneous micro-NPUs and local gateway nodes. Unlike static graph compilers, our runtime profiles per-layer activation entropy every 500 frames and migrates attention heads dynamically without dropping frame continuity [1], [2]."
            ),
            "equation": "",
        },
        {
            "block_id": "blk_sec_2",
            "heading": "II. RELATED WORK",
            "content": (
                "Prior split-computing frameworks such as Neurosurgeon [1] and BottleNet++ [2] optimize static partition points over convolutional backbones using offline regression curves. While effective for ResNet-class topologies, static cuts fail to capture quadratic key-value cache growth in multi-head self-attention layers.\n\n"
                "Recent speculative decoding and token-pruning methods [3] reduce decoder memory pressure but remain bound to single-device execution. Our formulation integrates network-aware activation quantization with live head-level offloading."
            ),
            "equation": "",
        },
        {
            "block_id": "blk_sec_3",
            "heading": "III. SYSTEM ARCHITECTURE & METHODOLOGY",
            "content": (
                "The TensorMesh-Lite runtime comprises three decoupled planes: (a) a Telemetry Profiler monitoring NPU queue depth and Wi-Fi RTT, (b) an Integer Linear Partition Solver that selects the optimal cut index k*, and (c) an FP8 Activation Serializer over zero-copy gRPC streams.\n\n"
                "At each scheduling epoch, the partition cost function minimizes combined compute and serialization delay across the candidate split boundary:"
            ),
            "equation": "L(k) = sum_{i=1}^{k} T_edge(i) + (B_act(k) / R_link) + sum_{j=k+1}^{N} T_gw(j)",
        },
        {
            "block_id": "blk_sec_4",
            "heading": "IV. EXPERIMENTAL EVALUATION",
            "content": (
                "We benchmarked TensorMesh-Lite on a cluster comprising four Jetson Orin Nano nodes paired with an x86-64 gateway over 5 GHz Wi-Fi 6. Across ViT-Base and DistilBERT workloads, dynamic partitioning lowered p99 inference latency by 38.4% relative to edge-only execution while maintaining top-1 classification accuracy within 0.27% of full-precision FP16 baselines.\n\n"
                "Under simulated packet-loss bursts of 4%, adaptive FP8 fallback preserved 29.8 FPS throughput without buffer stalls, validating the robustness of the dual-plane feedback loop."
            ),
            "equation": "",
        },
        {
            "block_id": "blk_sec_5",
            "heading": "V. CONCLUSION",
            "content": (
                "TensorMesh-Lite demonstrates that telemetry-driven transformer partitioning achieves near-cloud throughput with edge-grade determinism. Future work will extend the partition solver to multi-hop mesh topologies and energy-harvesting sensor clusters."
            ),
            "equation": "",
        },
    ]
    paper_content = {
        "title": "TensorMesh-Lite: Telemetry-Driven Transformer Partitioning for Deterministic Edge Inference",
        "authors": "Aarav Sharma, Priya Nair, Dr. R. Venkatesh — Dept. of Computer Science & Engineering",
        "abstract": (
            "Edge transformer deployment faces strict memory and latency ceilings that static model partitioning fails to satisfy under fluctuating wireless channels. "
            "We propose TensorMesh-Lite, a telemetry-driven layer-splitting scheduler that dynamically migrates attention blocks between embedded NPUs and local gateways using an online latency-bandwidth cost model and FP8 activation compression. "
            "Evaluated on Jetson Orin Nano nodes across vision and language workloads, our architecture reduces p99 tail latency by 38.4% compared to local-only inference with negligible 0.27% accuracy drift."
        ),
        "keywords": ["Edge Intelligence", "Model Partitioning", "Transformers", "FP8 Quantization", "Deterministic Latency"],
        "sections": sections,
        "references": [
            "Y. Kang et al., 'Neurosurgeon: Collaborative Intelligence Between the Cloud and Mobile Edge,' ASPLOS, pp. 615-629, 2017.",
            "J. Shao and J. Zhang, 'BottleNet++: An End-to-End Approach for Feature Compression in Device-Edge Co-Inference,' IEEE ICC Workshops, 2020.",
            "Y. Leviathan et al., 'Fast Inference from Transformers via Speculative Decoding,' ICML, pp. 19274-19286, 2023.",
        ],
    }
    proj_dir = os.path.join(db.STORAGE_DIR, demo_id)
    os.makedirs(proj_dir, exist_ok=True)
    fig_path = os.path.join(proj_dir, "fig_1.png")
    ai_engine._render_fallback_diagram("Fig. 1. TensorMesh-Lite Adaptive Split Pipeline", fig_path)
    figures = [
        {
            "id": "fig_1",
            "title": "TensorMesh-Lite Adaptive Split Pipeline",
            "caption": "Fig. 1. End-to-end adaptive layer partitioning and FP8 serialization architecture.",
            "filename": "fig_1.png",
            "file_path": fig_path,
            "after_section_index": 2,
            "source": "ai_generated",
        }
    ]
    compiled = compiler.compile_project_outputs(
        proj_dir,
        {
            "template_id": "ieee_conf",
            "title": paper_content["title"],
            "authors": paper_content["authors"],
            "abstract": paper_content["abstract"],
            "keywords": paper_content["keywords"],
            "sections": sections,
            "figures": figures,
            "references": paper_content["references"],
        },
        watermark_preview=False,
    )
    db.create_project({
        "id": demo_id,
        "user_id": "demo-user",
        "title": paper_content["title"],
        "authors": paper_content["authors"],
        "template_id": "ieee_conf",
        "target_pages": 6,
        "github_url": "https://github.com/fastapi/fastapi",
        "description": "Telemetry-driven layer splitting for edge transformers with FP8 activation compression.",
        "key_points": [
            "38.4% p99 latency reduction on Jetson Orin Nano",
            "Online Integer Linear Partition Solver",
            "Zero-copy gRPC FP8 activation streaming",
        ],
        "outline_script": {
            "refined_title": paper_content["title"],
            "abstract_angle": paper_content["abstract"],
            "keywords": paper_content["keywords"],
            "sections": [{"block_id": s["block_id"], "heading": s["heading"], "purpose": "Core manuscript section", "target_words": 420} for s in sections],
            "media_slots": figures,
        },
        "paper_content": paper_content,
        "media_slots": figures,
        "latex_source": compiled["latex_source"],
        "source_map": compiled["source_map"],
        "status": "plagiarism_cleared",
    })
    db.update_project(demo_id, {
        "compiled_pdf_path": compiled["pdf_path"],
        "compiled_docx_path": compiled["docx_path"],
        "compiled_zip_path": compiled["zip_path"],
        "page_count": compiled["page_count"],
        "similarity_score": 6.4,
        "ai_score": 8.1,
        "is_paid": True,
        "plagiarism_shield_unlocked": True,
        "viva_unlocked": True,
        "viva_tier": "solo",
    })


@app.get("/health")
def health():
    return {
        "status": "ok",
        "openai_configured": bool(os.getenv("OPENAI_API_KEY")),
        "razorpay_configured": bool(os.getenv("RAZORPAY_KEY_ID")),
        "database": db.backend_name(),
    }


@app.get("/api/templates")
def get_templates():
    return {"templates": TEMPLATES}


@app.get("/api/templates/{template_id}/sample.pdf")
def get_template_sample_pdf(template_id: str):
    tpl = get_template(template_id)
    samples_dir = os.path.join(db.STORAGE_DIR, "_template_samples")
    os.makedirs(samples_dir, exist_ok=True)
    pdf_path = os.path.join(samples_dir, f"{tpl['id']}.pdf")
    if not os.path.exists(pdf_path):
        compiler.compile_pdf_reportlab(
            output_pdf_path=pdf_path,
            template_id=tpl["id"],
            title=f"Sample Manuscript in {tpl['name']}",
            authors="A. Researcher, B. Engineer — Department of Computer Science",
            abstract=(
                f"This live compiled sample demonstrates the exact column geometry, heading hierarchy, "
                f"and mathematical typography of the {tpl['name']} ({tpl['document_class']}) layout."
            ),
            keywords=["Academic Typesetting", tpl["publisher"], "LaTeX", "Reproducible Research"],
            sections=[
                {
                    "block_id": "blk_sec_1",
                    "heading": "I. INTRODUCTION",
                    "content": (
                        "Modern engineering manuscripts demand consistent typographic spacing, balanced column gutters, "
                        "and unambiguous equation numbering. This sample page is compiled directly by IEEEfy's typesetting pipeline."
                    ),
                    "equation": "T_compile = T_parse + T_typeset + T_map",
                },
                {
                    "block_id": "blk_sec_2",
                    "heading": "II. SYSTEM DESIGN & EVALUATION",
                    "content": (
                        "Each manuscript block maps deterministically to its visual coordinates on the rendered page, "
                        "allowing surgical edits without disturbing surrounding columns or bibliography citations [1]."
                    ),
                    "equation": "",
                },
            ],
            figures=[],
            references=[
                "IEEE Editorial Style Manual for Authors, IEEE Publishing Operations, 2024.",
                "L. Lamport, LaTeX: A Document Preparation System, Addison-Wesley, 1994.",
            ],
            watermark_preview=False,
        )
    return FileResponse(pdf_path, media_type="application/pdf", filename=f"{tpl['id']}_sample.pdf")


class AuthSyncReq(BaseModel):
    id: Optional[str] = None
    email: str
    full_name: Optional[str] = "Researcher"
    role: Optional[str] = "student"
    institution_name: Optional[str] = ""


@app.post("/api/auth/sync")
def sync_profile(req: AuthSyncReq):
    profile = db.upsert_profile(req.model_dump())
    return {"profile": profile}


@app.get("/api/projects")
def list_projects(user_id: Optional[str] = None):
    projects = db.list_projects(user_id)
    # Strip heavy base_paper_text from list view
    slim = []
    for p in projects:
        item = dict(p)
        item.pop("base_paper_text", None)
        item.pop("latex_source", None)
        slim.append(item)
    return {"projects": slim}


@app.get("/api/projects/{project_id}")
def get_project_detail(project_id: str):
    proj = db.get_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    edits = db.list_visual_edits(project_id)
    return {"project": proj, "visual_edits": edits}


@app.delete("/api/projects/{project_id}")
def delete_project_route(project_id: str):
    if project_id == "demo-ieee-transformer":
        raise HTTPException(status_code=400, detail="The public sample project cannot be deleted.")
    ok = db.delete_project(project_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Project not found")
    proj_dir = os.path.realpath(os.path.join(db.STORAGE_DIR, project_id))
    storage_root = os.path.realpath(db.STORAGE_DIR)
    if proj_dir.startswith(storage_root + os.sep) and os.path.isdir(proj_dir):
        import shutil
        shutil.rmtree(proj_dir, ignore_errors=True)
    return {"deleted": True, "project_id": project_id}


class DuplicateReq(BaseModel):
    user_id: Optional[str] = None


@app.post("/api/projects/{project_id}/duplicate")
def duplicate_project_route(project_id: str, req: DuplicateReq):
    proj = db.get_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    new_id = str(uuid.uuid4())
    copy_data = {
        "id": new_id,
        "user_id": req.user_id or proj.get("user_id", "demo-user"),
        "title": f"{proj['title']} (Copy)",
        "authors": proj.get("authors", ""),
        "template_id": proj.get("template_id", "ieee_conf"),
        "target_pages": proj.get("target_pages", 6),
        "github_url": proj.get("github_url", ""),
        "base_paper_text": proj.get("base_paper_text", ""),
        "repo_summary": proj.get("repo_summary", {}),
        "description": proj.get("description", ""),
        "key_points": proj.get("key_points", []),
        "outline_script": proj.get("outline_script", {}),
        "paper_content": proj.get("paper_content", {}),
        "media_slots": [],
        "status": "drafting",
    }
    created = db.create_project(copy_data)
    paper = created.get("paper_content") or {}
    if paper.get("sections"):
        compiled = compiler.compile_project_outputs(
            os.path.join(db.STORAGE_DIR, new_id),
            {
                "template_id": created.get("template_id", "ieee_conf"),
                "title": paper.get("title", created["title"]),
                "authors": paper.get("authors", created.get("authors", "")),
                "abstract": paper.get("abstract", ""),
                "keywords": paper.get("keywords", []),
                "sections": paper.get("sections", []),
                "figures": [],
                "references": paper.get("references", []),
            },
            watermark_preview=True,
        )
        created = db.update_project(new_id, {
            "latex_source": compiled["latex_source"],
            "source_map": compiled["source_map"],
            "compiled_pdf_path": compiled["pdf_path"],
            "compiled_docx_path": compiled["docx_path"],
            "compiled_zip_path": compiled["zip_path"],
            "page_count": compiled["page_count"],
        })
    return {"project": created}


class UpdateContentReq(BaseModel):
    block_id: str
    heading: Optional[str] = None
    content: str
    change_summary: Optional[str] = "Edited manually in Studio"


@app.patch("/api/projects/{project_id}/content")
def update_block_content(project_id: str, req: UpdateContentReq):
    proj = db.get_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    paper = dict(proj.get("paper_content") or {})
    sections = list(paper.get("sections", []))
    previous_block = ""

    if req.block_id == "blk_abstract":
        previous_block = paper.get("abstract", "")
        paper["abstract"] = req.content
    elif req.block_id == "blk_title":
        previous_block = paper.get("title", proj["title"])
        paper["title"] = req.content.strip()
    else:
        idx = next((i for i, s in enumerate(sections) if s.get("block_id") == req.block_id), None)
        if idx is None:
            raise HTTPException(status_code=404, detail="Section block not found")
        sec = dict(sections[idx])
        previous_block = sec.get("content", "")
        if req.heading is not None:
            sec["heading"] = req.heading
        sec["content"] = req.content
        sections[idx] = sec
        paper["sections"] = sections

    ready_figures = [f for f in proj.get("media_slots", []) if f.get("file_path") and os.path.exists(f["file_path"])]
    compiled = compiler.compile_project_outputs(
        os.path.join(db.STORAGE_DIR, project_id),
        {
            "template_id": proj.get("template_id", "ieee_conf"),
            "title": paper.get("title", proj["title"]),
            "authors": paper.get("authors", proj.get("authors", "")),
            "abstract": paper.get("abstract", ""),
            "keywords": paper.get("keywords", []),
            "sections": paper.get("sections", []),
            "figures": ready_figures,
            "references": paper.get("references", []),
        },
        watermark_preview=not proj.get("is_paid", False),
    )

    db.add_visual_edit({
        "project_id": project_id,
        "page_number": 1,
        "bounding_box": {},
        "block_id": req.block_id,
        "user_prompt": req.change_summary or "Manual edit",
        "previous_block": previous_block,
        "updated_block": req.content,
        "change_summary": req.change_summary or "Edited manually in Studio",
    })

    updated = db.update_project(project_id, {
        "title": paper.get("title", proj["title"]),
        "paper_content": paper,
        "latex_source": compiled["latex_source"],
        "source_map": compiled["source_map"],
        "compiled_pdf_path": compiled["pdf_path"],
        "compiled_docx_path": compiled["docx_path"],
        "compiled_zip_path": compiled["zip_path"],
        "page_count": compiled["page_count"],
        "status": "refining",
    })
    return {"project": updated, "visual_edits": db.list_visual_edits(project_id)}


@app.get("/api/transactions")
def get_transactions(user_id: Optional[str] = None):
    return {"transactions": db.list_transactions(user_id)}


@app.post("/api/wizard/ingest")
async def wizard_ingest(
    title: str = Form(...),
    authors: str = Form("Author Name, Dept. of Engineering"),
    template_id: str = Form("ieee_conf"),
    target_pages: int = Form(6),
    github_url: str = Form(""),
    description: str = Form(""),
    key_points_json: str = Form("[]"),
    user_id: str = Form("demo-user"),
    base_pdf: Optional[UploadFile] = File(None),
    repo_zip: Optional[UploadFile] = File(None),
):
    try:
        key_points = json.loads(key_points_json) if key_points_json else []
    except Exception:
        key_points = []

    base_text = ""
    if base_pdf is not None:
        pdf_bytes = await base_pdf.read()
        if pdf_bytes:
            extracted = repo_parser.extract_pdf_text(pdf_bytes)
            base_text = extracted.get("text", "")

    repo_data: Dict[str, Any] = {"source": "none", "tree": [], "snippets": []}
    if repo_zip is not None:
        z_bytes = await repo_zip.read()
        if z_bytes:
            repo_data = repo_parser.parse_zip_repo(z_bytes)
    elif github_url.strip():
        repo_data = await repo_parser.parse_github_repo(github_url.strip())

    outline = ai_engine.generate_outline_and_slots(
        title=title,
        template_id=template_id,
        target_pages=target_pages,
        description=description,
        key_points=key_points,
        repo_data=repo_data,
        base_paper_text=base_text,
    )

    slots = []
    for idx, s in enumerate(outline.get("media_slots", [])):
        slots.append({
            "id": s.get("id", f"fig_{idx + 1}"),
            "title": s.get("title", f"Figure {idx + 1}"),
            "caption": s.get("caption", f"Fig. {idx + 1}. Technical illustration."),
            "slot_type": s.get("slot_type", "architecture_diagram"),
            "after_section_index": s.get("after_section_index", min(idx + 2, 4)),
            "diagram_spec": s.get("diagram_spec", ""),
            "filename": f"{s.get('id', f'fig_{idx + 1}')}.png",
            "file_path": "",
            "source": "pending",
        })

    project = db.create_project({
        "user_id": user_id,
        "title": outline.get("refined_title") or title,
        "authors": authors,
        "template_id": template_id,
        "target_pages": target_pages,
        "github_url": github_url,
        "base_paper_text": base_text,
        "repo_summary": repo_data,
        "description": description,
        "key_points": key_points,
        "outline_script": outline,
        "media_slots": slots,
        "status": "outlined",
    })
    return {"project": project}


@app.post("/api/projects/{project_id}/slots/{slot_id}/upload")
async def upload_slot_image(project_id: str, slot_id: str, file: UploadFile = File(...), caption: str = Form("")):
    proj = db.get_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    proj_dir = os.path.join(db.STORAGE_DIR, project_id)
    os.makedirs(proj_dir, exist_ok=True)
    ext = os.path.splitext(file.filename or "figure.png")[1] or ".png"
    filename = f"{slot_id}{ext}"
    out_path = os.path.join(proj_dir, filename)
    data = await file.read()
    with open(out_path, "wb") as f:
        f.write(data)

    slots = proj.get("media_slots", [])
    updated = False
    for s in slots:
        if s.get("id") == slot_id:
            s["filename"] = filename
            s["file_path"] = out_path
            s["source"] = "user_upload"
            if caption.strip():
                s["caption"] = caption.strip()
            updated = True
    if not updated:
        slots.append({
            "id": slot_id,
            "title": caption or "Uploaded Figure",
            "caption": caption or "Fig. Uploaded technical artifact.",
            "filename": filename,
            "file_path": out_path,
            "after_section_index": 2,
            "source": "user_upload",
        })
    proj = db.update_project(project_id, {"media_slots": slots})
    return {"project": proj, "slot_id": slot_id}


class GenerateDiagramReq(BaseModel):
    slot_id: str
    custom_spec: Optional[str] = None


@app.post("/api/projects/{project_id}/slots/generate-ai")
def generate_slot_diagram_ai(project_id: str, req: GenerateDiagramReq):
    proj = db.get_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    slots = proj.get("media_slots", [])
    target = next((s for s in slots if s.get("id") == req.slot_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Media slot not found")

    proj_dir = os.path.join(db.STORAGE_DIR, project_id)
    out_path = os.path.join(proj_dir, f"{req.slot_id}.png")
    res = ai_engine.generate_ai_diagram(
        slot_title=target.get("title", "System Diagram"),
        diagram_spec=req.custom_spec or target.get("diagram_spec", target.get("caption", "")),
        paper_title=proj["title"],
        description=proj.get("description", ""),
        output_path=out_path,
    )
    target["filename"] = f"{req.slot_id}.png"
    target["file_path"] = out_path
    target["source"] = "ai_generated"
    proj = db.update_project(project_id, {"media_slots": slots})
    return {"project": proj, "diagram_result": res}


@app.get("/api/projects/{project_id}/media/{filename}")
def get_project_media(project_id: str, filename: str):
    path = os.path.join(db.STORAGE_DIR, project_id, os.path.basename(filename))
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Media file not found")
    return FileResponse(path)


class SynthesizeReq(BaseModel):
    outline_override: Optional[Dict[str, Any]] = None
    template_id: Optional[str] = None
    target_pages: Optional[int] = None


@app.post("/api/projects/{project_id}/synthesize")
def synthesize_and_compile(project_id: str, req: SynthesizeReq):
    proj = db.get_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")

    outline = req.outline_override or proj.get("outline_script", {})
    template_id = req.template_id or proj.get("template_id", "ieee_conf")
    target_pages = req.target_pages or proj.get("target_pages", 6)

    paper_content = ai_engine.synthesize_paper_blocks(
        title=proj["title"],
        authors=proj.get("authors", "Research Author"),
        template_id=template_id,
        target_pages=target_pages,
        description=proj.get("description", ""),
        key_points=proj.get("key_points", []),
        outline=outline,
        repo_data=proj.get("repo_summary"),
        base_paper_text=proj.get("base_paper_text", ""),
    )

    sections = paper_content.get("sections", [])
    combined_text = paper_content.get("abstract", "") + "\n" + "\n".join(s.get("content", "") for s in sections)
    scores = ai_engine.analyze_plagiarism_and_ai(combined_text, proj.get("base_paper_text", ""))

    # Ensure uploaded/generated figures are passed to compiler
    ready_figures = [f for f in proj.get("media_slots", []) if f.get("file_path") and os.path.exists(f["file_path"])]

    proj_dir = os.path.join(db.STORAGE_DIR, project_id)
    compiled = compiler.compile_project_outputs(
        proj_dir,
        {
            "template_id": template_id,
            "title": paper_content.get("title", proj["title"]),
            "authors": paper_content.get("authors", proj.get("authors", "")),
            "abstract": paper_content.get("abstract", ""),
            "keywords": paper_content.get("keywords", []),
            "sections": sections,
            "figures": ready_figures,
            "references": paper_content.get("references", []),
        },
        watermark_preview=not proj.get("is_paid", False),
    )

    updated = db.update_project(project_id, {
        "title": paper_content.get("title", proj["title"]),
        "template_id": template_id,
        "target_pages": target_pages,
        "outline_script": outline,
        "paper_content": paper_content,
        "latex_source": compiled["latex_source"],
        "source_map": compiled["source_map"],
        "compiled_pdf_path": compiled["pdf_path"],
        "compiled_docx_path": compiled["docx_path"],
        "compiled_zip_path": compiled["zip_path"],
        "page_count": compiled["page_count"],
        "similarity_score": scores["similarity_score"],
        "ai_score": scores["ai_score"],
        "status": "drafting",
    })
    return {"project": updated, "scores": scores, "compiler": compiled["compiler"]}


@app.post("/api/projects/{project_id}/recompile")
def recompile_project(project_id: str):
    proj = db.get_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    paper = proj.get("paper_content", {})
    ready_figures = [f for f in proj.get("media_slots", []) if f.get("file_path") and os.path.exists(f["file_path"])]
    proj_dir = os.path.join(db.STORAGE_DIR, project_id)
    compiled = compiler.compile_project_outputs(
        proj_dir,
        {
            "template_id": proj.get("template_id", "ieee_conf"),
            "title": paper.get("title", proj["title"]),
            "authors": paper.get("authors", proj.get("authors", "")),
            "abstract": paper.get("abstract", ""),
            "keywords": paper.get("keywords", []),
            "sections": paper.get("sections", []),
            "figures": ready_figures,
            "references": paper.get("references", []),
        },
        watermark_preview=not proj.get("is_paid", False),
    )
    updated = db.update_project(project_id, {
        "latex_source": compiled["latex_source"],
        "source_map": compiled["source_map"],
        "compiled_pdf_path": compiled["pdf_path"],
        "compiled_docx_path": compiled["docx_path"],
        "compiled_zip_path": compiled["zip_path"],
        "page_count": compiled["page_count"],
    })
    return {"project": updated}


class VisualPatchReq(BaseModel):
    page_number: int
    bounding_box: Dict[str, float]  # normalized {x, y, width, height} in [0..1]
    user_prompt: str
    block_id: Optional[str] = None


def _match_block_from_box(source_map: List[Dict[str, Any]], page: int, box: Dict[str, float]) -> str:
    bx, by = box.get("x", 0.0), box.get("y", 0.0)
    bw, bh = max(0.01, box.get("width", 0.1)), max(0.01, box.get("height", 0.1))
    bx2, by2 = bx + bw, by + bh

    best_id = "blk_sec_1"
    best_overlap = -1.0
    for item in source_map:
        if item.get("page") != page:
            continue
        ix, iy = item.get("x", 0), item.get("y", 0)
        ix2, iy2 = ix + item.get("width", 0), iy + item.get("height", 0)
        ox = max(0.0, min(bx2, ix2) - max(bx, ix))
        oy = max(0.0, min(by2, iy2) - max(by, iy))
        area = ox * oy
        if area > best_overlap:
            best_overlap = area
            best_id = item.get("block_id", "blk_sec_1")

    if best_overlap <= 0:
        # Fallback to nearest block on page
        cx, cy = bx + bw / 2.0, by + bh / 2.0
        best_dist = 999.0
        for item in source_map:
            if item.get("page") != page:
                continue
            icx = item.get("x", 0) + item.get("width", 0) / 2.0
            icy = item.get("y", 0) + item.get("height", 0) / 2.0
            d = (cx - icx) ** 2 + (cy - icy) ** 2
            if d < best_dist:
                best_dist = d
                best_id = item.get("block_id", "blk_sec_1")
    return best_id


@app.post("/api/projects/{project_id}/visual-patch")
def visual_snip_patch(project_id: str, req: VisualPatchReq):
    proj = db.get_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")

    paper = dict(proj.get("paper_content") or {})
    sections = list(paper.get("sections", []))
    source_map = proj.get("source_map", [])
    target_block_id = req.block_id or _match_block_from_box(source_map, req.page_number, req.bounding_box)

    previous_block = ""
    updated_block = ""
    change_summary = ""

    if target_block_id == "blk_abstract":
        previous_block = paper.get("abstract", "")
        res = ai_engine.surgical_patch_block(
            block_id="blk_abstract",
            current_heading="Abstract",
            current_content=previous_block,
            user_instruction=req.user_prompt,
            paper_title=proj["title"],
        )
        updated_block = res.get("updated_content", previous_block)
        change_summary = res.get("change_summary", "Abstract updated.")
        paper["abstract"] = updated_block
    elif target_block_id == "blk_title":
        previous_block = paper.get("title", proj["title"])
        res = ai_engine.surgical_patch_block(
            block_id="blk_title",
            current_heading="Title",
            current_content=previous_block,
            user_instruction=req.user_prompt,
            paper_title=proj["title"],
        )
        updated_block = res.get("updated_content", previous_block).strip()
        change_summary = res.get("change_summary", "Title updated.")
        paper["title"] = updated_block
    else:
        sec_idx = next((i for i, s in enumerate(sections) if s.get("block_id") == target_block_id), 0)
        if not sections:
            raise HTTPException(status_code=400, detail="Project has no synthesized sections yet.")
        target_sec = dict(sections[sec_idx])
        previous_block = target_sec.get("content", "")
        surrounding = ""
        if sec_idx > 0:
            surrounding += sections[sec_idx - 1].get("content", "")[:500]
        res = ai_engine.surgical_patch_block(
            block_id=target_sec.get("block_id", "blk_sec_1"),
            current_heading=target_sec.get("heading", ""),
            current_content=previous_block,
            user_instruction=req.user_prompt,
            paper_title=proj["title"],
            surrounding_context=surrounding,
        )
        updated_block = res.get("updated_content", previous_block)
        change_summary = res.get("change_summary", "Section surgically patched.")
        target_sec["heading"] = res.get("updated_heading", target_sec.get("heading"))
        target_sec["content"] = updated_block
        sections[sec_idx] = target_sec
        paper["sections"] = sections

    # Recompile cleanly
    ready_figures = [f for f in proj.get("media_slots", []) if f.get("file_path") and os.path.exists(f["file_path"])]
    proj_dir = os.path.join(db.STORAGE_DIR, project_id)
    compiled = compiler.compile_project_outputs(
        proj_dir,
        {
            "template_id": proj.get("template_id", "ieee_conf"),
            "title": paper.get("title", proj["title"]),
            "authors": paper.get("authors", proj.get("authors", "")),
            "abstract": paper.get("abstract", ""),
            "keywords": paper.get("keywords", []),
            "sections": paper.get("sections", []),
            "figures": ready_figures,
            "references": paper.get("references", []),
        },
        watermark_preview=not proj.get("is_paid", False),
    )

    db.add_visual_edit({
        "project_id": project_id,
        "page_number": req.page_number,
        "bounding_box": req.bounding_box,
        "block_id": target_block_id,
        "user_prompt": req.user_prompt,
        "previous_block": previous_block,
        "updated_block": updated_block,
        "change_summary": change_summary,
    })

    updated = db.update_project(project_id, {
        "title": paper.get("title", proj["title"]),
        "paper_content": paper,
        "latex_source": compiled["latex_source"],
        "source_map": compiled["source_map"],
        "compiled_pdf_path": compiled["pdf_path"],
        "compiled_docx_path": compiled["docx_path"],
        "compiled_zip_path": compiled["zip_path"],
        "page_count": compiled["page_count"],
        "status": "refining",
    })
    return {
        "project": updated,
        "edit": {
            "block_id": target_block_id,
            "change_summary": change_summary,
            "previous_block": previous_block,
            "updated_block": updated_block,
        },
        "visual_edits": db.list_visual_edits(project_id),
    }


@app.post("/api/projects/{project_id}/plagiarism-shield")
def run_plagiarism_shield(project_id: str):
    proj = db.get_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    if not proj.get("plagiarism_shield_unlocked"):
        raise HTTPException(status_code=402, detail="Unlock the Antigravity Plagiarism Shield (₹99) first.")

    paper = dict(proj.get("paper_content") or {})
    res = ai_engine.humanize_and_reduce_scores(
        sections=paper.get("sections", []),
        abstract=paper.get("abstract", ""),
        base_paper_text=proj.get("base_paper_text", ""),
    )
    paper["abstract"] = res["abstract"]
    paper["sections"] = res["sections"]

    ready_figures = [f for f in proj.get("media_slots", []) if f.get("file_path") and os.path.exists(f["file_path"])]
    proj_dir = os.path.join(db.STORAGE_DIR, project_id)
    compiled = compiler.compile_project_outputs(
        proj_dir,
        {
            "template_id": proj.get("template_id", "ieee_conf"),
            "title": paper.get("title", proj["title"]),
            "authors": paper.get("authors", proj.get("authors", "")),
            "abstract": paper.get("abstract", ""),
            "keywords": paper.get("keywords", []),
            "sections": paper.get("sections", []),
            "figures": ready_figures,
            "references": paper.get("references", []),
        },
        watermark_preview=not proj.get("is_paid", False),
    )

    updated = db.update_project(project_id, {
        "paper_content": paper,
        "latex_source": compiled["latex_source"],
        "source_map": compiled["source_map"],
        "compiled_pdf_path": compiled["pdf_path"],
        "compiled_docx_path": compiled["docx_path"],
        "compiled_zip_path": compiled["zip_path"],
        "page_count": compiled["page_count"],
        "similarity_score": res["metrics"]["similarity_score"],
        "ai_score": res["metrics"]["ai_score"],
        "plagiarism_shield_unlocked": True,
        "status": "plagiarism_cleared",
    })
    return {"project": updated, "metrics": res["metrics"], "notes": res["notes"]}


@app.get("/api/projects/{project_id}/export/{fmt}")
def export_document(project_id: str, fmt: str):
    proj = db.get_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")

    if fmt == "pdf":
        path = proj.get("compiled_pdf_path")
        media_type = "application/pdf"
        dl_name = f"{proj['id']}.pdf"
    elif fmt == "docx":
        if not proj.get("is_paid"):
            raise HTTPException(status_code=402, detail="Unlock Base IEEE Paper (₹199) to export DOCX.")
        path = proj.get("compiled_docx_path")
        media_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        dl_name = f"{proj['id']}.docx"
    elif fmt == "tex":
        if not proj.get("is_paid"):
            raise HTTPException(status_code=402, detail="Unlock Base IEEE Paper (₹199) to export LaTeX ZIP.")
        path = proj.get("compiled_zip_path")
        media_type = "application/zip"
        dl_name = f"{proj['id']}_latex.zip"
    else:
        raise HTTPException(status_code=400, detail="Unsupported format. Use pdf, docx, or tex.")

    if not path or not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Compiled artifact not found. Run synthesis first.")
    return FileResponse(path, media_type=media_type, filename=dl_name)


class VivaGenerateReq(BaseModel):
    tier: str = "solo"  # solo | team


@app.post("/api/projects/{project_id}/viva/generate")
def generate_viva(project_id: str, req: VivaGenerateReq):
    proj = db.get_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    if not proj.get("viva_unlocked"):
        raise HTTPException(status_code=402, detail="Unlock the Viva Prep Studio first.")
    if req.tier == "team" and proj.get("viva_tier") != "team":
        raise HTTPException(status_code=402, detail="Unlock the Team Viva room (₹499) to generate team questions.")
    paper = proj.get("paper_content") or {}
    viva = ai_engine.generate_viva_prep(
        title=proj["title"],
        abstract=paper.get("abstract", proj.get("description", "")),
        sections=paper.get("sections", []),
        repo_data=proj.get("repo_summary"),
        tier=req.tier,
    )
    updated = db.update_project(project_id, {
        "viva_data": viva,
    })
    return {"project": updated, "viva_data": viva}


class VivaGradeReq(BaseModel):
    question: str
    ideal_answer: str
    student_answer: str


@app.post("/api/projects/{project_id}/viva/grade")
def grade_viva(project_id: str, req: VivaGradeReq):
    proj = db.get_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    grade = ai_engine.grade_viva_answer(
        paper_title=proj["title"],
        question=req.question,
        ideal_answer=req.ideal_answer,
        student_answer=req.student_answer,
    )
    return {"grade": grade}


ITEM_PRICES_INR = {
    "base_paper": 199,
    "extra_page": 100,
    "ai_diagram": 49,
    "plagiarism_shield": 99,
    "viva_solo": 300,
    "viva_team": 499,
}


class CreateOrderReq(BaseModel):
    project_id: Optional[str] = None
    user_id: str = "demo-user"
    item_type: str
    quantity: int = 1


@app.post("/api/payments/create-order")
def create_payment_order(req: CreateOrderReq):
    unit_price = ITEM_PRICES_INR.get(req.item_type)
    if not unit_price:
        raise HTTPException(status_code=400, detail="Unknown payment item_type")
    amount_inr = unit_price * max(1, req.quantity)
    amount_paise = amount_inr * 100

    rz_key = os.getenv("RAZORPAY_KEY_ID", "").strip()
    rz_secret = os.getenv("RAZORPAY_KEY_SECRET", "").strip()

    order_id = f"order_sim_{uuid.uuid4().hex[:14]}"
    mode = "sandbox"

    if rz_key and rz_secret:
        import httpx
        resp = httpx.post(
            "https://api.razorpay.com/v1/orders",
            auth=(rz_key, rz_secret),
            json={"amount": amount_paise, "currency": "INR", "receipt": f"ieeefy_{uuid.uuid4().hex[:10]}"},
            timeout=10.0,
        )
        if resp.status_code in (200, 201):
            order_id = resp.json()["id"]
            mode = "razorpay_live"

    tx = db.create_transaction({
        "user_id": req.user_id,
        "project_id": req.project_id,
        "razorpay_order_id": order_id,
        "amount_inr": amount_inr,
        "item_type": req.item_type,
        "status": "pending",
    })
    return {
        "order_id": order_id,
        "amount_inr": amount_inr,
        "amount_paise": amount_paise,
        "currency": "INR",
        "key_id": rz_key,
        "mode": mode,
        "transaction": tx,
    }


class VerifyPaymentReq(BaseModel):
    project_id: Optional[str] = None
    order_id: str
    payment_id: str
    signature: str = ""
    item_type: str
    quantity: int = 1


@app.post("/api/payments/verify")
def verify_payment(req: VerifyPaymentReq):
    rz_secret = os.getenv("RAZORPAY_KEY_SECRET", "").strip()
    # Simulated orders are only accepted while Razorpay is not configured (local/dev).
    if rz_secret:
        if req.order_id.startswith("order_sim_"):
            raise HTTPException(status_code=400, detail="Simulated orders are disabled when Razorpay is configured")
        body = f"{req.order_id}|{req.payment_id}".encode("utf-8")
        expected = hmac.new(rz_secret.encode("utf-8"), body, hashlib.sha256).hexdigest()
        if not hmac.compare_digest(expected, req.signature):
            raise HTTPException(status_code=400, detail="Invalid Razorpay payment signature")

    tx = db.update_transaction_by_order(req.order_id, req.payment_id, "paid")
    updated_project = None
    if req.project_id:
        proj = db.get_project(req.project_id)
        if proj:
            updates: Dict[str, Any] = {}
            if req.item_type == "base_paper":
                updates["is_paid"] = True
            elif req.item_type == "extra_page":
                updates["target_pages"] = int(proj.get("target_pages", 6)) + max(1, req.quantity)
            elif req.item_type == "plagiarism_shield":
                updates["plagiarism_shield_unlocked"] = True
            elif req.item_type in ("viva_solo", "viva_team"):
                updates["viva_unlocked"] = True
                updates["viva_tier"] = "team" if req.item_type == "viva_team" else "solo"
            if updates:
                updated_project = db.update_project(req.project_id, updates)
                # Recompile without watermark when base_paper is unlocked
                if updates.get("is_paid") and updated_project:
                    paper = updated_project.get("paper_content") or {}
                    if paper.get("sections"):
                        ready_figures = [
                            f for f in updated_project.get("media_slots", [])
                            if f.get("file_path") and os.path.exists(f["file_path"])
                        ]
                        compiled = compiler.compile_project_outputs(
                            os.path.join(db.STORAGE_DIR, req.project_id),
                            {
                                "template_id": updated_project.get("template_id", "ieee_conf"),
                                "title": paper.get("title", updated_project["title"]),
                                "authors": paper.get("authors", updated_project.get("authors", "")),
                                "abstract": paper.get("abstract", ""),
                                "keywords": paper.get("keywords", []),
                                "sections": paper.get("sections", []),
                                "figures": ready_figures,
                                "references": paper.get("references", []),
                            },
                            watermark_preview=False,
                        )
                        updated_project = db.update_project(req.project_id, {
                            "compiled_pdf_path": compiled["pdf_path"],
                            "compiled_docx_path": compiled["docx_path"],
                            "compiled_zip_path": compiled["zip_path"],
                            "source_map": compiled["source_map"],
                        })

    return {"verified": True, "transaction": tx, "project": updated_project}


class ContactMessageReq(BaseModel):
    name: str
    email: str
    message: str
    user_id: Optional[str] = None


@app.post("/api/contact")
def contact_message(req: ContactMessageReq):
    if not req.message.strip() or "@" not in req.email:
        raise HTTPException(status_code=400, detail="Enter your email and a message.")
    saved = db.save_contact_message({
        "name": req.name.strip()[:200],
        "email": req.email.strip()[:320],
        "message": req.message.strip()[:5000],
        "user_id": req.user_id,
    })
    return {"received": True, "id": saved["id"]}


class InstitutionInquiryReq(BaseModel):
    institution_name: str
    contact_name: str
    role: str
    email: str
    department: Optional[str] = ""
    seat_count: int = 50
    notes: Optional[str] = ""


@app.post("/api/institution/inquire")
def submit_institution_inquiry(req: InstitutionInquiryReq):
    inquiry = db.save_institution_inquiry(req.model_dump())
    return {"inquiry": inquiry}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=int(os.getenv("PORT", "8000")), reload=True)

