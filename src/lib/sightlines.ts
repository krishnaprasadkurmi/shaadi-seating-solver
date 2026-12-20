import type { BlockerInfo, Seat, SeatView, Vec3, Venue } from '../types';
import { clamp01, sampleComfortAt } from './comfort';

export const SEATED_EYE_HEIGHT = 1.15;

interface CylinderObstacle {
  id: string;
  kind: 'pillar' | 'speaker' | 'centrepiece';
  label: string;
  x: number;
  z: number;
  radius: number;
  topY: number;
  baseY: number;
  penalty: number;
}

function getObstacles(venue: Venue): CylinderObstacle[] {
  const obs: CylinderObstacle[] = [];
  for (const p of venue.pillars) {
    obs.push({
      id: p.id,
      kind: 'pillar',
      label: p.label,
      x: p.x,
      z: p.z,
      radius: p.radius + 0.14,
      baseY: 0,
      topY: p.height,
      penalty: 0.44,
    });
  }
  for (const s of venue.speakers) {
    obs.push({
      id: s.id,
      kind: 'speaker',
      label: s.label,
      x: s.x,
      z: s.z,
      radius: s.radius + 0.18,
      baseY: 0,
      topY: s.height,
      penalty: 0.34,
    });
  }
  for (const t of venue.tables) {
    if (t.tallCentrepiece) {
      obs.push({
        id: `CP-${t.id}`,
        kind: 'centrepiece',
        label: `Tall Centrepiece (${t.label})`,
        x: t.x,
        z: t.z,
        radius: 0.36,
        baseY: 0.72,
        topY: 1.85,
        penalty: 0.24,
      });
    }
  }
  return obs;
}

/**
 * Ray-cylinder test in 3D space (vertical cylinder). Returns hit t in (0, 1) along segment A -> B,
 * or null if clear. Uses the exact same obstacle dimensions rendered by the 3D scene!
 */
function intersectSegmentCylinder(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  obs: CylinderObstacle
): { t: number; clearanceRatio: number } | null {
  const dx = bx - ax;
  const dz = bz - az;
  const fx = ax - obs.x;
  const fz = az - obs.z;

  const a = dx * dx + dz * dz;
  if (a < 1e-6) return null;

  const b = 2 * (fx * dx + fz * dz);
  const r = obs.radius;
  const c = fx * fx + fz * fz - r * r;

  // Closest point along XZ segment
  const tClosest = Math.max(0.03, Math.min(0.97, -(fx * dx + fz * dz) / a));
  const px = ax + dx * tClosest;
  const py = ay + (by - ay) * tClosest;
  const pz = az + dz * tClosest;

  if (py < obs.baseY || py > obs.topY) return null;

  const distXZ = Math.hypot(px - obs.x, pz - obs.z);
  const effectiveMargin = r + 0.22; // soft shoulder fringe
  if (distXZ > effectiveMargin) return null;

  // If ray originates right next to own table's centrepiece, treat gently
  const segLen = Math.hypot(dx, dz);
  if (tClosest * segLen < 1.35 && obs.kind === 'centrepiece') {
    return null;
  }

  // Exact discriminant check for hard hit vs grazing
  const disc = b * b - 4 * a * c;
  if (disc >= 0) {
    const tHit = (-b - Math.sqrt(disc)) / (2 * a);
    if (tHit > 0.02 && tHit < 0.96) {
      return { t: tHit, clearanceRatio: 0 };
    }
  }
  const clearanceRatio = Math.max(0, (distXZ - r) / 0.22);
  return { t: tClosest, clearanceRatio };
}

function scoreRay(
  from: Vec3,
  to: Vec3,
  obstacles: CylinderObstacle[],
  ownTableId: string
): { score: number; blockers: BlockerInfo[] } {
  const segLen = Math.hypot(to.x - from.x, to.z - from.z);
  let score = 1.0;
  const blockers: BlockerInfo[] = [];

  for (const obs of obstacles) {
    if (obs.kind === 'centrepiece' && obs.id === `CP-${ownTableId}`) continue;
    const hit = intersectSegmentCylinder(from.x, from.y, from.z, to.x, to.y, to.z, obs);
    if (!hit) continue;
    const pen = Number((obs.penalty * (1 - hit.clearanceRatio * 0.65)).toFixed(2));
    if (pen > 0.04) {
      score -= pen;
      blockers.push({
        id: obs.id,
        kind: obs.kind,
        label: obs.label,
        distanceM: Number((hit.t * segLen).toFixed(1)),
        penalty: pen,
      });
    }
  }
  blockers.sort((a, b) => b.penalty - a.penalty);
  return { score: clamp01(score), blockers };
}

export function computeSeatView(venue: Venue, seat: Seat, obstacles?: CylinderObstacle[]): SeatView {
  const obs = obstacles ?? getObstacles(venue);
  const table = venue.tables.find((t) => t.id === seat.tableId);
  const eyePos: Vec3 = {
    x: seat.x,
    y: SEATED_EYE_HEIGHT,
    z: seat.z,
  };
  const stageTarget: Vec3 = {
    x: venue.stage.x,
    y: venue.stage.height + 1.35, // couple standing / throne eye height
    z: venue.stage.z,
  };
  const throneL: Vec3 = {
    x: venue.stage.x - venue.stage.throneOffset,
    y: venue.stage.height + 1.25,
    z: venue.stage.z - 0.35,
  };
  const throneR: Vec3 = {
    x: venue.stage.x + venue.stage.throneOffset,
    y: venue.stage.height + 1.25,
    z: venue.stage.z - 0.35,
  };

  const dx = stageTarget.x - eyePos.x;
  const dz = stageTarget.z - eyePos.z;
  const distanceM = Number(Math.hypot(dx, dz).toFixed(1));
  const angleDeg = Number(
    Math.abs((Math.atan2(eyePos.x - stageTarget.x, eyePos.z - stageTarget.z) * 180) / Math.PI).toFixed(1)
  );

  const centerRay = scoreRay(eyePos, stageTarget, obs, seat.tableId);
  const leftRay = scoreRay(eyePos, throneL, obs, seat.tableId);
  const rightRay = scoreRay(eyePos, throneR, obs, seat.tableId);

  const thronesScore = Number(((leftRay.score + rightRay.score) / 2).toFixed(2));
  // Mild angle penalty if far off-axis (> 38 deg)
  const anglePenalty = Math.max(0, (angleDeg - 38) / 140) * 0.16;
  // Mild distance penalty beyond 20m
  const distPenalty = Math.max(0, (distanceM - 20) / 35) * 0.12;

  const rawSightline = centerRay.score * 0.55 + thronesScore * 0.45 - anglePenalty - distPenalty;
  const sightline = Number(clamp01(rawSightline).toFixed(2));

  // Merge unique blockers
  const blockerMap = new Map<string, BlockerInfo>();
  for (const b of [...centerRay.blockers, ...leftRay.blockers, ...rightRay.blockers]) {
    const prev = blockerMap.get(b.id);
    if (!prev || b.penalty > prev.penalty) blockerMap.set(b.id, b);
  }
  const blockedBy = Array.from(blockerMap.values()).sort((a, b) => b.penalty - a.penalty);

  const comfort = sampleComfortAt(venue, seat.x, seat.z);
  const stepFreeRoute = table?.stepFree ?? true;

  const sightWord =
    blockedBy.length === 0
      ? sightline >= 0.85
        ? 'clear sight line'
        : 'good open view'
      : `partially blocked by ${blockedBy[0].label.toLowerCase()}`;

  const summary = `${distanceM.toFixed(1)} m to the stage, ${sightWord}`;

  return {
    seatId: seat.id,
    tableId: seat.tableId,
    tableNumber: seat.tableNumber,
    seatIndex: seat.index,
    eyePos,
    lookAt: stageTarget,
    distanceM,
    angleDeg,
    sightline,
    sightlineThrones: thronesScore,
    warmth: Number(comfort.warmth.toFixed(2)),
    tempC: comfort.tempC,
    draught: Number(comfort.draught.toFixed(2)),
    stepFreeRoute,
    blockedBy,
    summary,
  };
}

export function computeAllSeatViews(venue: Venue, seats: Seat[]): Record<string, SeatView> {
  const obs = getObstacles(venue);
  const map: Record<string, SeatView> = {};
  for (const s of seats) {
    map[s.id] = computeSeatView(venue, s, obs);
  }
  return map;
}

export function computeTableAvgSightlines(
  seatViews: Record<string, SeatView>
): { avgSightlineByTable: Record<string, number>; avgDistanceByTable: Record<string, number> } {
  const sums: Record<string, { s: number; d: number; n: number }> = {};
  for (const sv of Object.values(seatViews)) {
    if (!sums[sv.tableId]) sums[sv.tableId] = { s: 0, d: 0, n: 0 };
    sums[sv.tableId].s += sv.sightline;
    sums[sv.tableId].d += sv.distanceM;
    sums[sv.tableId].n += 1;
  }
  const avgSightlineByTable: Record<string, number> = {};
  const avgDistanceByTable: Record<string, number> = {};
  for (const [tid, v] of Object.entries(sums)) {
    avgSightlineByTable[tid] = Number((v.s / v.n).toFixed(2));
    avgDistanceByTable[tid] = Number((v.d / v.n).toFixed(1));
  }
  return { avgSightlineByTable, avgDistanceByTable };
}
