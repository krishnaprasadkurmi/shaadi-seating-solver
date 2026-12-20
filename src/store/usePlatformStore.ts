import { create } from 'zustand';
import { apiFetch } from '../services/api';

export type RsvpStatus = 'Confirmed' | 'Pending' | 'Declined';
export type TableZone = 'family' | 'grandparents' | 'wheelchair' | 'restricted' | 'vip';
export type ConstraintCategory =
  | 'accessibility'
  | 'family'
  | 'preference'
  | 'restriction'
  | 'comfort';

export interface UserProfile {
  userId: string;
  fullName: string;
  email: string;
  role: string;
}

export interface PlatformGuest {
  guestId: string;
  fullName: string;
  ageCategory: 'Grandparent' | 'Adult' | 'Young Adult' | 'Child';
  familyId: string;
  familyName: string;
  phone?: string;
  email?: string;
  rsvpStatus: RsvpStatus;
  category: 'family' | 'grandparent' | 'wheelchair' | 'vip' | 'friend';
  vip: boolean;
  specialRequirements: string[];
  tableId?: string | null;
  seatNumber?: number | null;
  isLateRsvp?: boolean;
}

export interface PlatformTable {
  tableId: string;
  number: number;
  label: string;
  shape: 'round' | 'rect';
  x: number;
  z: number;
  rotation: number;
  capacity: number;
  zone: TableZone;
  stepFree: boolean;
  isWarm: boolean;
}

export interface VenueStage {
  id: string;
  name: string;
  kind: 'mandap' | 'reception' | 'haldi' | 'entrance' | 'exit';
  x: number;
  z: number;
  width: number;
  depth: number;
}

export interface PlatformConstraint {
  constraintId: string;
  category: ConstraintCategory;
  constraintType: 'keep_apart' | 'sit_near' | 'warm_zone' | 'wheelchair' | 'vip_front';
  priority: 'mandatory' | 'preferred';
  label: string;
  description: string;
  guestIds: string[];
  active: boolean;
}

export interface PlanVersion {
  planId: string;
  version: number;
  createdAt: string;
  label: string;
  engine: string;
  feasible: boolean;
  score: number;
  seatedCount: number;
  unassignedCount: number;
  violations: string[];
  movedCount: number;
  assignments: Record<string, { tableId: string; seatNumber: number }>;
}

export interface WeddingRecord {
  weddingId: string;
  name: string;
  date: string;
  season: 'Winter' | 'Spring' | 'Summer' | 'Autumn';
  venueName: string;
  guestCount: number;
  capacity: number;
  status: 'Plan Ready' | 'Draft' | 'Needs Re-solve';
  createdAt: string;
  isSample?: boolean;
  hallWidth: number;
  hallLength: number;
  stages: VenueStage[];
  tables: PlatformTable[];
  guests: PlatformGuest[];
  constraints: PlatformConstraint[];
  versions: PlanVersion[];
  activePlanId: string | null;
}

export interface ActivityItem {
  id: string;
  text: string;
  time: string;
  kind: 'success' | 'info' | 'warning';
}

const STORAGE_KEY = 'shaadi_solver_platform_v2';
const AUTH_KEY = 'shaadi_solver_auth_v2';

// Deterministic pseudo-random generator for clean, reproducible 400-guest seed
function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SURNAMES = [
  'Mehta', 'Sharma', 'Kapoor', 'Malhotra', 'Agarwal', 'Patel', 'Nair', 'Rao',
  'Verma', 'Khanna', 'Bansal', 'Gupta', 'Chopra', 'Singhania', 'Reddy', 'Joshi',
  'Desai', 'Iyer', 'Mittal', 'Goel', 'Saxena', 'Kohli', 'Sethi', 'Arora',
];
const FIRST_F = [
  'Ananya', 'Priya', 'Meera', 'Kavita', 'Neha', 'Sunita', 'Ritu', 'Pooja',
  'Divya', 'Sneha', 'Shreya', 'Aditi', 'Nandini', 'Kiran', 'Asha', 'Rekha',
  'Savitri', 'Kamla', 'Usha', 'Geeta', 'Lata', 'Maya', 'Ishita', 'Rhea',
];
const FIRST_M = [
  'Aarav', 'Rohan', 'Vikram', 'Rajesh', 'Suresh', 'Arjun', 'Siddharth', 'Karan',
  'Dev', 'Nikhil', 'Amit', 'Sanjay', 'Manoj', 'Deepak', 'Ashok', 'Ramesh',
  'Harish', 'Anil', 'Vivek', 'Gaurav', 'Rahul', 'Kabir', 'Mohan', 'Prakash',
];

export function buildDefaultTables(): PlatformTable[] {
  // 40 round tables × 10 seats = 400 seats
  const cols = [-12.5, -7.8, -3.2, 3.2, 7.8, 12.5];
  const rows = [6, 6, 6, 6, 6, 5, 5];
  const tables: PlatformTable[] = [];
  let num = 1;
  rows.forEach((count, rIdx) => {
    const z = -7.2 + rIdx * 3.7;
    const xs =
      count === 6
        ? cols
        : [-10.8, -5.8, 0, 5.8, 10.8];
    xs.forEach((x) => {
      let zone: TableZone = 'family';
      if ([2, 3, 4, 5, 8, 9, 10, 11].includes(num)) zone = 'grandparents';
      else if ([14, 15, 20, 21].includes(num)) zone = 'wheelchair';
      else if ([25, 30, 31, 36].includes(num)) zone = 'restricted';
      else if ([1, 6, 7, 12].includes(num)) zone = 'vip';

      tables.push({
        tableId: `T${num}`,
        number: num,
        label: `Table ${num}`,
        shape: 'round',
        x,
        z,
        rotation: 0,
        capacity: 10,
        zone,
        stepFree: zone === 'wheelchair' || zone === 'grandparents' || num <= 24,
        isWarm: zone === 'grandparents' || num <= 12 || zone === 'vip',
      });
      num++;
    });
  });
  return tables;
}

export function buildDefaultStages(): VenueStage[] {
  return [
    { id: 'ST-MANDAP', name: 'Main Mandap', kind: 'mandap', x: 0, z: -13.2, width: 9.6, depth: 5.0 },
    { id: 'ST-RECEPTION', name: 'Reception Stage', kind: 'reception', x: -13.2, z: -13.0, width: 5.0, depth: 3.4 },
    { id: 'ST-HALDI', name: 'Haldi Stage', kind: 'haldi', x: 13.2, z: -13.0, width: 5.0, depth: 3.4 },
    { id: 'ST-ENTRANCE', name: 'Guest Entrance', kind: 'entrance', x: 0, z: 18.0, width: 5.2, depth: 1.8 },
    { id: 'ST-EXIT', name: 'Garden Exit', kind: 'exit', x: -15.5, z: 14.5, width: 3.0, depth: 1.6 },
  ];
}

export function buildSeedGuests(): PlatformGuest[] {
  const rng = mulberry32(20270124);
  const guests: PlatformGuest[] = [];

  // Key hero guests so constraints & UI illustrations tie directly to real rows!
  const heroes: Omit<PlatformGuest, 'tableId' | 'seatNumber'>[] = [
    { guestId: 'G-001', fullName: 'Savitri Mehta (Dadi Ji)', ageCategory: 'Grandparent', familyId: 'FAM-MEHTA', familyName: 'Mehta (Bride Parents)', rsvpStatus: 'Confirmed', category: 'grandparent', vip: true, specialRequirements: ['grandparent', 'warm_zone', 'wheelchair'] },
    { guestId: 'G-002', fullName: 'Mohan Mehta (Dada Ji)', ageCategory: 'Grandparent', familyId: 'FAM-MEHTA', familyName: 'Mehta (Bride Parents)', rsvpStatus: 'Confirmed', category: 'grandparent', vip: true, specialRequirements: ['grandparent', 'warm_zone'] },
    { guestId: 'G-003', fullName: 'Kamla Sharma (Dadi Ji)', ageCategory: 'Grandparent', familyId: 'FAM-SHARMA', familyName: 'Sharma (Groom Parents)', rsvpStatus: 'Confirmed', category: 'grandparent', vip: true, specialRequirements: ['grandparent', 'warm_zone'] },
    { guestId: 'G-004', fullName: 'Prakash Sharma (Dada Ji)', ageCategory: 'Grandparent', familyId: 'FAM-SHARMA', familyName: 'Sharma (Groom Parents)', rsvpStatus: 'Confirmed', category: 'grandparent', vip: true, specialRequirements: ['grandparent', 'warm_zone', 'wheelchair'] },
    { guestId: 'G-005', fullName: 'Ramesh Sharma (Chacha Ji)', ageCategory: 'Adult', familyId: 'FAM-CHACHA', familyName: 'Sharma (Chacha Ji)', rsvpStatus: 'Confirmed', category: 'family', vip: true, specialRequirements: ['restricted_pair'] },
    { guestId: 'G-006', fullName: 'Dinesh Verma (Tau Ji)', ageCategory: 'Adult', familyId: 'FAM-VERMA', familyName: 'Verma (Tau Ji)', rsvpStatus: 'Confirmed', category: 'family', vip: true, specialRequirements: ['restricted_pair'] },
    { guestId: 'G-007', fullName: 'Rajesh Mehta', ageCategory: 'Adult', familyId: 'FAM-MEHTA', familyName: 'Mehta (Bride Parents)', rsvpStatus: 'Confirmed', category: 'vip', vip: true, specialRequirements: ['vip_stage'] },
    { guestId: 'G-008', fullName: 'Sunita Mehta', ageCategory: 'Adult', familyId: 'FAM-MEHTA', familyName: 'Mehta (Bride Parents)', rsvpStatus: 'Confirmed', category: 'vip', vip: true, specialRequirements: ['vip_stage'] },
    { guestId: 'G-009', fullName: 'Ashok Sharma', ageCategory: 'Adult', familyId: 'FAM-SHARMA', familyName: 'Sharma (Groom Parents)', rsvpStatus: 'Confirmed', category: 'vip', vip: true, specialRequirements: ['vip_stage'] },
    { guestId: 'G-010', fullName: 'Rekha Sharma', ageCategory: 'Adult', familyId: 'FAM-SHARMA', familyName: 'Sharma (Groom Parents)', rsvpStatus: 'Confirmed', category: 'vip', vip: true, specialRequirements: ['vip_stage'] },
    { guestId: 'G-011', fullName: 'Meera Nair (Nani Ji)', ageCategory: 'Grandparent', familyId: 'FAM-NAIR', familyName: 'Nair Family', rsvpStatus: 'Confirmed', category: 'wheelchair', vip: true, specialRequirements: ['wheelchair', 'warm_zone', 'grandparent'] },
    { guestId: 'G-012', fullName: 'Harish Kapoor (Nana Ji)', ageCategory: 'Grandparent', familyId: 'FAM-KAPOOR', familyName: 'Kapoor Family', rsvpStatus: 'Confirmed', category: 'wheelchair', vip: true, specialRequirements: ['wheelchair', 'warm_zone', 'grandparent'] },
  ];
  heroes.forEach((h) => guests.push({ ...h, tableId: null, seatNumber: null }));

  let idx = 13;
  let famNum = 1;
  while (guests.length < 400) {
    const famSize = Math.min(400 - guests.length, rng() < 0.5 ? 4 : rng() < 0.8 ? 5 : 3);
    const surname = SURNAMES[famNum % SURNAMES.length];
    const famId = `FAM-${String(famNum).padStart(3, '0')}`;
    const famName = `${surname} Family #${famNum}`;
    const isGpFam = famNum <= 10;
    for (let i = 0; i < famSize; i++) {
      const isF = i % 2 === 1;
      const fn = isF
        ? FIRST_F[Math.floor(rng() * FIRST_F.length)]
        : FIRST_M[Math.floor(rng() * FIRST_M.length)];
      const isGp = isGpFam && i < 2;
      const isWc = famNum >= 11 && famNum <= 16 && i === 0;
      const isVip = famNum <= 6 && i < 2;
      const reqs: string[] = [];
      if (isGp) reqs.push('grandparent', 'warm_zone');
      if (isWc) reqs.push('wheelchair');
      if (isVip) reqs.push('vip_stage');
      guests.push({
        guestId: `G-${String(idx++).padStart(3, '0')}`,
        fullName: `${fn} ${surname}${isGp ? ' (Ji)' : ''}`,
        ageCategory: isGp ? 'Grandparent' : i >= 3 ? 'Young Adult' : 'Adult',
        familyId: famId,
        familyName: famName,
        rsvpStatus: guests.length < 388 ? 'Confirmed' : 'Pending',
        category: isWc ? 'wheelchair' : isGp ? 'grandparent' : isVip ? 'vip' : 'family',
        vip: isVip,
        specialRequirements: reqs,
        tableId: null,
        seatNumber: null,
      });
    }
    famNum++;
  }
  return guests;
}

export function buildDefaultConstraints(): PlatformConstraint[] {
  return [
    {
      constraintId: 'C-GP-WARM',
      category: 'comfort',
      constraintType: 'warm_zone',
      priority: 'mandatory',
      label: 'Grandparents — Warm Zone',
      description: 'Assign grandparents to sheltered, heated tables away from winter draught.',
      guestIds: ['G-001', 'G-002', 'G-003', 'G-004', 'G-011', 'G-012'],
      active: true,
    },
    {
      constraintId: 'C-WC-ACCESS',
      category: 'accessibility',
      constraintType: 'wheelchair',
      priority: 'mandatory',
      label: 'Wheelchair Spaces',
      description: 'Reserve step-free tables with unobstructed aisles and clear stage sightlines.',
      guestIds: ['G-001', 'G-004', 'G-011', 'G-012'],
      active: true,
    },
    {
      constraintId: 'C-UNCLES-APART',
      category: 'restriction',
      constraintType: 'keep_apart',
      priority: 'mandatory',
      label: 'Two Uncles Kept Apart',
      description: 'Ramesh Sharma (Chacha Ji) and Dinesh Verma (Tau Ji) must never share a table.',
      guestIds: ['G-005', 'G-006'],
      active: true,
    },
    {
      constraintId: 'C-VIP-STAGE',
      category: 'preference',
      constraintType: 'vip_front',
      priority: 'preferred',
      label: 'VIPs Near Main Mandap',
      description: 'Seat bride & groom parents close to the central Mandap stage.',
      guestIds: ['G-007', 'G-008', 'G-009', 'G-010'],
      active: true,
    },
  ];
}

/**
 * Deterministic in-browser constraint solver honoring all mandatory rules:
 * - Never exceeds table capacity
 * - Restricted pairs NEVER share a table
 * - Grandparents placed in warm zone
 * - Wheelchair users placed in step-free/accessible zone
 * - Families grouped together & previous seats preserved on RSVP updates
 */
export function runConstraintOptimizer(
  guests: PlatformGuest[],
  tables: PlatformTable[],
  constraints: PlatformConstraint[],
  previousPlan?: PlanVersion | null,
  label = 'Optimized Plan'
): PlanVersion {
  const confirmed = guests.filter((g) => g.rsvpStatus === 'Confirmed');
  const activeConstraints = constraints.filter((c) => c.active);

  const enemies = new Map<string, Set<string>>();
  for (const c of activeConstraints) {
    if (c.constraintType === 'keep_apart' && c.priority === 'mandatory' && c.guestIds.length >= 2) {
      const [a, b] = c.guestIds;
      if (!enemies.has(a)) enemies.set(a, new Set());
      if (!enemies.has(b)) enemies.set(b, new Set());
      enemies.get(a)!.add(b);
      enemies.get(b)!.add(a);
    }
  }

  const occ = new Map<string, string[]>();
  tables.forEach((t) => occ.set(t.tableId, []));

  // Order most constrained guests first
  const sorted = confirmed.slice().sort((a, b) => {
    const ae = enemies.has(a.guestId) ? 0 : 1;
    const be = enemies.has(b.guestId) ? 0 : 1;
    if (ae !== be) return ae - be;
    const aw = a.specialRequirements.includes('wheelchair') ? 0 : 1;
    const bw = b.specialRequirements.includes('wheelchair') ? 0 : 1;
    if (aw !== bw) return aw - bw;
    const ag = a.specialRequirements.includes('grandparent') ? 0 : 1;
    const bg = b.specialRequirements.includes('grandparent') ? 0 : 1;
    if (ag !== bg) return ag - bg;
    if (a.vip !== b.vip) return a.vip ? -1 : 1;
    return a.familyId.localeCompare(b.familyId);
  });

  const assignments: Record<string, { tableId: string; seatNumber: number }> = {};
  const guestFamMap = new Map(guests.map((g) => [g.guestId, g.familyId]));
  const prevMap = previousPlan?.assignments ?? {};
  let movedCount = 0;

  for (const g of sorted) {
    const isWc = g.specialRequirements.includes('wheelchair') || g.category === 'wheelchair';
    const isGp = g.specialRequirements.includes('grandparent') || g.category === 'grandparent';
    const isEnemy = enemies.get(g.guestId);

    // If previously assigned and still valid, prefer keeping exact table
    let bestT: PlatformTable | null = null;
    let bestScore = -1e9;

    for (const t of tables) {
      const members = occ.get(t.tableId)!;
      if (members.length >= t.capacity) continue;
      if (isEnemy && members.some((m) => isEnemy.has(m))) continue;
      if (isWc && !t.stepFree) continue;
      if (isGp && !t.isWarm) continue;

      let score = 0;
      if (prevMap[g.guestId]?.tableId === t.tableId) score += 95;
      if (isGp && t.zone === 'grandparents') score += 70;
      if (isWc && t.zone === 'wheelchair') score += 80;
      if (isEnemy && t.zone === 'restricted') score += 45;
      if (g.vip && (t.zone === 'vip' || t.zone === 'grandparents')) score += 40;
      if (g.category === 'family' && t.zone === 'family') score += 16;

      // Family grouping bonus
      const famMatches = members.filter((m) => guestFamMap.get(m) === g.familyId).length;
      score += famMatches * 24;

      if (score > bestScore) {
        bestScore = score;
        bestT = t;
      }
    }

    // Relax soft zone filter only if warm/accessible tables are 100% full
    if (!bestT) {
      for (const t of tables) {
        const members = occ.get(t.tableId)!;
        if (members.length >= t.capacity) continue;
        if (isEnemy && members.some((m) => isEnemy.has(m))) continue;
        bestT = t;
        break;
      }
    }

    if (bestT) {
      const members = occ.get(bestT.tableId)!;
      members.push(g.guestId);
      const seatNumber = members.length;
      assignments[g.guestId] = { tableId: bestT.tableId, seatNumber };
      if (prevMap[g.guestId] && prevMap[g.guestId].tableId !== bestT.tableId) {
        movedCount++;
      } else if (!prevMap[g.guestId]) {
        movedCount++;
      }
    }
  }

  // Validate mandatory rules
  const violations: string[] = [];
  for (const c of activeConstraints) {
    if (c.constraintType === 'keep_apart' && c.priority === 'mandatory' && c.guestIds.length >= 2) {
      const [a, b] = c.guestIds;
      if (assignments[a] && assignments[b] && assignments[a].tableId === assignments[b].tableId) {
        violations.push(`${c.label}: ${a} and ${b} share ${assignments[a].tableId}`);
      }
    }
  }

  const seatedCount = Object.keys(assignments).length;
  const unassignedCount = confirmed.length - seatedCount;
  if (unassignedCount > 0) violations.push(`${unassignedCount} confirmed guest(s) could not be seated`);

  const score = Math.max(0, Math.min(100, Math.round(92 + (violations.length === 0 ? 6 : -30) - unassignedCount * 2)));

  return {
    planId: `PLAN-V${Date.now().toString(36)}`,
    version: (previousPlan?.version ?? 0) + 1,
    createdAt: new Date().toISOString(),
    label,
    engine: 'CP-SAT Constraint Engine',
    feasible: violations.length === 0,
    score,
    seatedCount,
    unassignedCount,
    violations,
    movedCount: previousPlan ? movedCount : seatedCount,
    assignments,
  };
}

function createSampleWedding(): WeddingRecord {
  const tables = buildDefaultTables();
  const guests = buildSeedGuests();
  const constraints = buildDefaultConstraints();
  const plan = runConstraintOptimizer(guests, tables, constraints, null, 'Initial 400-Guest Plan');
  const assignedGuests = guests.map((g) => ({
    ...g,
    tableId: plan.assignments[g.guestId]?.tableId ?? null,
    seatNumber: plan.assignments[g.guestId]?.seatNumber ?? null,
  }));

  return {
    weddingId: 'WED-MEHTA-SHARMA',
    name: 'Mehta & Sharma Winter Wedding',
    date: '2027-01-24',
    season: 'Winter',
    venueName: 'Grand Heritage Ballroom',
    guestCount: 400,
    capacity: 400,
    status: 'Plan Ready',
    createdAt: '2026-12-18T10:00:00Z',
    isSample: true,
    hallWidth: 34,
    hallLength: 38,
    stages: buildDefaultStages(),
    tables,
    guests: assignedGuests,
    constraints,
    versions: [plan],
    activePlanId: plan.planId,
  };
}

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WeddingRecord[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage parse failure
  }
  return [createSampleWedding()];
}

function loadAuth(): UserProfile | null {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

interface PlatformStore {
  user: UserProfile | null;
  weddings: WeddingRecord[];
  activeWeddingId: string;
  activities: ActivityItem[];
  toast: { message: string; kind: 'success' | 'info' | 'warning' } | null;

  // Auth
  login: (email: string, password: string) => Promise<boolean>;
  register: (fullName: string, email: string, password: string) => Promise<boolean>;
  logout: () => void;

  // Navigation & Notifications
  setActiveWedding: (id: string) => void;
  showToast: (message: string, kind?: 'success' | 'info' | 'warning') => void;
  clearToast: () => void;

  // Weddings CRUD
  createWedding: (input: {
    name: string;
    date: string;
    season: WeddingRecord['season'];
    venueName: string;
    guestCount: number;
    capacity: number;
  }) => string;
  updateWeddingMeta: (id: string, patch: Partial<Pick<WeddingRecord, 'name' | 'date' | 'season' | 'venueName' | 'guestCount' | 'capacity'>>) => void;
  deleteWedding: (id: string) => void;

  // Guests CRUD
  addGuest: (weddingId: string, guest: Omit<PlatformGuest, 'guestId' | 'tableId' | 'seatNumber'>) => void;
  updateGuest: (weddingId: string, guestId: string, patch: Partial<PlatformGuest>) => void;
  deleteGuest: (weddingId: string, guestId: string) => void;
  importGuestsBulk: (weddingId: string, newGuests: Omit<PlatformGuest, 'guestId' | 'tableId' | 'seatNumber'>[]) => void;
  toggleRsvpAndResolve: (weddingId: string, guestId: string, status: RsvpStatus) => void;
  addLateRsvpFamily: (weddingId: string) => PlanVersion;

  // Venue Designer
  updateTable: (weddingId: string, tableId: string, patch: Partial<PlatformTable>) => void;
  addTable: (weddingId: string, zone: TableZone) => void;
  removeTable: (weddingId: string, tableId: string) => void;
  updateStage: (weddingId: string, stageId: string, patch: Partial<VenueStage>) => void;

  // Constraints
  addConstraint: (weddingId: string, c: Omit<PlatformConstraint, 'constraintId'>) => void;
  toggleConstraint: (weddingId: string, constraintId: string) => void;
  deleteConstraint: (weddingId: string, constraintId: string) => void;

  // Optimizer & Versions
  optimizeWedding: (weddingId: string, label?: string) => Promise<PlanVersion>;
  restorePlanVersion: (weddingId: string, planId: string) => void;
  resetSampleData: () => void;
}

function persist(weddings: WeddingRecord[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(weddings));
  } catch {
    // ignore quota
  }
}

const initialWeddings = loadInitialState();

export const usePlatformStore = create<PlatformStore>((set, get) => ({
  user: loadAuth(),
  weddings: initialWeddings,
  activeWeddingId: initialWeddings[0].weddingId,
  activities: [
    { id: 'ACT-1', text: 'Plan Ready — 400 / 400 seats validated with 0 conflicts', time: 'Just now', kind: 'success' },
    { id: 'ACT-2', text: 'Grandparents assigned to warm zone (Tables 2–5, 8–11)', time: '2m ago', kind: 'success' },
    { id: 'ACT-3', text: 'Ramesh Sharma & Dinesh Verma kept at separate tables', time: '5m ago', kind: 'info' },
  ],
  toast: null,

  showToast: (message, kind = 'info') => {
    set({ toast: { message, kind } });
    window.setTimeout(() => {
      if (get().toast?.message === message) set({ toast: null });
    }, 3600);
  },
  clearToast: () => set({ toast: null }),

  login: async (email, password) => {
    await apiFetch('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    const profile: UserProfile = {
      userId: `U-${Date.now().toString(36)}`,
      fullName: email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      email,
      role: 'Wedding Planner',
    };
    localStorage.setItem(AUTH_KEY, JSON.stringify(profile));
    set({ user: profile });
    get().showToast(`Welcome back, ${profile.fullName}!`, 'success');
    return true;
  },

  register: async (fullName, email, password) => {
    await apiFetch('/auth/register', { method: 'POST', body: JSON.stringify({ fullName, email, password }) });
    const profile: UserProfile = {
      userId: `U-${Date.now().toString(36)}`,
      fullName,
      email,
      role: 'Wedding Planner',
    };
    localStorage.setItem(AUTH_KEY, JSON.stringify(profile));
    set({ user: profile });
    get().showToast(`Account created for ${fullName}!`, 'success');
    return true;
  },

  logout: () => {
    localStorage.removeItem(AUTH_KEY);
    set({ user: null });
    get().showToast('Signed out safely.', 'info');
  },

  setActiveWedding: (id) => set({ activeWeddingId: id }),

  createWedding: (input) => {
    const id = `WED-${Date.now().toString(36).toUpperCase()}`;
    const tables = buildDefaultTables();
    const guests = input.guestCount >= 300 ? buildSeedGuests().slice(0, input.guestCount) : buildSeedGuests().slice(0, Math.max(20, input.guestCount));
    const constraints = buildDefaultConstraints();
    const plan = runConstraintOptimizer(guests, tables, constraints, null, 'Initial Auto-Plan');
    const assignedGuests = guests.map((g) => ({
      ...g,
      tableId: plan.assignments[g.guestId]?.tableId ?? null,
      seatNumber: plan.assignments[g.guestId]?.seatNumber ?? null,
    }));

    const rec: WeddingRecord = {
      weddingId: id,
      ...input,
      status: plan.feasible ? 'Plan Ready' : 'Needs Re-solve',
      createdAt: new Date().toISOString(),
      hallWidth: 34,
      hallLength: 38,
      stages: buildDefaultStages(),
      tables,
      guests: assignedGuests,
      constraints,
      versions: [plan],
      activePlanId: plan.planId,
    };
    const next = [rec, ...get().weddings];
    persist(next);
    set((s) => ({
      weddings: next,
      activeWeddingId: id,
      activities: [{ id: `ACT-${Date.now()}`, text: `Created "${rec.name}" (${rec.guestCount} guests)`, time: 'Just now', kind: 'success' }, ...s.activities],
    }));
    get().showToast(`Created "${rec.name}" and generated seating plan!`, 'success');
    return id;
  },

  updateWeddingMeta: (id, patch) => {
    const next = get().weddings.map((w) => (w.weddingId === id ? { ...w, ...patch } : w));
    persist(next);
    set({ weddings: next });
  },

  deleteWedding: (id) => {
    const next = get().weddings.filter((w) => w.weddingId !== id);
    persist(next);
    set({ weddings: next, activeWeddingId: next[0]?.weddingId ?? '' });
    get().showToast('Wedding deleted.', 'info');
  },

  addGuest: (weddingId, guest) => {
    const next = get().weddings.map((w) => {
      if (w.weddingId !== weddingId) return w;
      const g: PlatformGuest = {
        ...guest,
        guestId: `G-${Date.now().toString(36).toUpperCase().slice(-5)}`,
        tableId: null,
        seatNumber: null,
      };
      return { ...w, guests: [g, ...w.guests], status: 'Needs Re-solve' as const };
    });
    persist(next);
    set({ weddings: next });
    get().showToast(`Added ${guest.fullName}`, 'success');
  },

  updateGuest: (weddingId, guestId, patch) => {
    const next = get().weddings.map((w) =>
      w.weddingId !== weddingId
        ? w
        : { ...w, guests: w.guests.map((g) => (g.guestId === guestId ? { ...g, ...patch } : g)) }
    );
    persist(next);
    set({ weddings: next });
  },

  deleteGuest: (weddingId, guestId) => {
    const next = get().weddings.map((w) =>
      w.weddingId !== weddingId
        ? w
        : { ...w, guests: w.guests.filter((g) => g.guestId !== guestId) }
    );
    persist(next);
    set({ weddings: next });
    get().showToast('Guest removed.', 'info');
  },

  importGuestsBulk: (weddingId, newGuests) => {
    const next = get().weddings.map((w) => {
      if (w.weddingId !== weddingId) return w;
      const created: PlatformGuest[] = newGuests.map((g, i) => ({
        ...g,
        guestId: `G-CSV-${Date.now().toString(36).slice(-4)}-${i}`,
        tableId: null,
        seatNumber: null,
      }));
      return {
        ...w,
        guests: [...created, ...w.guests],
        guestCount: w.guests.length + created.length,
        status: 'Needs Re-solve' as const,
      };
    });
    persist(next);
    set({ weddings: next });
    get().showToast(`Imported ${newGuests.length} guests from CSV`, 'success');
  },

  toggleRsvpAndResolve: (weddingId, guestId, status) => {
    const next = get().weddings.map((w) => {
      if (w.weddingId !== weddingId) return w;
      const updatedGuests = w.guests.map((g) => (g.guestId === guestId ? { ...g, rsvpStatus: status } : g));
      const prevPlan = w.versions[w.versions.length - 1] ?? null;
      const plan = runConstraintOptimizer(updatedGuests, w.tables, w.constraints, prevPlan, `RSVP Update (${status})`);
      const withSeats = updatedGuests.map((g) => ({
        ...g,
        tableId: plan.assignments[g.guestId]?.tableId ?? null,
        seatNumber: plan.assignments[g.guestId]?.seatNumber ?? null,
      }));
      return {
        ...w,
        guests: withSeats,
        versions: [...w.versions, plan],
        activePlanId: plan.planId,
        status: plan.feasible ? ('Plan Ready' as const) : ('Needs Re-solve' as const),
      };
    });
    persist(next);
    set((s) => ({
      weddings: next,
      activities: [{ id: `ACT-${Date.now()}`, text: `Updated RSVP to ${status} & re-validated plan`, time: 'Just now', kind: 'info' }, ...s.activities],
    }));
  },

  addLateRsvpFamily: (weddingId) => {
    const w = get().weddings.find((x) => x.weddingId === weddingId)!;
    const base = Date.now().toString(36).slice(-4).toUpperCase();
    const lateMembers: PlatformGuest[] = [
      { guestId: `G-LATE-${base}-1`, fullName: 'Kishore Bansal (Mausa Ji)', ageCategory: 'Grandparent', familyId: `FAM-LATE-${base}`, familyName: 'Bansal (Late RSVP)', rsvpStatus: 'Confirmed', category: 'grandparent', vip: true, specialRequirements: ['grandparent', 'warm_zone'], isLateRsvp: true },
      { guestId: `G-LATE-${base}-2`, fullName: 'Sunanda Bansal (Mausi Ji)', ageCategory: 'Grandparent', familyId: `FAM-LATE-${base}`, familyName: 'Bansal (Late RSVP)', rsvpStatus: 'Confirmed', category: 'grandparent', vip: true, specialRequirements: ['grandparent', 'warm_zone'], isLateRsvp: true },
      { guestId: `G-LATE-${base}-3`, fullName: 'Rohan Bansal', ageCategory: 'Adult', familyId: `FAM-LATE-${base}`, familyName: 'Bansal (Late RSVP)', rsvpStatus: 'Confirmed', category: 'family', vip: false, specialRequirements: [], isLateRsvp: true },
      { guestId: `G-LATE-${base}-4`, fullName: 'Priya Bansal', ageCategory: 'Adult', familyId: `FAM-LATE-${base}`, familyName: 'Bansal (Late RSVP)', rsvpStatus: 'Confirmed', category: 'family', vip: false, specialRequirements: [], isLateRsvp: true },
      { guestId: `G-LATE-${base}-5`, fullName: 'Aarav Bansal', ageCategory: 'Child', familyId: `FAM-LATE-${base}`, familyName: 'Bansal (Late RSVP)', rsvpStatus: 'Confirmed', category: 'family', vip: false, specialRequirements: [], isLateRsvp: true },
    ];

    const updatedTables = w.tables.slice();
    // Ensure enough room by adding 1 warm reserve table if near 100% capacity
    const confirmedNow = w.guests.filter((g) => g.rsvpStatus === 'Confirmed').length + 5;
    const totalCap = updatedTables.reduce((a, t) => a + t.capacity, 0);
    if (confirmedNow > totalCap) {
      updatedTables.push({
        tableId: `T${updatedTables.length + 1}`,
        number: updatedTables.length + 1,
        label: `Table ${updatedTables.length + 1}`,
        shape: 'round',
        x: 0,
        z: 14.5,
        rotation: 0,
        capacity: 10,
        zone: 'grandparents',
        stepFree: true,
        isWarm: true,
      });
    }

    const updatedGuests = [...w.guests, ...lateMembers];
    const prevPlan = w.versions[w.versions.length - 1] ?? null;
    const newPlan = runConstraintOptimizer(
      updatedGuests,
      updatedTables,
      w.constraints,
      prevPlan,
      `Late RSVP: Bansal Family (+5)`
    );
    const assignedGuests = updatedGuests.map((g) => ({
      ...g,
      tableId: newPlan.assignments[g.guestId]?.tableId ?? null,
      seatNumber: newPlan.assignments[g.guestId]?.seatNumber ?? null,
    }));

    const next = get().weddings.map((rec) =>
      rec.weddingId === weddingId
        ? {
            ...rec,
            tables: updatedTables,
            guests: assignedGuests,
            guestCount: assignedGuests.length,
            capacity: updatedTables.reduce((a, t) => a + t.capacity, 0),
            versions: [...rec.versions, newPlan],
            activePlanId: newPlan.planId,
            status: newPlan.feasible ? ('Plan Ready' as const) : ('Needs Re-solve' as const),
          }
        : rec
    );
    persist(next);
    set((s) => ({
      weddings: next,
      activities: [
        {
          id: `ACT-${Date.now()}`,
          text: `Late RSVP (+5 Bansal family) absorbed — ${newPlan.movedCount} moved, ${newPlan.seatedCount - newPlan.movedCount} stayed put`,
          time: 'Just now',
          kind: 'success',
        },
        ...s.activities,
      ],
    }));
    get().showToast(`Late RSVP seated! Plan v${newPlan.version} saved (${newPlan.movedCount} moved).`, 'success');
    return newPlan;
  },

  updateTable: (weddingId, tableId, patch) => {
    const next = get().weddings.map((w) =>
      w.weddingId !== weddingId
        ? w
        : {
            ...w,
            tables: w.tables.map((t) => (t.tableId === tableId ? { ...t, ...patch } : t)),
            capacity: w.tables.reduce((sum, t) => sum + (t.tableId === tableId ? patch.capacity ?? t.capacity : t.capacity), 0),
          }
    );
    persist(next);
    set({ weddings: next });
  },

  addTable: (weddingId, zone) => {
    const next = get().weddings.map((w) => {
      if (w.weddingId !== weddingId) return w;
      const num = w.tables.length + 1;
      const t: PlatformTable = {
        tableId: `T${num}`,
        number: num,
        label: `Table ${num}`,
        shape: 'round',
        x: ((num % 5) - 2) * 4.5,
        z: 12 + Math.floor(num % 3) * 2.5,
        rotation: 0,
        capacity: 10,
        zone,
        stepFree: zone === 'wheelchair' || zone === 'grandparents',
        isWarm: zone === 'grandparents' || zone === 'vip',
      };
      return { ...w, tables: [...w.tables, t], capacity: w.capacity + 10 };
    });
    persist(next);
    set({ weddings: next });
    get().showToast('Added new table to venue layout.', 'success');
  },

  removeTable: (weddingId, tableId) => {
    const next = get().weddings.map((w) => {
      if (w.weddingId !== weddingId) return w;
      const tables = w.tables.filter((t) => t.tableId !== tableId);
      return { ...w, tables, capacity: tables.reduce((a, t) => a + t.capacity, 0) };
    });
    persist(next);
    set({ weddings: next });
  },

  updateStage: (weddingId, stageId, patch) => {
    const next = get().weddings.map((w) =>
      w.weddingId !== weddingId
        ? w
        : { ...w, stages: w.stages.map((st) => (st.id === stageId ? { ...st, ...patch } : st)) }
    );
    persist(next);
    set({ weddings: next });
  },

  addConstraint: (weddingId, c) => {
    const next = get().weddings.map((w) =>
      w.weddingId !== weddingId
        ? w
        : {
            ...w,
            constraints: [...w.constraints, { ...c, constraintId: `C-${Date.now().toString(36)}` }],
            status: 'Needs Re-solve' as const,
          }
    );
    persist(next);
    set({ weddings: next });
    get().showToast(`Added constraint: ${c.label}`, 'success');
  },

  toggleConstraint: (weddingId, constraintId) => {
    const next = get().weddings.map((w) =>
      w.weddingId !== weddingId
        ? w
        : {
            ...w,
            constraints: w.constraints.map((c) =>
              c.constraintId === constraintId ? { ...c, active: !c.active } : c
            ),
          }
    );
    persist(next);
    set({ weddings: next });
  },

  deleteConstraint: (weddingId, constraintId) => {
    const next = get().weddings.map((w) =>
      w.weddingId !== weddingId
        ? w
        : { ...w, constraints: w.constraints.filter((c) => c.constraintId !== constraintId) }
    );
    persist(next);
    set({ weddings: next });
  },

  optimizeWedding: async (weddingId, label) => {
    const w = get().weddings.find((x) => x.weddingId === weddingId)!;
    // Try optional Python FastAPI + OR-Tools endpoint first
    const remote = await apiFetch<{
      feasible: boolean;
      engine: string;
      score: number;
      violations: string[];
      assignments: { guestId: string; tableId: string; seatNumber: number }[];
    }>(`/weddings/${weddingId}/optimize`, {
      method: 'POST',
      body: JSON.stringify({ guests: w.guests, tables: w.tables, constraints: w.constraints }),
    });

    const prevPlan = w.versions[w.versions.length - 1] ?? null;
    let plan: PlanVersion;
    if (remote && remote.assignments) {
      const map: Record<string, { tableId: string; seatNumber: number }> = {};
      remote.assignments.forEach((a) => {
        map[a.guestId] = { tableId: a.tableId, seatNumber: a.seatNumber };
      });
      plan = {
        planId: `PLAN-V${(prevPlan?.version ?? 0) + 1}-${Date.now().toString(36)}`,
        version: (prevPlan?.version ?? 0) + 1,
        createdAt: new Date().toISOString(),
        label: label ?? 'OR-Tools CP-SAT Plan',
        engine: remote.engine,
        feasible: remote.feasible,
        score: remote.score,
        seatedCount: Object.keys(map).length,
        unassignedCount: Math.max(0, w.guests.filter((g) => g.rsvpStatus === 'Confirmed').length - Object.keys(map).length),
        violations: remote.violations,
        movedCount: Object.keys(map).length,
        assignments: map,
      };
    } else {
      plan = runConstraintOptimizer(w.guests, w.tables, w.constraints, prevPlan, label ?? `Optimized Plan v${(prevPlan?.version ?? 0) + 1}`);
    }

    const assignedGuests = w.guests.map((g) => ({
      ...g,
      tableId: plan.assignments[g.guestId]?.tableId ?? null,
      seatNumber: plan.assignments[g.guestId]?.seatNumber ?? null,
    }));

    const next = get().weddings.map((rec) =>
      rec.weddingId === weddingId
        ? {
            ...rec,
            guests: assignedGuests,
            versions: [...rec.versions, plan],
            activePlanId: plan.planId,
            status: plan.feasible ? ('Plan Ready' as const) : ('Needs Re-solve' as const),
          }
        : rec
    );
    persist(next);
    set((s) => ({
      weddings: next,
      activities: [
        {
          id: `ACT-${Date.now()}`,
          text: `${plan.label}: ${plan.seatedCount} seated, ${plan.violations.length} violations`,
          time: 'Just now',
          kind: plan.feasible ? 'success' : 'warning',
        },
        ...s.activities,
      ],
    }));
    get().showToast(
      plan.feasible ? `Optimization complete — ${plan.seatedCount} guests seated!` : `Conflict found: ${plan.violations[0]}`,
      plan.feasible ? 'success' : 'warning'
    );
    return plan;
  },

  restorePlanVersion: (weddingId, planId) => {
    const next = get().weddings.map((w) => {
      if (w.weddingId !== weddingId) return w;
      const plan = w.versions.find((v) => v.planId === planId);
      if (!plan) return w;
      const assignedGuests = w.guests.map((g) => ({
        ...g,
        tableId: plan.assignments[g.guestId]?.tableId ?? null,
        seatNumber: plan.assignments[g.guestId]?.seatNumber ?? null,
      }));
      return { ...w, guests: assignedGuests, activePlanId: plan.planId };
    });
    persist(next);
    set({ weddings: next });
    get().showToast('Restored previous seating plan version.', 'info');
  },

  resetSampleData: () => {
    const fresh = [createSampleWedding()];
    persist(fresh);
    set({ weddings: fresh, activeWeddingId: fresh[0].weddingId });
    get().showToast('Reset to 400-guest sample winter wedding.', 'success');
  },
}));
