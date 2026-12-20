export type StageType = 'mandap' | 'arch' | 'drape';
export type SeatStatus = 'AVAILABLE' | 'HELD' | 'BOOKED';
export type FamilySide = 'bride' | 'groom' | 'mutual';
export type ScreenId =
  | 'venues'
  | 'colour'
  | 'plan'
  | 'solve'
  | 'seats'
  | 'ripple'
  | 'export';

export type HeaterKind = 'patio' | 'tower' | 'radiant';
export type TableShape = 'round' | 'long';

export interface Vec2 {
  x: number;
  z: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface ThemeTokens {
  wall: string;
  surface: string;
  surface2: string;
  primary: string;
  accent: string;
  florals: [string, string, string, string];
  cloth: string;
  carpet: string;
  text: string;
  muted: string;
  border: string;
}

export interface Theme {
  id: 'marigold-maroon' | 'sage-blush-ivory' | 'midnight-champagne';
  name: string;
  tagline: string;
  mood: string;
  tokens: ThemeTokens;
}

export interface HallDims {
  width: number;  // X meters (-width/2 .. +width/2)
  length: number; // Z meters (-length/2 .. +length/2), stage at -Z
  height: number; // Y meters
}

export interface StageSpec {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  throneOffset: number;
}

export interface DoorWindow {
  id: string;
  kind: 'door' | 'window';
  x: number;
  z: number;
  width: number;
  draughtStrength: number; // 0..1
  label: string;
}

export interface Heater {
  id: string;
  kind: HeaterKind;
  x: number;
  z: number;
  radius: number; // effective meters
  power: number;  // 0..1
  label: string;
}

export interface Pillar {
  id: string;
  x: number;
  z: number;
  radius: number;
  height: number;
  label: string;
}

export interface SpeakerStack {
  id: string;
  x: number;
  z: number;
  radius: number;
  height: number;
  label: string;
}

export interface TableSpec {
  id: string;
  number: number;
  label: string;
  shape: TableShape;
  x: number;
  z: number;
  radius: number;        // round radius or half-depth for long
  length?: number;       // long table length
  capacity: number;
  tallCentrepiece: boolean;
  stepFree: boolean;
  rotation?: number;     // radians
  vipZone?: boolean;
}

export interface Venue {
  id: 'courtyard-mandap' | 'garden-marquee' | 'grand-ballroom';
  name: string;
  shortName: string;
  location: string;
  description: string;
  hallDims: HallDims;
  stageType: StageType;
  capacity: number;
  heating: string;
  ambientTempC: number;
  indoor: boolean;
  defaultThemeId: Theme['id'];
  stage: StageSpec;
  aisleWidth: number;
  doorsWindows: DoorWindow[];
  heaters: Heater[];
  pillars: Pillar[];
  speakers: SpeakerStack[];
  tables: TableSpec[];
  features: string[];
}

export interface Seat {
  id: string;
  tableId: string;
  tableNumber: number;
  index: number; // 1-based display index around table
  x: number;
  z: number;
  facingAngle: number; // angle from chair toward table center (used for chair rotation)
  status: SeatStatus;
  holdUntil: number | null; // epoch ms
  heldBy?: string | null;   // browser session id
  guestId?: string | null;
  bookedBy?: string | null;
  bookedAt?: number | null;
}

export interface BlockerInfo {
  id: string;
  kind: 'pillar' | 'speaker' | 'centrepiece';
  label: string;
  distanceM: number;
  penalty: number;
}

export interface SeatView {
  seatId: string;
  tableId: string;
  tableNumber: number;
  seatIndex: number;
  eyePos: Vec3;
  lookAt: Vec3;
  distanceM: number;
  angleDeg: number; // off-axis viewing angle from stage centerline (0 = dead center)
  sightline: number; // 0..1
  sightlineThrones: number; // 0..1
  warmth: number;    // 0..1
  tempC: number;     // estimated °C
  draught: number;   // 0..1
  stepFreeRoute: boolean;
  blockedBy: BlockerInfo[];
  summary: string;
}

export interface TableComfort {
  tableId: string;
  warmth: number;
  draught: number;
  tempC: number;
  avgSightline: number;
  avgDistanceM: number;
  stepFree: boolean;
}

export interface Guest {
  id: string;
  name: string;
  householdId: string;
  family: FamilySide;
  role: 'couple_family' | 'parent' | 'elder' | 'guest' | 'friend' | 'child';
  isElder: boolean;
  isVip: boolean;
  needsWheelchair: boolean;
  prefersWarm: boolean;
  dietary?: 'Veg' | 'Jain' | 'Vegan' | 'Non-Veg';
  keepApartWith?: string[]; // guest IDs or household IDs
  isLateRsvp?: boolean;
  relation?: string;
}

export interface Household {
  id: string;
  name: string;
  family: FamilySide;
  memberIds: string[];
  priority: number; // 1..5
  hasElder: boolean;
  hasWheelchair: boolean;
  hasVip: boolean;
  keepApartHouseholdIds: string[];
}

export interface KeepApartPair {
  id: string;
  householdA: string;
  householdB: string;
  reason: string;
}

export interface AssignmentReason {
  guestId: string;
  tableId: string;
  seatId: string;
  tags: string[];
  explanation: string;
  scoreBreakdown: {
    sightline: number;
    warmth: number;
    draughtPenalty: number;
    accessibility: number;
    fairness: number;
    keepApartClear: boolean;
  };
}

export interface MoveDiff {
  guestId: string;
  guestName: string;
  householdName: string;
  fromTableId: string | null;
  fromTableNumber: number | null;
  fromSeatId: string | null;
  fromPos: Vec2 | null;
  toTableId: string;
  toTableNumber: number;
  toSeatId: string;
  toPos: Vec2;
  reason: string;
}

export interface PipelineStage {
  id: string;
  label: string;
  detail: string;
  status: 'pending' | 'running' | 'done' | 'skipped';
  durationMs?: number;
}

export interface SolveWeights {
  viewWeight: number;
  warmthWeight: number;
  fairnessWeight: number;
  draughtWeight: number;
  movePenalty: number;
}

export interface SolveResult {
  mode: 'full' | 'late-rsvp';
  branchWon: 'strict' | 'relaxed' | 'minimal-move';
  assignments: Record<string, string>; // guestId -> seatId
  seatToGuest: Record<string, string>; // seatId -> guestId
  reasons: Record<string, AssignmentReason>;
  hardViolations: string[];
  objectiveScore: number;
  objectiveHistory: number[];
  solveTimeMs: number;
  fairnessDelta: number; // difference in avg score between bride & groom sides
  avgElderSightline: number;
  avgElderWarmth: number;
  movedGuests: MoveDiff[];
  stayedCount: number;
  timestamp: number;
}

export interface BookingEvent {
  id: string;
  seatId: string;
  action: 'HOLD' | 'CONFIRM' | 'RELEASE' | 'EXPIRE' | 'CONFLICT';
  actor: string;
  timestamp: number;
  note: string;
}
