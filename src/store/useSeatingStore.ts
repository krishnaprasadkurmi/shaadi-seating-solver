import { create } from 'zustand';
import { createLateRsvpBatch, generateSeedDataset } from '../data/seedGuests';
import { applyThemeToDocument, THEME_BY_ID } from '../data/themes';
import { cloneVenue, generateSeatsForVenue, VENUE_BY_ID, VENUES } from '../data/venues';
import { buildTableComfortMap } from '../lib/comfort';
import { computeAllSeatViews, computeTableAvgSightlines } from '../lib/sightlines';
import { DEFAULT_WEIGHTS, runFullSolve, runLateRsvpResolve } from '../lib/solver';
import type {
  BookingEvent,
  DoorWindow,
  Guest,
  Heater,
  Household,
  KeepApartPair,
  PipelineStage,
  ScreenId,
  Seat,
  SeatView,
  SolveResult,
  SolveWeights,
  TableComfort,
  Theme,
  Venue,
} from '../types';

const HOLD_TTL_MS = 10 * 60 * 1000; // 10 minutes (DynamoDB TTL semantics)
const STORAGE_KEY = 'shaadi_seat_locks_v1';
const CHANNEL_NAME = 'shaadi_booking_sync';

const SESSION_ID = (() => {
  if (typeof window === 'undefined') return 'server';
  const existing = sessionStorage.getItem('shaadi_session_id');
  if (existing) return existing;
  const id = `browser-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  sessionStorage.setItem('shaadi_session_id', id);
  return id;
})();

interface StoredLock {
  status: 'HELD' | 'BOOKED';
  holdUntil: number | null;
  heldBy: string | null;
  bookedBy?: string | null;
  bookedAt?: number | null;
}

function readSharedLocks(): Record<string, StoredLock> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, StoredLock>;
    const now = Date.now();
    // Prune expired holds
    const clean: Record<string, StoredLock> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v.status === 'HELD' && v.holdUntil && v.holdUntil < now) continue;
      clean[k] = v;
    }
    return clean;
  } catch {
    return {};
  }
}

function writeSharedLocks(locks: Record<string, StoredLock>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(locks));
  } catch {
    // ignore storage quota
  }
}

let bookingChannel: BroadcastChannel | null = null;

function broadcastLockUpdate() {
  try {
    if (!bookingChannel && typeof BroadcastChannel !== 'undefined') {
      bookingChannel = new BroadcastChannel(CHANNEL_NAME);
    }
    bookingChannel?.postMessage({ type: 'LOCKS_UPDATED', ts: Date.now() });
  } catch {
    // ignore
  }
}

function computeDerivedVenueData(venue: Venue) {
  const rawSeats = generateSeatsForVenue(venue.tables);
  const locks = readSharedLocks();
  const seats: Seat[] = rawSeats.map((s) => {
    const lock = locks[s.id];
    if (!lock) return s;
    return {
      ...s,
      status: lock.status,
      holdUntil: lock.holdUntil,
      heldBy: lock.heldBy,
      bookedBy: lock.bookedBy ?? null,
      bookedAt: lock.bookedAt ?? null,
    };
  });
  const seatViews = computeAllSeatViews(venue, seats);
  const { avgSightlineByTable, avgDistanceByTable } = computeTableAvgSightlines(seatViews);
  const tableComfort = buildTableComfortMap(venue, avgSightlineByTable, avgDistanceByTable);
  return { seats, seatViews, tableComfort };
}

function applyAssignmentsToSeats(seats: Seat[], result: SolveResult | null): Seat[] {
  if (!result) return seats;
  return seats.map((s) => ({
    ...s,
    guestId: result.seatToGuest[s.id] ?? null,
  }));
}

interface SeatingState {
  sessionId: string;
  screen: ScreenId;
  venue: Venue;
  theme: Theme;
  seats: Seat[];
  seatViews: Record<string, SeatView>;
  tableComfort: Record<string, TableComfort>;

  guests: Guest[];
  households: Household[];
  keepApartPairs: KeepApartPair[];

  weights: SolveWeights;
  solveResult: SolveResult | null;
  isSolving: boolean;
  solveAnimProgress: number; // 0..1 for weightless-solve animation
  pipeline: PipelineStage[];

  selectedTableId: string;
  selectedSeatId: string;
  selectedGuestId: string | null;

  lowPowerMode: boolean;
  reducedMotion: boolean;
  showWarmthLayer: boolean;
  showDraughtLayer: boolean;

  bookingLog: BookingEvent[];
  toast: { message: string; kind: 'info' | 'success' | 'warning' } | null;

  // Actions
  setScreen: (screen: ScreenId) => void;
  selectVenue: (venueId: Venue['id'], keepTheme?: boolean) => void;
  selectTheme: (themeId: Theme['id']) => void;
  setSelectedTable: (tableId: string) => void;
  setSelectedSeat: (seatId: string) => void;
  setSelectedGuest: (guestId: string | null) => void;
  setLowPowerMode: (v: boolean) => void;
  setReducedMotion: (v: boolean) => void;
  setShowWarmthLayer: (v: boolean) => void;
  setShowDraughtLayer: (v: boolean) => void;
  updateWeights: (partial: Partial<SolveWeights>) => void;
  showToast: (message: string, kind?: 'info' | 'success' | 'warning') => void;
  clearToast: () => void;

  // Hall layout mutations (live warmth/draught + sightline updates)
  moveHeater: (heaterId: string, x: number, z: number) => void;
  addHeater: (x: number, z: number) => void;
  removeHeater: (heaterId: string) => void;
  moveTable: (tableId: string, x: number, z: number) => void;
  toggleTableTallCentrepiece: (tableId: string) => void;
  toggleTableStepFree: (tableId: string) => void;
  moveDoorWindow: (id: string, x: number, z: number) => void;
  addKeepApartPair: (hhA: string, hhB: string, reason: string) => void;
  removeKeepApartPair: (id: string) => void;
  importGuestsJson: (guests: Guest[]) => void;

  // Solver workflows
  triggerFullSolve: () => Promise<void>;
  triggerLateRsvp: () => Promise<void>;

  // Seat booking (DynamoDB conditional write simulation + BroadcastChannel sync)
  holdSeat: (seatId: string, guestLabel?: string) => boolean;
  confirmSeat: (seatId: string, guestLabel?: string) => boolean;
  releaseSeat: (seatId: string) => void;
  syncExternalLocks: () => void;

  // Demo reset
  resetDemo: () => void;
}

const initialVenue = cloneVenue(VENUES[0]);
const initialTheme = THEME_BY_ID[initialVenue.defaultThemeId];
const initialSeed = generateSeedDataset(400);
const initialDerived = computeDerivedVenueData(initialVenue);
const initialSolve = runFullSolve(
  initialVenue,
  initialDerived.seats,
  initialDerived.seatViews,
  initialSeed.households,
  initialSeed.guests,
  initialSeed.keepApartPairs,
  DEFAULT_WEIGHTS
);
const initialSeatsWithGuests = applyAssignmentsToSeats(initialDerived.seats, initialSolve);

if (typeof document !== 'undefined') {
  applyThemeToDocument(initialTheme);
}

export const useSeatingStore = create<SeatingState>((set, get) => ({
  sessionId: SESSION_ID,
  screen: 'venues',
  venue: initialVenue,
  theme: initialTheme,
  seats: initialSeatsWithGuests,
  seatViews: initialDerived.seatViews,
  tableComfort: initialDerived.tableComfort,

  guests: initialSeed.guests,
  households: initialSeed.households,
  keepApartPairs: initialSeed.keepApartPairs,

  weights: { ...DEFAULT_WEIGHTS },
  solveResult: initialSolve,
  isSolving: false,
  solveAnimProgress: 1,
  pipeline: [
    { id: 'validate', label: 'ValidateInput', detail: '400 guests, 3 keep-apart pairs verified', status: 'done', durationMs: 42 },
    { id: 'comfort', label: 'BuildComfortField', detail: 'Heaters & draughts sampled per table', status: 'done', durationMs: 38 },
    { id: 'sightlines', label: 'ComputeSightlines', detail: `${initialSeatsWithGuests.length} seat rays cast to mandap`, status: 'done', durationMs: 65 },
    { id: 'parallel', label: 'ParallelSolve', detail: 'Strict & relaxed branches compared', status: 'done', durationMs: initialSolve.solveTimeMs },
    { id: 'explain', label: 'PickBest & ScoreAndExplain', detail: '0 hard violations, reasons attached', status: 'done', durationMs: 24 },
    { id: 'persist', label: 'Persist & AppSync Push', detail: 'Plan live across clients', status: 'done', durationMs: 18 },
  ],

  selectedTableId: 'T9',
  selectedSeatId: 'T9-S4',
  selectedGuestId: initialSolve.seatToGuest['T9-S4'] ?? null,

  lowPowerMode: false,
  reducedMotion:
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  showWarmthLayer: true,
  showDraughtLayer: true,

  bookingLog: [],
  toast: null,

  setScreen: (screen) => set({ screen }),

  selectVenue: (venueId, keepTheme = false) => {
    const template = VENUE_BY_ID[venueId];
    if (!template) return;
    const venue = cloneVenue(template);
    const theme = keepTheme ? get().theme : THEME_BY_ID[venue.defaultThemeId];
    applyThemeToDocument(theme);
    const derived = computeDerivedVenueData(venue);
    const seed = get();
    // Keep a healthy 5% buffer when switching to a smaller venue so households stay atomic
    const maxGuests = venue.capacity >= seed.guests.length + 20 ? seed.guests.length : venue.capacity - 20;
    const activeGuests =
      seed.guests.length > maxGuests ? seed.guests.slice(0, maxGuests) : seed.guests;
    const activeGuestIds = new Set(activeGuests.map((g) => g.id));
    const activeHouseholds = seed.households
      .map((h) => ({ ...h, memberIds: h.memberIds.filter((id) => activeGuestIds.has(id)) }))
      .filter((h) => h.memberIds.length > 0);
    const res = runFullSolve(
      venue,
      derived.seats,
      derived.seatViews,
      activeHouseholds,
      activeGuests,
      seed.keepApartPairs,
      seed.weights
    );
    const seatsWithGuests = applyAssignmentsToSeats(derived.seats, res);
    const heroSeat = seatsWithGuests.find((s) => s.id === 'T9-S4')?.id ?? seatsWithGuests[0].id;
    set({
      venue,
      theme,
      seats: seatsWithGuests,
      seatViews: derived.seatViews,
      tableComfort: derived.tableComfort,
      solveResult: res,
      selectedTableId: 'T9',
      selectedSeatId: heroSeat,
      selectedGuestId: res.seatToGuest[heroSeat] ?? null,
    });
    get().showToast(`Switched to ${venue.name}`, 'info');
  },

  selectTheme: (themeId) => {
    const theme = THEME_BY_ID[themeId];
    if (!theme) return;
    applyThemeToDocument(theme);
    set({ theme });
  },

  setSelectedTable: (tableId) => {
    const seat = get().seats.find((s) => s.tableId === tableId && s.index === 4) ??
      get().seats.find((s) => s.tableId === tableId);
    set({
      selectedTableId: tableId,
      selectedSeatId: seat?.id ?? get().selectedSeatId,
      selectedGuestId: seat?.guestId ?? null,
    });
  },

  setSelectedSeat: (seatId) => {
    const seat = get().seats.find((s) => s.id === seatId);
    if (!seat) return;
    set({
      selectedSeatId: seatId,
      selectedTableId: seat.tableId,
      selectedGuestId: seat.guestId ?? null,
    });
  },

  setSelectedGuest: (guestId) => {
    if (!guestId) {
      set({ selectedGuestId: null });
      return;
    }
    const seatId = get().solveResult?.assignments[guestId];
    const seat = seatId ? get().seats.find((s) => s.id === seatId) : undefined;
    set({
      selectedGuestId: guestId,
      selectedSeatId: seat?.id ?? get().selectedSeatId,
      selectedTableId: seat?.tableId ?? get().selectedTableId,
    });
  },

  setLowPowerMode: (v) => set({ lowPowerMode: v }),
  setReducedMotion: (v) => set({ reducedMotion: v }),
  setShowWarmthLayer: (v) => set({ showWarmthLayer: v }),
  setShowDraughtLayer: (v) => set({ showDraughtLayer: v }),
  updateWeights: (partial) => set((s) => ({ weights: { ...s.weights, ...partial } })),

  showToast: (message, kind = 'info') => {
    set({ toast: { message, kind } });
    window.setTimeout(() => {
      if (get().toast?.message === message) set({ toast: null });
    }, 3600);
  },
  clearToast: () => set({ toast: null }),

  moveHeater: (heaterId, x, z) => {
    const cur = get().venue;
    const hw = cur.hallDims.width / 2 - 1.2;
    const hl = cur.hallDims.length / 2 - 1.2;
    const clampedX = Math.max(-hw, Math.min(hw, Number(x.toFixed(2))));
    const clampedZ = Math.max(-hl, Math.min(hl, Number(z.toFixed(2))));
    const nextVenue: Venue = {
      ...cur,
      heaters: cur.heaters.map((h) =>
        h.id === heaterId ? { ...h, x: clampedX, z: clampedZ } : h
      ),
    };
    const derived = computeDerivedVenueData(nextVenue);
    set({
      venue: nextVenue,
      seats: applyAssignmentsToSeats(derived.seats, get().solveResult),
      seatViews: derived.seatViews,
      tableComfort: derived.tableComfort,
    });
  },

  addHeater: (x, z) => {
    const cur = get().venue;
    const newH: Heater = {
      id: `H-${Date.now().toString(36).slice(-4)}`,
      kind: cur.indoor ? 'radiant' : 'patio',
      x: Number(x.toFixed(2)),
      z: Number(z.toFixed(2)),
      radius: 7.4,
      power: 0.92,
      label: `Heater #${cur.heaters.length + 1}`,
    };
    const nextVenue = { ...cur, heaters: [...cur.heaters, newH] };
    const derived = computeDerivedVenueData(nextVenue);
    set({
      venue: nextVenue,
      seats: applyAssignmentsToSeats(derived.seats, get().solveResult),
      seatViews: derived.seatViews,
      tableComfort: derived.tableComfort,
    });
    get().showToast(`Placed ${newH.label} — warmth field updated`, 'success');
  },

  removeHeater: (heaterId) => {
    const cur = get().venue;
    const nextVenue = { ...cur, heaters: cur.heaters.filter((h) => h.id !== heaterId) };
    const derived = computeDerivedVenueData(nextVenue);
    set({
      venue: nextVenue,
      seats: applyAssignmentsToSeats(derived.seats, get().solveResult),
      seatViews: derived.seatViews,
      tableComfort: derived.tableComfort,
    });
  },

  moveTable: (tableId, x, z) => {
    const cur = get().venue;
    const hw = cur.hallDims.width / 2 - 2.2;
    const hl = cur.hallDims.length / 2 - 2.2;
    const nextVenue: Venue = {
      ...cur,
      tables: cur.tables.map((t) =>
        t.id === tableId
          ? {
              ...t,
              x: Math.max(-hw, Math.min(hw, Number(x.toFixed(2)))),
              z: Math.max(cur.stage.z + 5.2, Math.min(hl, Number(z.toFixed(2)))),
            }
          : t
      ),
    };
    const derived = computeDerivedVenueData(nextVenue);
    set({
      venue: nextVenue,
      seats: applyAssignmentsToSeats(derived.seats, get().solveResult),
      seatViews: derived.seatViews,
      tableComfort: derived.tableComfort,
    });
  },

  toggleTableTallCentrepiece: (tableId) => {
    const cur = get().venue;
    const nextVenue: Venue = {
      ...cur,
      tables: cur.tables.map((t) =>
        t.id === tableId ? { ...t, tallCentrepiece: !t.tallCentrepiece } : t
      ),
    };
    const derived = computeDerivedVenueData(nextVenue);
    set({
      venue: nextVenue,
      seats: applyAssignmentsToSeats(derived.seats, get().solveResult),
      seatViews: derived.seatViews,
      tableComfort: derived.tableComfort,
    });
    get().showToast(`Updated centrepiece & recomputed sight lines`, 'info');
  },

  toggleTableStepFree: (tableId) => {
    const cur = get().venue;
    const nextVenue: Venue = {
      ...cur,
      tables: cur.tables.map((t) =>
        t.id === tableId ? { ...t, stepFree: !t.stepFree } : t
      ),
    };
    const derived = computeDerivedVenueData(nextVenue);
    set({
      venue: nextVenue,
      seats: applyAssignmentsToSeats(derived.seats, get().solveResult),
      seatViews: derived.seatViews,
      tableComfort: derived.tableComfort,
    });
  },

  moveDoorWindow: (id, x, z) => {
    const cur = get().venue;
    const nextVenue: Venue = {
      ...cur,
      doorsWindows: cur.doorsWindows.map((d: DoorWindow) =>
        d.id === id ? { ...d, x: Number(x.toFixed(2)), z: Number(z.toFixed(2)) } : d
      ),
    };
    const derived = computeDerivedVenueData(nextVenue);
    set({
      venue: nextVenue,
      seats: applyAssignmentsToSeats(derived.seats, get().solveResult),
      seatViews: derived.seatViews,
      tableComfort: derived.tableComfort,
    });
  },

  addKeepApartPair: (hhA, hhB, reason) => {
    if (hhA === hhB) return;
    const pair: KeepApartPair = {
      id: `KA-${Date.now().toString(36).slice(-4)}`,
      householdA: hhA,
      householdB: hhB,
      reason: reason || 'Requested separation',
    };
    set((s) => ({ keepApartPairs: [...s.keepApartPairs, pair] }));
    get().showToast('Added keep-apart constraint — re-solve to enforce', 'info');
  },

  removeKeepApartPair: (id) => {
    set((s) => ({ keepApartPairs: s.keepApartPairs.filter((p) => p.id !== id) }));
  },

  importGuestsJson: (newGuests) => {
    // Merge imported guests into households
    const existingHH = new Map(get().households.map((h) => [h.id, { ...h, memberIds: [...h.memberIds] }]));
    for (const g of newGuests) {
      if (!existingHH.has(g.householdId)) {
        existingHH.set(g.householdId, {
          id: g.householdId,
          name: `${g.name.split(' ').pop() ?? 'Guest'} Household`,
          family: g.family,
          memberIds: [],
          priority: g.isVip ? 4 : g.isElder ? 3 : 2,
          hasElder: g.isElder,
          hasWheelchair: g.needsWheelchair,
          hasVip: g.isVip,
          keepApartHouseholdIds: [],
        });
      }
      const hh = existingHH.get(g.householdId)!;
      if (!hh.memberIds.includes(g.id)) hh.memberIds.push(g.id);
      if (g.isElder) hh.hasElder = true;
      if (g.needsWheelchair) hh.hasWheelchair = true;
      if (g.isVip) hh.hasVip = true;
    }
    set((s) => ({
      guests: [...s.guests, ...newGuests],
      households: Array.from(existingHH.values()),
    }));
    get().showToast(`Imported ${newGuests.length} guests`, 'success');
  },

  triggerFullSolve: async () => {
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const reduced = get().reducedMotion;

    const stages: PipelineStage[] = [
      { id: 'validate', label: 'ValidateInput', detail: 'Checking households & keep-apart pairs', status: 'running' },
      { id: 'comfort', label: 'BuildComfortField', detail: 'Sampling heaters & draught doors', status: 'pending' },
      { id: 'sightlines', label: 'ComputeSightlines', detail: 'Raycasting seats to stage & thrones', status: 'pending' },
      { id: 'parallel', label: 'ParallelSolve', detail: 'Running strict & relaxed branches', status: 'pending' },
      { id: 'explain', label: 'PickBest & ScoreAndExplain', detail: 'Checking constraints & fairness', status: 'pending' },
      { id: 'persist', label: 'Persist & AppSync Push', detail: 'Broadcasting seating plan', status: 'pending' },
    ];
    set({ isSolving: true, solveAnimProgress: 0, pipeline: stages });

    const setStage = (idx: number, status: PipelineStage['status'], durationMs?: number, detail?: string) => {
      set((s) => ({
        pipeline: s.pipeline.map((p, i) =>
          i === idx ? { ...p, status, durationMs: durationMs ?? p.durationMs, detail: detail ?? p.detail } : p
        ),
      }));
    };

    // 1. Validate
    await sleep(reduced ? 40 : 280);
    setStage(0, 'done', 44, `${get().guests.length} guests across ${get().households.length} households`);
    setStage(1, 'running');
    set({ solveAnimProgress: 0.2 });

    // 2. Comfort
    await sleep(reduced ? 40 : 300);
    const derived = computeDerivedVenueData(get().venue);
    set({ seatViews: derived.seatViews, tableComfort: derived.tableComfort });
    setStage(1, 'done', 36, `${get().venue.heaters.length} heaters, ${get().venue.doorsWindows.length} draught openings`);
    setStage(2, 'running');
    set({ solveAnimProgress: 0.4 });

    // 3. Sightlines
    await sleep(reduced ? 40 : 320);
    setStage(2, 'done', 58, `${derived.seats.length} seat rays checked against pillars & speakers`);
    setStage(3, 'running');
    set({ solveAnimProgress: 0.58 });

    // 4. Parallel Solve
    const s = get();
    const result = runFullSolve(
      s.venue,
      derived.seats,
      derived.seatViews,
      s.households,
      s.guests,
      s.keepApartPairs,
      s.weights
    );
    await sleep(reduced ? 50 : 420);
    setStage(3, 'done', result.solveTimeMs, `Winner: ${result.branchWon.toUpperCase()} branch`);
    setStage(4, 'running');
    set({ solveAnimProgress: 0.78 });

    // 5. Score & Explain
    await sleep(reduced ? 40 : 280);
    setStage(
      4,
      'done',
      22,
      `${result.hardViolations.length} hard violations · fairness Δ ${result.fairnessDelta.toFixed(3)}`
    );
    setStage(5, 'running');

    // 6. Settle guests
    const seatsWithGuests = applyAssignmentsToSeats(derived.seats, result);
    set({
      solveResult: result,
      seats: seatsWithGuests,
      selectedGuestId: result.seatToGuest[get().selectedSeatId] ?? null,
    });
    await sleep(reduced ? 40 : 380);
    setStage(5, 'done', 16, 'Plan committed & ready for seat booking');
    set({ isSolving: false, solveAnimProgress: 1 });
    get().showToast(
      `Solved ${get().guests.length} guests in ${result.solveTimeMs} ms (${result.hardViolations.length} violations)`,
      'success'
    );
  },

  triggerLateRsvp: async () => {
    const cur = get();
    if (!cur.solveResult) {
      await cur.triggerFullSolve();
    }
    const latest = get();
    const batch = createLateRsvpBatch(latest.guests.length);
    const result = runLateRsvpResolve(
      latest.venue,
      latest.seats,
      latest.seatViews,
      latest.households,
      latest.guests,
      latest.keepApartPairs,
      latest.solveResult!,
      batch.household,
      batch.guests
    );
    const seatsWithGuests = applyAssignmentsToSeats(latest.seats, result);
    set({
      households: [...latest.households, batch.household],
      guests: [...latest.guests, ...batch.guests],
      solveResult: result,
      seats: seatsWithGuests,
      screen: 'ripple',
    });
    get().showToast(
      `Late RSVP ripple: ${result.movedGuests.length} moved, ${result.stayedCount} stayed put`,
      'success'
    );
  },

  // DynamoDB conditional write simulation: AVAILABLE -> HELD (10m TTL)
  holdSeat: (seatId, guestLabel) => {
    const locks = readSharedLocks();
    const existing = locks[seatId];
    const now = Date.now();
    if (existing) {
      if (existing.status === 'BOOKED') {
        set((s) => ({
          bookingLog: [
            {
              id: `EV-${Date.now()}`,
              seatId,
              action: 'CONFLICT',
              actor: SESSION_ID,
              timestamp: now,
              note: `Conditional write rejected: already BOOKED by ${existing.bookedBy ?? 'another browser'}`,
            },
            ...s.bookingLog,
          ],
        }));
        get().showToast(`Seat ${seatId} is already booked by another guest!`, 'warning');
        get().syncExternalLocks();
        return false;
      }
      if (existing.status === 'HELD' && existing.heldBy !== SESSION_ID && existing.holdUntil && existing.holdUntil > now) {
        set((s) => ({
          bookingLog: [
            {
              id: `EV-${Date.now()}`,
              seatId,
              action: 'CONFLICT',
              actor: SESSION_ID,
              timestamp: now,
              note: `Conditional write rejected: HELD by ${existing.heldBy}`,
            },
            ...s.bookingLog,
          ],
        }));
        get().showToast(`Seat ${seatId} is currently held in another browser session.`, 'warning');
        get().syncExternalLocks();
        return false;
      }
    }

    const holdUntil = now + HOLD_TTL_MS;
    locks[seatId] = {
      status: 'HELD',
      holdUntil,
      heldBy: SESSION_ID,
    };
    writeSharedLocks(locks);
    broadcastLockUpdate();

    set((s) => ({
      seats: s.seats.map((seat) =>
        seat.id === seatId
          ? { ...seat, status: 'HELD', holdUntil, heldBy: SESSION_ID }
          : seat
      ),
      bookingLog: [
        {
          id: `EV-${Date.now()}`,
          seatId,
          action: 'HOLD',
          actor: SESSION_ID,
          timestamp: now,
          note: `AVAILABLE → HELD (10m TTL)${guestLabel ? ` for ${guestLabel}` : ''}`,
        },
        ...s.bookingLog,
      ],
    }));
    get().showToast(`Held ${seatId} for 10 minutes — confirm to lock booking`, 'info');
    return true;
  },

  // DynamoDB conditional write simulation: HELD -> BOOKED
  confirmSeat: (seatId, guestLabel) => {
    const locks = readSharedLocks();
    const existing = locks[seatId];
    const now = Date.now();
    if (!existing || existing.status !== 'HELD' || existing.heldBy !== SESSION_ID) {
      get().showToast(`Hold expired or owned by another browser — re-hold first.`, 'warning');
      get().syncExternalLocks();
      return false;
    }

    locks[seatId] = {
      status: 'BOOKED',
      holdUntil: null,
      heldBy: null,
      bookedBy: guestLabel || SESSION_ID,
      bookedAt: now,
    };
    writeSharedLocks(locks);
    broadcastLockUpdate();

    set((s) => ({
      seats: s.seats.map((seat) =>
        seat.id === seatId
          ? {
              ...seat,
              status: 'BOOKED',
              holdUntil: null,
              heldBy: null,
              bookedBy: guestLabel || SESSION_ID,
              bookedAt: now,
            }
          : seat
      ),
      bookingLog: [
        {
          id: `EV-${Date.now()}`,
          seatId,
          action: 'CONFIRM',
          actor: SESSION_ID,
          timestamp: now,
          note: `HELD → BOOKED · SNS confirmation queued with seat view link`,
        },
        ...s.bookingLog,
      ],
    }));
    get().showToast(`Confirmed ${seatId}! Confirmation link ready.`, 'success');
    return true;
  },

  releaseSeat: (seatId) => {
    const locks = readSharedLocks();
    const now = Date.now();
    delete locks[seatId];
    writeSharedLocks(locks);
    broadcastLockUpdate();
    set((s) => ({
      seats: s.seats.map((seat) =>
        seat.id === seatId
          ? { ...seat, status: 'AVAILABLE', holdUntil: null, heldBy: null, bookedBy: null, bookedAt: null }
          : seat
      ),
      bookingLog: [
        {
          id: `EV-${Date.now()}`,
          seatId,
          action: 'RELEASE',
          actor: SESSION_ID,
          timestamp: now,
          note: `Released back to AVAILABLE`,
        },
        ...s.bookingLog,
      ],
    }));
    get().showToast(`Released ${seatId}`, 'info');
  },

  syncExternalLocks: () => {
    const locks = readSharedLocks();
    set((s) => ({
      seats: s.seats.map((seat) => {
        const lock = locks[seat.id];
        if (!lock) {
          return { ...seat, status: 'AVAILABLE', holdUntil: null, heldBy: null, bookedBy: null, bookedAt: null };
        }
        return {
          ...seat,
          status: lock.status,
          holdUntil: lock.holdUntil,
          heldBy: lock.heldBy,
          bookedBy: lock.bookedBy ?? null,
          bookedAt: lock.bookedAt ?? null,
        };
      }),
    }));
  },

  resetDemo: () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
      broadcastLockUpdate();
    } catch {
      // ignore
    }
    const venue = cloneVenue(VENUES[0]);
    const theme = THEME_BY_ID[venue.defaultThemeId];
    applyThemeToDocument(theme);
    const seed = generateSeedDataset(400);
    const derived = computeDerivedVenueData(venue);
    const solveResult = runFullSolve(
      venue,
      derived.seats,
      derived.seatViews,
      seed.households,
      seed.guests,
      seed.keepApartPairs,
      DEFAULT_WEIGHTS
    );
    const seatsWithGuests = applyAssignmentsToSeats(derived.seats, solveResult);
    set({
      venue,
      theme,
      guests: seed.guests,
      households: seed.households,
      keepApartPairs: seed.keepApartPairs,
      seats: seatsWithGuests,
      seatViews: derived.seatViews,
      tableComfort: derived.tableComfort,
      weights: { ...DEFAULT_WEIGHTS },
      solveResult,
      bookingLog: [],
      selectedTableId: 'T9',
      selectedSeatId: 'T9-S4',
      selectedGuestId: solveResult.seatToGuest['T9-S4'] ?? null,
      screen: 'venues',
    });
    get().showToast('Demo reset to 400 seeded guests & Udaipur Courtyard', 'success');
  },
}));

// Cross-tab booking listener
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      useSeatingStore.getState().syncExternalLocks();
    }
  });
  if (typeof BroadcastChannel !== 'undefined') {
    bookingChannel = new BroadcastChannel(CHANNEL_NAME);
    bookingChannel.onmessage = () => {
      useSeatingStore.getState().syncExternalLocks();
    };
  }
}
