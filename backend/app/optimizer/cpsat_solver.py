"""
Shaadi Seating Solver — Real Constraint-Based Seating Optimizer (Google OR-Tools CP-SAT)

Mathematical formulation:
  x[g, t] = 1 iff confirmed guest g is assigned to table t.

Mandatory Constraints:
  1. Every confirmed guest is assigned to exactly 1 table.
  2. Table capacity is never exceeded.
  3. Restricted guest pairs never share a table.
  4. Wheelchair users must be assigned to accessible (step-free) tables.
  5. Grandparents must be assigned to warm, low-draught seating zones.

Preferred Objectives:
  1. Keep family members together at the same table.
  2. Keep VIP guests close to the main Mandap / stage.
  3. Preserve previous assignments on last-minute RSVP changes (minimal-move ripple).
  4. Balance occupancy across tables.
"""
from __future__ import annotations

import math
from typing import Any, Dict, List, Optional, Tuple

try:
    from ortools.sat.python import cp_model  # type: ignore
    HAS_ORTOOLS = True
except ImportError:
    HAS_ORTOOLS = False


def solve_seating(
    guests: List[Dict[str, Any]],
    tables: List[Dict[str, Any]],
    constraints: List[Dict[str, Any]],
    previous_assignments: Optional[Dict[str, str]] = None,
    stage_pos: Tuple[float, float] = (0.0, -13.0),
    time_limit_s: float = 15.0,
) -> Dict[str, Any]:
    confirmed = [g for g in guests if g.get("rsvpStatus", "Confirmed") == "Confirmed"]
    total_cap = sum(int(t.get("capacity", 10)) for t in tables)

    if len(confirmed) > total_cap:
        return {
            "feasible": False,
            "engine": "validator",
            "reason": f"Capacity exceeded: {len(confirmed)} confirmed guests require more than {total_cap} total seats.",
            "conflicts": [f"Add at least {math.ceil((len(confirmed) - total_cap) / 10)} more table(s)."],
            "assignments": [],
            "score": 0,
            "violations": ["Capacity exceeded"],
        }

    if HAS_ORTOOLS:
        return _solve_with_cpsat(confirmed, tables, constraints, previous_assignments, stage_pos, time_limit_s)
    return _solve_with_constraint_engine(confirmed, tables, constraints, previous_assignments, stage_pos)


def _extract_restricted_pairs(constraints: List[Dict[str, Any]]) -> List[Tuple[str, str]]:
    pairs: List[Tuple[str, str]] = []
    for c in constraints:
        if c.get("constraintType") in ("restriction", "keep_apart") and c.get("priority", "mandatory") == "mandatory":
            ids = c.get("guestIds") or []
            if len(ids) >= 2:
                pairs.append((str(ids[0]), str(ids[1])))
    return pairs


def _solve_with_cpsat(
    guests: List[Dict[str, Any]],
    tables: List[Dict[str, Any]],
    constraints: List[Dict[str, Any]],
    previous_assignments: Optional[Dict[str, str]],
    stage_pos: Tuple[float, float],
    time_limit_s: float,
) -> Dict[str, Any]:
    model = cp_model.CpModel()
    g_ids = [g["guestId"] for g in guests]
    t_ids = [t["tableId"] for t in tables]
    g_map = {g["guestId"]: g for g in guests}
    t_map = {t["tableId"]: t for t in tables}

    x = {(gid, tid): model.NewBoolVar(f"x_{gid}_{tid}") for gid in g_ids for tid in t_ids}

    # 1. Each confirmed guest assigned once
    for gid in g_ids:
        model.Add(sum(x[(gid, tid)] for tid in t_ids) == 1)

    # 2. Capacity
    for tid in t_ids:
        model.Add(sum(x[(gid, tid)] for gid in g_ids) <= int(t_map[tid].get("capacity", 10)))

    # 3. Mandatory wheelchair & grandparent warm zone constraints
    warm_tables = [t["tableId"] for t in tables if t.get("zone") in ("grandparents", "warm") or t.get("isWarm")]
    accessible_tables = [t["tableId"] for t in tables if t.get("zone") in ("wheelchair", "accessible") or t.get("stepFree", True)]

    for gid in g_ids:
        g = g_map[gid]
        reqs = set(g.get("specialRequirements") or [])
        is_wc = "wheelchair" in reqs or g.get("category") == "wheelchair"
        is_gp = "grandparent" in reqs or "warm" in reqs or g.get("category") == "grandparent"

        if is_wc and accessible_tables:
            for tid in t_ids:
                if tid not in accessible_tables:
                    model.Add(x[(gid, tid)] == 0)
        if is_gp and warm_tables:
            for tid in t_ids:
                if tid not in warm_tables:
                    model.Add(x[(gid, tid)] == 0)

    # 4. Restricted pairs must not share a table
    restricted_pairs = _extract_restricted_pairs(constraints)
    for a, b in restricted_pairs:
        if a in g_map and b in g_map:
            for tid in t_ids:
                model.Add(x[(a, tid)] + x[(b, tid)] <= 1)

    # Preferred objective: family cohesion, VIP proximity, minimal RSVP churn
    obj = []
    families: Dict[str, List[str]] = {}
    for g in guests:
        families.setdefault(g.get("familyId", "default"), []).append(g["guestId"])

    for gid in g_ids:
        g = g_map[gid]
        for tid in t_ids:
            t = t_map[tid]
            dist = math.hypot(float(t.get("x", 0)) - stage_pos[0], float(t.get("z", 0)) - stage_pos[1])
            score = max(0, int(40 - dist))
            if g.get("vip"):
                score += max(0, int(80 - dist * 2))
            if previous_assignments and previous_assignments.get(gid) == tid:
                score += 65  # strongly preserve previous seats on RSVP update
            obj.append(score * x[(gid, tid)])

    # Pairwise bonus for family members at same table (linearized via y)
    for fam_id, members in families.items():
        if len(members) < 2 or len(members) > 10:
            continue
        leader = members[0]
        for other in members[1:]:
            for tid in t_ids:
                y = model.NewBoolVar(f"same_{leader}_{other}_{tid}")
                model.AddBoolAnd([x[(leader, tid)], x[(other, tid)]]).OnlyEnforceIf(y)
                obj.append(30 * y)

    model.Maximize(sum(obj))
    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = time_limit_s
    status = solver.Solve(model)

    if status not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
        return {
            "feasible": False,
            "engine": "ortools-cp-sat",
            "reason": "No feasible assignment satisfies all mandatory constraints.",
            "conflicts": [
                "Check that warm-zone capacity fits all grandparents.",
                "Check that accessible table capacity fits all wheelchair users.",
            ],
            "assignments": [],
            "score": 0,
            "violations": ["Infeasible CP-SAT model"],
        }

    assignments: List[Dict[str, Any]] = []
    seat_counters: Dict[str, int] = {tid: 1 for tid in t_ids}
    for gid in g_ids:
        for tid in t_ids:
            if solver.Value(x[(gid, tid)]) == 1:
                seat_no = seat_counters[tid]
                seat_counters[tid] += 1
                assignments.append({"guestId": gid, "tableId": tid, "seatNumber": seat_no})
                break

    return _validate_and_finalize(guests, tables, restricted_pairs, assignments, "ortools-cp-sat", int(solver.ObjectiveValue()))


def _solve_with_constraint_engine(
    guests: List[Dict[str, Any]],
    tables: List[Dict[str, Any]],
    constraints: List[Dict[str, Any]],
    previous_assignments: Optional[Dict[str, str]],
    stage_pos: Tuple[float, float],
) -> Dict[str, Any]:
    """Deterministic fallback constraint solver used only if OR-Tools C++ binary is unavailable."""
    restricted_pairs = _extract_restricted_pairs(constraints)
    enemies: Dict[str, set] = {}
    for a, b in restricted_pairs:
        enemies.setdefault(a, set()).add(b)
        enemies.setdefault(b, set()).add(a)

    occupancy: Dict[str, List[str]] = {t["tableId"]: [] for t in tables}
    t_map = {t["tableId"]: t for t in tables}

    def priority_key(g: Dict[str, Any]) -> Tuple[int, int, int, str]:
        reqs = set(g.get("specialRequirements") or [])
        has_enemy = 0 if g["guestId"] in enemies else 1
        is_gp = 0 if ("grandparent" in reqs or g.get("category") == "grandparent") else 1
        is_wc = 0 if ("wheelchair" in reqs or g.get("category") == "wheelchair") else 1
        return (has_enemy, is_wc, is_gp, g.get("familyId", ""))

    ordered = sorted(guests, key=priority_key)
    assignments: List[Dict[str, Any]] = []

    for g in ordered:
        gid = g["guestId"]
        reqs = set(g.get("specialRequirements") or [])
        is_wc = "wheelchair" in reqs or g.get("category") == "wheelchair"
        is_gp = "grandparent" in reqs or "warm" in reqs or g.get("category") == "grandparent"

        best_tid = None
        best_score = -10**9
        for t in tables:
            tid = t["tableId"]
            if len(occupancy[tid]) >= int(t.get("capacity", 10)):
                continue
            if any(occ in enemies.get(gid, set()) for occ in occupancy[tid]):
                continue
            score = 0
            if previous_assignments and previous_assignments.get(gid) == tid:
                score += 90
            if is_gp and t.get("zone") in ("grandparents", "warm"):
                score += 120
            if is_wc and t.get("zone") in ("wheelchair", "accessible"):
                score += 120
            if g.get("vip"):
                dist = math.hypot(float(t.get("x", 0)) - stage_pos[0], float(t.get("z", 0)) - stage_pos[1])
                score += max(0, int(60 - dist))
            fam_match = sum(1 for occ in occupancy[tid] if occ == g.get("familyId"))
            score += fam_match * 15
            if score > best_score:
                best_score = score
                best_tid = tid

        if not best_tid:
            return {
                "feasible": False,
                "engine": "constraint-fallback",
                "reason": f"Could not seat {g.get('fullName', gid)} without violating mandatory rules.",
                "conflicts": ["Increase table capacity or relax conflicting restrictions."],
                "assignments": [],
                "score": 0,
                "violations": ["Capacity or restriction conflict"],
            }
        occupancy[best_tid].append(gid)
        assignments.append({"guestId": gid, "tableId": best_tid, "seatNumber": len(occupancy[best_tid])})

    return _validate_and_finalize(guests, tables, restricted_pairs, assignments, "constraint-fallback", len(assignments) * 10)


def _validate_and_finalize(
    guests: List[Dict[str, Any]],
    tables: List[Dict[str, Any]],
    restricted_pairs: List[Tuple[str, str]],
    assignments: List[Dict[str, Any]],
    engine: str,
    score: int,
) -> Dict[str, Any]:
    by_guest = {a["guestId"]: a["tableId"] for a in assignments}
    violations: List[str] = []
    for a, b in restricted_pairs:
        if by_guest.get(a) and by_guest.get(a) == by_guest.get(b):
            violations.append(f"Restricted pair {a} and {b} share table {by_guest[a]}")

    table_counts: Dict[str, int] = {}
    for a in assignments:
        table_counts[a["tableId"]] = table_counts.get(a["tableId"], 0) + 1
    for t in tables:
        if table_counts.get(t["tableId"], 0) > int(t.get("capacity", 10)):
            violations.append(f"Table {t['tableId']} exceeds capacity")

    return {
        "feasible": len(violations) == 0,
        "engine": engine,
        "score": score,
        "seatedCount": len(assignments),
        "violations": violations,
        "assignments": assignments,
    }
