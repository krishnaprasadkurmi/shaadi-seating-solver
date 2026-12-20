import type { TableComfort, Venue } from '../types';

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/**
 * Computes warmth (0..1), draught (0..1), and estimated air temperature (°C)
 * at any (x, z) floor point in the venue.
 */
export function sampleComfortAt(
  venue: Venue,
  x: number,
  z: number
): { warmth: number; draught: number; tempC: number } {
  // Base warmth from indoor HVAC vs outdoor evening
  let warmth = venue.indoor ? 0.68 : 0.28;

  for (const h of venue.heaters) {
    const dx = x - h.x;
    const dz = z - h.z;
    const dist = Math.hypot(dx, dz);
    const sigma = h.radius * 0.65;
    const contribution = h.power * Math.exp(-(dist * dist) / (2 * sigma * sigma));
    warmth += contribution * 0.62;
  }

  let draught = venue.indoor ? 0.08 : 0.16;
  for (const dw of venue.doorsWindows) {
    const dx = x - dw.x;
    const dz = z - dw.z;
    const dist = Math.hypot(dx, dz);
    // Directional pull slightly inward toward center
    const inwardPull = Math.exp(-(dist * dist) / (2 * Math.pow(dw.width * 2.1, 2)));
    draught += dw.draughtStrength * inwardPull * (dw.kind === 'door' ? 0.85 : 0.65);
  }

  // Draught reduces perceived warmth slightly
  warmth = clamp01(warmth - draught * 0.24);
  draught = clamp01(draught);

  // Convert normalized warmth into realistic °C delta above ambient
  const tempGain = warmth * (venue.indoor ? 6.5 : 13.5);
  const tempLoss = draught * (venue.indoor ? 1.8 : 4.2);
  const tempC = Number((venue.ambientTempC + tempGain - tempLoss).toFixed(1));

  return { warmth, draught, tempC };
}

export function buildTableComfortMap(
  venue: Venue,
  avgSightlineByTable?: Record<string, number>,
  avgDistanceByTable?: Record<string, number>
): Record<string, TableComfort> {
  const out: Record<string, TableComfort> = {};
  for (const t of venue.tables) {
    const c = sampleComfortAt(venue, t.x, t.z);
    out[t.id] = {
      tableId: t.id,
      warmth: c.warmth,
      draught: c.draught,
      tempC: c.tempC,
      avgSightline: avgSightlineByTable?.[t.id] ?? 0.85,
      avgDistanceM: avgDistanceByTable?.[t.id] ?? Math.hypot(t.x - venue.stage.x, t.z - venue.stage.z),
      stepFree: t.stepFree,
    };
  }
  return out;
}

export function warmthToColor(warmth: number): string {
  // Smooth blend from cool slate-blue -> amber -> warm saffron-gold
  const w = clamp01(warmth);
  if (w < 0.5) {
    const t = w / 0.5;
    const r = Math.round(56 + (225 - 56) * t);
    const g = Math.round(120 + (152 - 120) * t);
    const b = Math.round(196 + (62 - 196) * t);
    return `rgb(${r},${g},${b})`;
  } else {
    const t = (w - 0.5) / 0.5;
    const r = Math.round(225 + (255 - 225) * t);
    const g = Math.round(152 + (116 - 152) * t);
    const b = Math.round(62 + (46 - 62) * t);
    return `rgb(${r},${g},${b})`;
  }
}

export function draughtToColor(draught: number): string {
  const d = clamp01(draught);
  const alpha = (0.05 + d * 0.65).toFixed(2);
  return `rgba(96, 185, 255, ${alpha})`;
}
