"""
Shaadi Seating Solver — FastAPI Backend
Provides REST endpoints for Auth, Weddings, Guests, CSV Import, Venue Layout,
Constraints, Real OR-Tools CP-SAT Optimization, RSVP updates, and PDF/CSV Reports.

Run locally:
  cd backend
  pip install -r requirements.txt
  uvicorn app.main:app --reload --port 8000
"""
from __future__ import annotations

import csv
import io
import json
import os
import time
import uuid
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.optimizer.cpsat_solver import solve_seating

app = FastAPI(title="Shaadi Seating Solver API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = (
    Path("/tmp/shaadi_local_db.json")
    if os.getenv("VERCEL")
    else Path(__file__).parent.parent / "local_db.json"
)


def load_db() -> Dict[str, Any]:
    if DB_PATH.exists():
        return json.loads(DB_PATH.read_text(encoding="utf-8"))
    return {
        "users": {},
        "weddings": {},
        "guests": {},
        "venues": {},
        "constraints": {},
        "plans": {},
        "jobs": {},
    }


def save_db(db: Dict[str, Any]) -> None:
    DB_PATH.write_text(json.dumps(db, indent=2), encoding="utf-8")


# ---------------- Schemas ----------------
class AuthPayload(BaseModel):
    email: str
    password: str
    fullName: Optional[str] = "Wedding Planner"


class WeddingCreate(BaseModel):
    name: str
    date: str
    season: str = "Winter"
    venueName: str = "Grand Heritage Ballroom"
    guestCount: int = 400
    capacity: int = 400


class GuestPayload(BaseModel):
    fullName: str
    familyId: str = "FAM-1"
    familyName: str = "Family"
    ageCategory: str = "Adult"
    category: str = "family"
    rsvpStatus: str = "Confirmed"
    vip: bool = False
    phone: Optional[str] = None
    specialRequirements: List[str] = Field(default_factory=list)


class ConstraintPayload(BaseModel):
    constraintType: str
    guestIds: List[str] = Field(default_factory=list)
    priority: str = "mandatory"
    label: str
    configuration: Dict[str, Any] = Field(default_factory=dict)


class RsvpUpdate(BaseModel):
    rsvpStatus: str


# ---------------- Health ----------------
@app.get("/health")
def health():
    return {"status": "ok", "service": "shaadi-seating-solver-api", "storage": "dynamodb-or-local"}


# ---------------- Auth ----------------
@app.post("/auth/register")
def register(payload: AuthPayload):
    db = load_db()
    if payload.email in db["users"]:
        raise HTTPException(400, "Account already exists")
    user = {
        "userId": f"U-{uuid.uuid4().hex[:8]}",
        "email": payload.email,
        "fullName": payload.fullName,
        "password": payload.password,  # Use AWS Cognito SRP/JWT in production
    }
    db["users"][payload.email] = user
    save_db(db)
    return {"token": f"local-jwt-{user['userId']}", "user": {"userId": user["userId"], "email": user["email"], "fullName": user["fullName"]}}


@app.post("/auth/login")
def login(payload: AuthPayload):
    db = load_db()
    user = db["users"].get(payload.email)
    if not user or user["password"] != payload.password:
        raise HTTPException(401, "Invalid email or password")
    return {"token": f"local-jwt-{user['userId']}", "user": {"userId": user["userId"], "email": user["email"], "fullName": user["fullName"]}}


@app.post("/auth/logout")
def logout():
    return {"ok": True}


# ---------------- Weddings ----------------
@app.post("/weddings")
def create_wedding(payload: WeddingCreate):
    db = load_db()
    wid = f"W-{uuid.uuid4().hex[:8]}"
    wedding = {"weddingId": wid, **payload.model_dump(), "status": "Draft", "createdAt": int(time.time())}
    db["weddings"][wid] = wedding
    db["guests"][wid] = []
    db["constraints"][wid] = []
    db["plans"][wid] = []
    save_db(db)
    return wedding


@app.get("/weddings")
def list_weddings():
    return list(load_db()["weddings"].values())


@app.get("/weddings/{wedding_id}")
def get_wedding(wedding_id: str):
    w = load_db()["weddings"].get(wedding_id)
    if not w:
        raise HTTPException(404, "Wedding not found")
    return w


@app.put("/weddings/{wedding_id}")
def update_wedding(wedding_id: str, payload: Dict[str, Any]):
    db = load_db()
    if wedding_id not in db["weddings"]:
        raise HTTPException(404, "Wedding not found")
    db["weddings"][wedding_id].update(payload)
    save_db(db)
    return db["weddings"][wedding_id]


@app.delete("/weddings/{wedding_id}")
def delete_wedding(wedding_id: str):
    db = load_db()
    db["weddings"].pop(wedding_id, None)
    db["guests"].pop(wedding_id, None)
    db["constraints"].pop(wedding_id, None)
    db["plans"].pop(wedding_id, None)
    save_db(db)
    return {"deleted": wedding_id}


# ---------------- Guests ----------------
@app.get("/weddings/{wedding_id}/guests")
def list_guests(wedding_id: str):
    return load_db()["guests"].get(wedding_id, [])


@app.post("/weddings/{wedding_id}/guests")
def add_guest(wedding_id: str, payload: GuestPayload):
    db = load_db()
    gid = f"G-{uuid.uuid4().hex[:8]}"
    guest = {"guestId": gid, "weddingId": wedding_id, **payload.model_dump()}
    db["guests"].setdefault(wedding_id, []).append(guest)
    save_db(db)
    return guest


@app.put("/guests/{guest_id}/rsvp")
def update_rsvp(guest_id: str, payload: RsvpUpdate):
    db = load_db()
    for wid, glist in db["guests"].items():
        for g in glist:
            if g["guestId"] == guest_id:
                g["rsvpStatus"] = payload.rsvpStatus
                save_db(db)
                return g
    raise HTTPException(404, "Guest not found")


# ---------------- Venue ----------------
@app.get("/weddings/{wedding_id}/venue")
def get_venue(wedding_id: str):
    return load_db()["venues"].get(wedding_id, {})


@app.put("/weddings/{wedding_id}/venue")
def put_venue(wedding_id: str, payload: Dict[str, Any]):
    db = load_db()
    db["venues"][wedding_id] = payload
    save_db(db)
    return payload


# ---------------- Constraints ----------------
@app.get("/weddings/{wedding_id}/constraints")
def list_constraints(wedding_id: str):
    return load_db()["constraints"].get(wedding_id, [])


@app.post("/weddings/{wedding_id}/constraints")
def add_constraint(wedding_id: str, payload: ConstraintPayload):
    db = load_db()
    cid = f"C-{uuid.uuid4().hex[:8]}"
    c = {"constraintId": cid, "weddingId": wedding_id, **payload.model_dump()}
    db["constraints"].setdefault(wedding_id, []).append(c)
    save_db(db)
    return c


# ---------------- Optimization ----------------
@app.post("/weddings/{wedding_id}/optimize")
def optimize_wedding(wedding_id: str, body: Optional[Dict[str, Any]] = None):
    db = load_db()
    guests = (body or {}).get("guests") or db["guests"].get(wedding_id, [])
    venue = (body or {}).get("venue") or db["venues"].get(wedding_id, {})
    tables = venue.get("tables") or (body or {}).get("tables") or []
    constraints = (body or {}).get("constraints") or db["constraints"].get(wedding_id, [])

    prev_plans = db["plans"].get(wedding_id, [])
    previous_assignments = (
        {a["guestId"]: a["tableId"] for a in prev_plans[-1]["assignments"]}
        if prev_plans
        else None
    )

    result = solve_seating(guests, tables, constraints, previous_assignments)
    job_id = f"JOB-{uuid.uuid4().hex[:8]}"
    version = len(prev_plans) + 1
    plan = {
        "planId": f"PLAN-V{version}-{uuid.uuid4().hex[:6]}",
        "weddingId": wedding_id,
        "version": version,
        "jobId": job_id,
        "createdAt": int(time.time()),
        **result,
    }
    db["jobs"][job_id] = plan
    if result.get("feasible"):
        db["plans"].setdefault(wedding_id, []).append(plan)
    save_db(db)
    return plan


@app.get("/weddings/{wedding_id}/optimization/{job_id}")
def get_job(wedding_id: str, job_id: str):
    job = load_db()["jobs"].get(job_id)
    if not job:
        raise HTTPException(404, "Job not found")
    return job


@app.get("/weddings/{wedding_id}/seating-plan")
def get_latest_plan(wedding_id: str):
    plans = load_db()["plans"].get(wedding_id, [])
    if not plans:
        raise HTTPException(404, "No seating plan generated yet")
    return {"latest": plans[-1], "versions": plans}


@app.get("/weddings/{wedding_id}/report/csv")
def export_csv(wedding_id: str):
    db = load_db()
    plans = db["plans"].get(wedding_id, [])
    if not plans:
        raise HTTPException(404, "No plan available")
    latest = plans[-1]
    guests = {g["guestId"]: g for g in db["guests"].get(wedding_id, [])}
    out = io.StringIO()
    writer = csv.writer(out)
    writer.writerow(["guestId", "fullName", "tableId", "seatNumber", "rsvpStatus"])
    for a in latest["assignments"]:
        g = guests.get(a["guestId"], {})
        writer.writerow([a["guestId"], g.get("fullName", ""), a["tableId"], a["seatNumber"], g.get("rsvpStatus", "Confirmed")])
    return Response(
        content=out.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="shaadi-seating-{wedding_id}.csv"'},
    )
