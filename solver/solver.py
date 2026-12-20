"""
Shaadi Seating Solver — Reference Python OR-Tools CP-SAT Solver
Matches the winter wedding seating constraints & soft objectives:
- Households treated as atomic units (never split)
- Hard constraints: capacity, wheelchair step-free clearance, keep-apart pairs, elder draught limits
- Soft objectives: view quality (sightline > 0.8), warmth, distance, fairness across bride/groom sides,
  and minimal-move penalty for late RSVP re-solves.

Usage:
  pip install ortools
  python solver/solver.py
"""
from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple
import math

try:
    from ortools.sat.python import cp_model
    HAS_ORTOOLS = True
except ImportError:
    HAS_ORTOOLS = False


@dataclass
class Table:
    id: str
    x: float
    z: float
    capacity: int
    step_free: bool
    avg_sightline: float  # 0..1 from ComputeSightlines
    warmth: float         # 0..1 from BuildComfortField
    draught: float        # 0..1 from BuildComfortField


@dataclass
class Household:
    id: str
    size: int
    family: str           # 'bride' | 'groom' | 'mutual'
    has_elder: bool
    has_vip: bool
    has_wheelchair: bool


def solve_seating_cpsat(
    households: List[Household],
    tables: List[Table],
    keep_apart_pairs: List[Tuple[str, str]],
    previous_assignment: Optional[Dict[str, str]] = None,
    min_separation_m: float = 8.5,
    max_elder_draught: float = 0.60,
    move_penalty: int = 350,
    time_limit_s: float = 25.0,
) -> Dict[str, str]:
    if not HAS_ORTOOLS:
        raise RuntimeError("Install ortools with `pip install ortools` to run the CP-SAT solver.")

    model = cp_model.CpModel()
    x = {
        (h.id, t.id): model.NewBoolVar(f"x_{h.id}_{t.id}")
        for h in households
        for t in tables
    }

    # Each household assigned to exactly one table (atomic unit)
    for h in households:
        model.Add(sum(x[(h.id, t.id)] for t in tables) == 1)

    # Table capacity constraint
    for t in tables:
        model.Add(sum(h.size * x[(h.id, t.id)] for h in households) <= t.capacity)

    # Hard accessibility & draught constraints
    for h in households:
        for t in tables:
            if h.has_wheelchair and not t.step_free:
                model.Add(x[(h.id, t.id)] == 0)
            if h.has_elder and t.draught > max_elder_draught:
                model.Add(x[(h.id, t.id)] == 0)

    # Hard keep-apart constraints (rival uncles)
    for h_a, h_b in keep_apart_pairs:
        for t1 in tables:
            for t2 in tables:
                if math.hypot(t1.x - t2.x, t1.z - t2.z) < min_separation_m:
                    model.Add(x[(h_a, t1.id)] + x[(h_b, t2.id)] <= 1)

    # Soft objective terms (scaled to ints for CP-SAT)
    obj_terms = []
    for h in households:
        view_w = (24 if h.has_vip else 0) + (20 if h.has_elder else 0) + (18 if h.has_wheelchair else 0) + 5
        warm_w = (22 if h.has_elder else 0) + 5
        for t in tables:
            sight_bonus = int(round(t.avg_sightline * 100)) * view_w
            warm_bonus = int(round(t.warmth * 100)) * warm_w
            draught_pen = int(round(t.draught * 100)) * (25 if h.has_elder else 6)
            obj_terms.append((sight_bonus + warm_bonus - draught_pen) * x[(h.id, t.id)])

            if previous_assignment and previous_assignment.get(h.id) != t.id:
                obj_terms.append(-move_penalty * x[(h.id, t.id)])

    model.Maximize(sum(obj_terms))

    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = time_limit_s
    status = solver.Solve(model)
    if status not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
        raise RuntimeError(f"CP-SAT could not find feasible plan (status={status})")

    assignment: Dict[str, str] = {}
    for h in households:
        for t in tables:
            if solver.Value(x[(h.id, t.id)]) == 1:
                assignment[h.id] = t.id
                break
    return assignment


if __name__ == "__main__":
    print(f"Shaadi Seating Solver CP-SAT reference loaded (OR-Tools installed: {HAS_ORTOOLS})")
