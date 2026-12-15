"""
Supabase (PostgREST) persistence layer for IEEEfy.

Used by db.py whenever SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set.
Function names and return shapes match the SQLite implementation in db.py.
Table definitions live in supabase/schema.sql.
"""
import os
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import httpx

DEMO_USER_ID = "demo-user"
DEMO_PROJECT_ID = "demo-ieee-transformer"

_client: Optional[httpx.Client] = None


def is_configured() -> bool:
    return bool(os.getenv("SUPABASE_URL", "").strip() and os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip())


def _c() -> httpx.Client:
    global _client
    if _client is None:
        base = os.environ["SUPABASE_URL"].strip().rstrip("/") + "/rest/v1"
        key = os.environ["SUPABASE_SERVICE_ROLE_KEY"].strip()
        headers = {"apikey": key, "Content-Type": "application/json"}
        # Legacy JWT keys also go in the Authorization header; new sb_secret_ keys must not.
        if not key.startswith("sb_"):
            headers["Authorization"] = f"Bearer {key}"
        _client = httpx.Client(base_url=base, headers=headers, timeout=30)
    return _client


def _check(res: httpx.Response) -> Any:
    if res.status_code >= 400:
        raise RuntimeError(f"Supabase error {res.status_code} on {res.request.method} {res.request.url.path}: {res.text}")
    if not res.content:
        return None
    return res.json()


def _get(table: str, params: Dict[str, str]) -> List[Dict[str, Any]]:
    return _check(_c().get(f"/{table}", params=params)) or []


def _insert(table: str, row: Dict[str, Any]) -> Dict[str, Any]:
    rows = _check(_c().post(f"/{table}", json=row, headers={"Prefer": "return=representation"}))
    return rows[0]


def _patch(table: str, params: Dict[str, str], values: Dict[str, Any]) -> List[Dict[str, Any]]:
    return _check(_c().patch(f"/{table}", params=params, json=values, headers={"Prefer": "return=representation"})) or []


def _q(value: str) -> str:
    """Quote a value for use inside a PostgREST or=(...) / in.(...) filter."""
    return '"' + str(value).replace("\\", "\\\\").replace('"', '\\"') + '"'


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def init_db() -> None:
    # Tables are created by supabase/schema.sql; just confirm we can reach them.
    _get("profiles", {"select": "id", "limit": "1"})


# ─── Profiles ────────────────────────────────────────────────────────────────

def upsert_profile(profile: Dict[str, Any]) -> Dict[str, Any]:
    email = (profile.get("email") or "").strip().lower()
    pid_in = (profile.get("id") or "").strip()

    filters = []
    if pid_in:
        filters.append(f"id.eq.{_q(pid_in)}")
    if email:
        filters.append(f"email.eq.{_q(email)}")
    existing_rows = _get("profiles", {"select": "*", "or": f"({','.join(filters)})"}) if filters else []
    # Prefer a match on id (the Supabase auth user id) over a match on email.
    existing = next((r for r in existing_rows if r["id"] == pid_in), None) or (existing_rows[0] if existing_rows else None)

    if existing:
        values = {
            "full_name": profile.get("full_name") or existing["full_name"],
            "role": profile.get("role") or existing["role"],
            "institution_name": profile.get("institution_name") or existing["institution_name"],
        }
        return _patch("profiles", {"id": f"eq.{existing['id']}"}, values)[0]

    pid = pid_in or str(uuid.uuid4())
    return _insert("profiles", {
        "id": pid,
        "full_name": profile.get("full_name", "Researcher"),
        "email": email or f"{pid}@ieeefy.local",
        "role": profile.get("role", "student"),
        "institution_name": profile.get("institution_name", ""),
        "credits_balance": 100,
        "created_at": _now(),
    })


# ─── Projects ────────────────────────────────────────────────────────────────

_JSON_DEFAULTS = {
    "repo_summary": {},
    "key_points": [],
    "outline_script": {},
    "paper_content": {},
    "media_slots": [],
    "source_map": [],
    "viva_data": None,
}


def _row_to_project(row: Dict[str, Any]) -> Dict[str, Any]:
    d = dict(row)
    for k, default in _JSON_DEFAULTS.items():
        if d.get(k) is None:
            d[k] = default
    for k in ("is_paid", "plagiarism_shield_unlocked", "viva_unlocked"):
        d[k] = bool(d.get(k))
    return d


def create_project(data: Dict[str, Any]) -> Dict[str, Any]:
    now = _now()
    row = _insert("projects", {
        "id": data.get("id") or str(uuid.uuid4()),
        "user_id": data.get("user_id", DEMO_USER_ID),
        "title": data["title"],
        "authors": data.get("authors", "Research Team, Dept. of Computer Science"),
        "template_id": data.get("template_id", "ieee_conf"),
        "target_pages": int(data.get("target_pages", 6)),
        "github_url": data.get("github_url", ""),
        "base_paper_text": data.get("base_paper_text", ""),
        "repo_summary": data.get("repo_summary", {}),
        "description": data.get("description", ""),
        "key_points": data.get("key_points", []),
        "outline_script": data.get("outline_script", {}),
        "paper_content": data.get("paper_content", {}),
        "media_slots": data.get("media_slots", []),
        "latex_source": data.get("latex_source", ""),
        "source_map": data.get("source_map", []),
        "status": data.get("status", "draft"),
        "created_at": now,
        "updated_at": now,
    })
    return _row_to_project(row)


def get_project(project_id: str) -> Optional[Dict[str, Any]]:
    rows = _get("projects", {"select": "*", "id": f"eq.{project_id}"})
    return _row_to_project(rows[0]) if rows else None


def list_projects(user_id: Optional[str] = None) -> List[Dict[str, Any]]:
    params = {"select": "*", "order": "updated_at.desc"}
    if user_id and user_id != "all":
        # A user's own projects plus the public sample project.
        params["or"] = f"(user_id.eq.{_q(user_id)},id.eq.{_q(DEMO_PROJECT_ID)})"
    return [_row_to_project(r) for r in _get("projects", params)]


def delete_project(project_id: str) -> bool:
    if project_id == DEMO_PROJECT_ID:
        return False
    # visual_edits are removed by ON DELETE CASCADE.
    rows = _check(_c().delete("/projects", params={"id": f"eq.{project_id}"}, headers={"Prefer": "return=representation"})) or []
    return len(rows) > 0


def update_project(project_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    values = dict(updates)
    for k in ("is_paid", "plagiarism_shield_unlocked", "viva_unlocked"):
        if k in values:
            values[k] = bool(values[k])
    values["updated_at"] = _now()
    rows = _patch("projects", {"id": f"eq.{project_id}"}, values)
    return _row_to_project(rows[0]) if rows else None


# ─── Visual edits ────────────────────────────────────────────────────────────

def add_visual_edit(edit: Dict[str, Any]) -> Dict[str, Any]:
    eid = str(uuid.uuid4())
    now = _now()
    _insert("visual_edits", {
        "id": eid,
        "project_id": edit["project_id"],
        "page_number": edit.get("page_number", 1),
        "bounding_box": edit.get("bounding_box", {}),
        "block_id": edit.get("block_id", ""),
        "user_prompt": edit.get("user_prompt", ""),
        "previous_block": edit.get("previous_block", ""),
        "updated_block": edit.get("updated_block", ""),
        "change_summary": edit.get("change_summary", ""),
        "created_at": now,
    })
    return {"id": eid, **edit, "created_at": now}


def list_visual_edits(project_id: str) -> List[Dict[str, Any]]:
    rows = _get("visual_edits", {"select": "*", "project_id": f"eq.{project_id}", "order": "created_at.desc"})
    for r in rows:
        r["bounding_box"] = r.get("bounding_box") or {}
    return rows


# ─── Transactions ────────────────────────────────────────────────────────────

def create_transaction(tx: Dict[str, Any]) -> Dict[str, Any]:
    tid = str(uuid.uuid4())
    now = _now()
    _insert("transactions", {
        "id": tid,
        "user_id": tx.get("user_id", DEMO_USER_ID),
        "project_id": tx.get("project_id"),
        "razorpay_order_id": tx.get("razorpay_order_id", ""),
        "razorpay_payment_id": tx.get("razorpay_payment_id", ""),
        "amount_inr": int(tx.get("amount_inr", 0)),
        "item_type": tx.get("item_type", "base_paper"),
        "status": tx.get("status", "pending"),
        "created_at": now,
    })
    return {"id": tid, **tx, "created_at": now}


def list_transactions(user_id: Optional[str] = None) -> List[Dict[str, Any]]:
    params = {"select": "*", "order": "created_at.desc"}
    if user_id and user_id != "all":
        params["user_id"] = f"eq.{user_id}"
    return _get("transactions", params)


def update_transaction_by_order(order_id: str, payment_id: str, status: str) -> Optional[Dict[str, Any]]:
    rows = _patch(
        "transactions",
        {"razorpay_order_id": f"eq.{order_id}"},
        {"razorpay_payment_id": payment_id, "status": status},
    )
    return rows[0] if rows else None


# ─── Institution inquiries ───────────────────────────────────────────────────

def save_institution_inquiry(data: Dict[str, Any]) -> Dict[str, Any]:
    iid = str(uuid.uuid4())
    now = _now()
    _insert("institution_inquiries", {
        "id": iid,
        "institution_name": data["institution_name"],
        "contact_name": data["contact_name"],
        "role": data["role"],
        "email": data["email"],
        "department": data.get("department", ""),
        "seat_count": int(data.get("seat_count", 50)),
        "notes": data.get("notes", ""),
        "status": "received",
        "created_at": now,
    })
    return {"id": iid, **data, "status": "received", "created_at": now}


# ─── Contact messages ────────────────────────────────────────────────────────

def save_contact_message(data: Dict[str, Any]) -> Dict[str, Any]:
    mid = str(uuid.uuid4())
    now = _now()
    _insert("contact_messages", {
        "id": mid,
        "user_id": data.get("user_id"),
        "name": data.get("name", ""),
        "email": data["email"],
        "message": data["message"],
        "status": "new",
        "created_at": now,
    })
    return {"id": mid, **data, "status": "new", "created_at": now}
