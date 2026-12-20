import type { Seat, TableSpec, Venue } from '../types';

function buildGridTables(opts: {
  count: number;
  rows: number[];
  colsX: number[];
  startZ: number;
  rowSpacing: number;
  capacityPerTable: number;
  tallCentrepieceIds?: number[];
  stepFreeBlockedIds?: number[];
  vipTableNumbers?: number[];
  longFrontRow?: boolean;
}): TableSpec[] {
  const tables: TableSpec[] = [];
  let tableNumber = 1;
  let rIdx = 0;

  for (const rowCount of opts.rows) {
    const z = opts.startZ + rIdx * opts.rowSpacing;
    const isLong = opts.longFrontRow && rIdx === 0;
    const xPositions =
      rowCount === opts.colsX.length
        ? opts.colsX
        : Array.from({ length: rowCount }, (_, i) => {
            const span = opts.colsX[opts.colsX.length - 1] - opts.colsX[0];
            return rowCount === 1 ? 0 : opts.colsX[0] + (span * i) / (rowCount - 1);
          });

    for (const x of xPositions) {
      if (tableNumber > opts.count) break;
      const cap = isLong ? opts.capacityPerTable + 2 : opts.capacityPerTable;
      tables.push({
        id: `T${tableNumber}`,
        number: tableNumber,
        label: `Table ${tableNumber}`,
        shape: isLong ? 'long' : 'round',
        x: Number(x.toFixed(2)),
        z: Number(z.toFixed(2)),
        radius: isLong ? 0.65 : 1.05,
        length: isLong ? 3.4 : undefined,
        capacity: cap,
        tallCentrepiece: opts.tallCentrepieceIds?.includes(tableNumber) ?? false,
        stepFree: !(opts.stepFreeBlockedIds?.includes(tableNumber) ?? false),
        vipZone: opts.vipTableNumbers?.includes(tableNumber) ?? rIdx === 0,
      });
      tableNumber++;
    }
    rIdx++;
  }
  return tables;
}

export function generateSeatsForVenue(tables: TableSpec[]): Seat[] {
  const seats: Seat[] = [];
  for (const table of tables) {
    const count = table.capacity;
    if (table.shape === 'round') {
      const chairDist = table.radius + 0.56;
      for (let i = 0; i < count; i++) {
        // Seat 1 near stage-facing arc, clockwise
        const angle = (i / count) * Math.PI * 2 - Math.PI * 0.5;
        const x = table.x + Math.cos(angle) * chairDist;
        const z = table.z + Math.sin(angle) * chairDist;
        const facingAngle = Math.atan2(table.x - x, table.z - z);
        seats.push({
          id: `${table.id}-S${i + 1}`,
          tableId: table.id,
          tableNumber: table.number,
          index: i + 1,
          x: Number(x.toFixed(3)),
          z: Number(z.toFixed(3)),
          facingAngle,
          status: 'AVAILABLE',
          holdUntil: null,
          heldBy: null,
          guestId: null,
        });
      }
    } else {
      // Long banquet table oriented horizontally (along X), seats on both sides facing stage or table
      const len = table.length ?? 3.4;
      const perSide = Math.ceil(count / 2);
      for (let i = 0; i < count; i++) {
        const side = i < perSide ? 1 : -1; // 1 = back side (+Z facing stage directly), -1 = front side
        const col = i < perSide ? i : i - perSide;
        const sideCount = i < perSide ? perSide : count - perSide;
        const offset =
          sideCount === 1 ? 0 : -len / 2 + 0.42 + ((len - 0.84) * col) / (sideCount - 1);
        const x = table.x + offset;
        const z = table.z + side * (table.radius + 0.52);
        const facingAngle = Math.atan2(table.x - x, table.z - z);
        seats.push({
          id: `${table.id}-S${i + 1}`,
          tableId: table.id,
          tableNumber: table.number,
          index: i + 1,
          x: Number(x.toFixed(3)),
          z: Number(z.toFixed(3)),
          facingAngle,
          status: 'AVAILABLE',
          holdUntil: null,
          heldBy: null,
          guestId: null,
        });
      }
    }
  }
  return seats;
}

// 1. Courtyard with a Mandap (400 capacity -> 40 tables x 10 seats)
// Table 9 is deliberately positioned with a great crisp sightline (hero demo table!),
// while a couple back-side tables are partially occluded by carved pillars / speaker stack so blocked seats score low!
const courtyardTables = buildGridTables({
  count: 42,
  rows: [6, 6, 6, 6, 6, 6, 6],
  colsX: [-12.5, -7.8, -3.2, 3.2, 7.8, 12.5],
  startZ: -6.8,
  rowSpacing: 4.1,
  capacityPerTable: 10,
  tallCentrepieceIds: [14, 17, 26, 29, 34],
  stepFreeBlockedIds: [31, 36, 37, 42],
  vipTableNumbers: [2, 3, 4, 5, 8, 9, 10, 11],
});

// 2. Garden Marquee with a Floral Arch (380 capacity -> 38 tables x 10 seats, comfortable buffer for atomic households)
const marqueeTables = buildGridTables({
  count: 38,
  rows: [6, 6, 6, 6, 6, 4, 4],
  colsX: [-11.8, -7.4, -3.1, 3.1, 7.4, 11.8],
  startZ: -6.2,
  rowSpacing: 4.0,
  capacityPerTable: 10,
  tallCentrepieceIds: [13, 18, 25, 30],
  stepFreeBlockedIds: [31, 36],
  vipTableNumbers: [2, 3, 4, 5, 9, 10],
});

// 3. Grand Ballroom with Chandeliers (440 capacity -> 44 tables)
const ballroomTables = buildGridTables({
  count: 44,
  rows: [6, 6, 6, 6, 6, 6, 4, 4],
  colsX: [-13.5, -8.5, -3.4, 3.4, 8.5, 13.5],
  startZ: -7.5,
  rowSpacing: 3.9,
  capacityPerTable: 10,
  tallCentrepieceIds: [15, 16, 27, 28, 35],
  stepFreeBlockedIds: [41, 44],
  vipTableNumbers: [1, 2, 3, 4, 5, 6, 9, 10],
  longFrontRow: true,
});

export const VENUES: Venue[] = [
  {
    id: 'courtyard-mandap',
    name: 'Udaipur Heritage Courtyard',
    shortName: 'Courtyard Mandap',
    location: 'Open-air sandstone haveli',
    description:
      'A starlit stone courtyard anchored by a carved four-pillar mandap, brass string lights, and glowing patio heaters for a crisp December shaadi.',
    hallDims: { width: 34, length: 38, height: 9 },
    stageType: 'mandap',
    capacity: 420,
    heating: '8 Patio Mushroom Heaters · Open-air',
    ambientTempC: 11,
    indoor: false,
    defaultThemeId: 'marigold-maroon',
    stage: { x: 0, z: -13.6, width: 9.5, depth: 5.4, height: 0.72, throneOffset: 1.35 },
    aisleWidth: 3.2,
    doorsWindows: [
      { id: 'D1', kind: 'door', x: 0, z: 18.6, width: 4.5, draughtStrength: 0.75, label: 'Main Haveli Gate' },
      { id: 'D2', kind: 'door', x: -16.8, z: 2.5, width: 2.8, draughtStrength: 0.85, label: 'West Jharokha Arch' },
      { id: 'W1', kind: 'window', x: 16.8, z: -4.0, width: 3.6, draughtStrength: 0.55, label: 'East Courtyard Colonnade' },
      { id: 'W2', kind: 'window', x: 16.8, z: 10.5, width: 3.4, draughtStrength: 0.65, label: 'East Garden Opening' },
    ],
    heaters: [
      { id: 'H1', kind: 'patio', x: -5.5, z: -8.6, radius: 7.5, power: 0.95, label: 'Heater NW' },
      { id: 'H2', kind: 'patio', x: 5.5, z: -8.6, radius: 7.5, power: 0.95, label: 'Heater NE' },
      { id: 'H3', kind: 'patio', x: -10.5, z: -0.5, radius: 7.2, power: 0.9, label: 'Heater W-Mid' },
      { id: 'H4', kind: 'patio', x: 10.5, z: -0.5, radius: 7.2, power: 0.9, label: 'Heater E-Mid' },
      { id: 'H5', kind: 'patio', x: -5.5, z: 7.2, radius: 7.0, power: 0.88, label: 'Heater SW' },
      { id: 'H6', kind: 'patio', x: 5.5, z: 7.2, radius: 7.0, power: 0.88, label: 'Heater SE' },
    ],
    pillars: [
      { id: 'P1', x: -10.2, z: 4.5, radius: 0.42, height: 6.2, label: 'Sandstone Pillar W1' },
      { id: 'P2', x: 10.2, z: 4.5, radius: 0.42, height: 6.2, label: 'Sandstone Pillar E1' },
      { id: 'P3', x: -5.6, z: 10.8, radius: 0.42, height: 6.2, label: 'Sandstone Pillar W2' },
      { id: 'P4', x: 5.6, z: 10.8, radius: 0.42, height: 6.2, label: 'Sandstone Pillar E2' },
    ],
    speakers: [
      { id: 'SP1', x: -6.2, z: -10.2, radius: 0.52, height: 2.35, label: 'Speaker Stack L' },
      { id: 'SP2', x: 6.2, z: -10.2, radius: 0.52, height: 2.35, label: 'Speaker Stack R' },
    ],
    tables: courtyardTables,
    features: ['Carved Mandap', 'Brass String Lights', 'Sandstone Aisle', 'Open-Air Courtyard'],
  },
  {
    id: 'garden-marquee',
    name: 'Kew Botanical Marquee',
    shortName: 'Garden Marquee',
    location: 'Lawn tent with floral arch',
    description:
      'Airy pleated canopy surrounded by botanical hedges, framed by a lush crescent floral arch and warm tower heaters along the lawn perimeter.',
    hallDims: { width: 32, length: 40, height: 7.5 },
    stageType: 'arch',
    capacity: 380,
    heating: '6 Tower Heaters · Sheltered Tent',
    ambientTempC: 15,
    indoor: false,
    defaultThemeId: 'sage-blush-ivory',
    stage: { x: 0, z: -12.6, width: 8.8, depth: 4.8, height: 0.6, throneOffset: 1.25 },
    aisleWidth: 3.0,
    doorsWindows: [
      { id: 'D1', kind: 'door', x: 0, z: 19.4, width: 4.2, draughtStrength: 0.6, label: 'Garden Entrance Flap' },
      { id: 'W1', kind: 'window', x: -15.8, z: -2.0, width: 4.4, draughtStrength: 0.5, label: 'West Lawn Opening' },
      { id: 'W2', kind: 'window', x: 15.8, z: 5.0, width: 4.4, draughtStrength: 0.5, label: 'East Rose Hedge Flap' },
    ],
    heaters: [
      { id: 'H1', kind: 'tower', x: -9.8, z: -8.0, radius: 7.2, power: 0.9, label: 'Tower NW' },
      { id: 'H2', kind: 'tower', x: 9.8, z: -8.0, radius: 7.2, power: 0.9, label: 'Tower NE' },
      { id: 'H3', kind: 'tower', x: -11.8, z: 2.5, radius: 7.2, power: 0.85, label: 'Tower W' },
      { id: 'H4', kind: 'tower', x: 11.8, z: 2.5, radius: 7.2, power: 0.85, label: 'Tower E' },
      { id: 'H5', kind: 'tower', x: -5.2, z: 10.5, radius: 6.8, power: 0.85, label: 'Tower SW' },
      { id: 'H6', kind: 'tower', x: 5.2, z: 10.5, radius: 6.8, power: 0.85, label: 'Tower SE' },
    ],
    pillars: [
      { id: 'P1', x: -9.4, z: 0.2, radius: 0.34, height: 6.0, label: 'Tent Mast W' },
      { id: 'P2', x: 9.4, z: 0.2, radius: 0.34, height: 6.0, label: 'Tent Mast E' },
    ],
    speakers: [
      { id: 'SP1', x: -5.6, z: -9.6, radius: 0.48, height: 2.2, label: 'Line Array L' },
      { id: 'SP2', x: 5.6, z: -9.6, radius: 0.48, height: 2.2, label: 'Line Array R' },
    ],
    tables: marqueeTables,
    features: ['Floral Arch Stage', 'Pleated Canopy', 'Tower Heaters', 'Garden Aisle'],
  },
  {
    id: 'grand-ballroom',
    name: 'Taj Mahal Grand Ballroom',
    shortName: 'Grand Ballroom',
    location: 'Indoor chandelier hall',
    description:
      'Opulent high-ceiling ballroom with cascading crystal chandeliers, draped velvet stage backdrop, and precision radiant climate zones.',
    hallDims: { width: 38, length: 42, height: 11 },
    stageType: 'drape',
    capacity: 452,
    heating: 'Central HVAC + 4 Radiant Zones · Indoor',
    ambientTempC: 20,
    indoor: true,
    defaultThemeId: 'midnight-champagne',
    stage: { x: 0, z: -15.4, width: 11.4, depth: 5.8, height: 0.82, throneOffset: 1.45 },
    aisleWidth: 3.4,
    doorsWindows: [
      { id: 'D1', kind: 'door', x: 0, z: 20.6, width: 4.8, draughtStrength: 0.3, label: 'Grand Foyer Doors' },
      { id: 'D2', kind: 'door', x: -18.8, z: 6.0, width: 2.6, draughtStrength: 0.35, label: 'Service Entry W' },
      { id: 'D3', kind: 'door', x: 18.8, z: 6.0, width: 2.6, draughtStrength: 0.35, label: 'Catering Entry E' },
    ],
    heaters: [
      { id: 'H1', kind: 'radiant', x: -7.5, z: -9.5, radius: 9.0, power: 0.82, label: 'Radiant Zone NW' },
      { id: 'H2', kind: 'radiant', x: 7.5, z: -9.5, radius: 9.0, power: 0.82, label: 'Radiant Zone NE' },
      { id: 'H3', kind: 'radiant', x: -7.5, z: 4.5, radius: 9.0, power: 0.78, label: 'Radiant Zone SW' },
      { id: 'H4', kind: 'radiant', x: 7.5, z: 4.5, radius: 9.0, power: 0.78, label: 'Radiant Zone SE' },
    ],
    pillars: [
      { id: 'P1', x: -11.0, z: -0.5, radius: 0.48, height: 9.5, label: 'Marble Column W1' },
      { id: 'P2', x: 11.0, z: -0.5, radius: 0.48, height: 9.5, label: 'Marble Column E1' },
      { id: 'P3', x: -11.0, z: 11.2, radius: 0.48, height: 9.5, label: 'Marble Column W2' },
      { id: 'P4', x: 11.0, z: 11.2, radius: 0.48, height: 9.5, label: 'Marble Column E2' },
    ],
    speakers: [
      { id: 'SP1', x: -7.2, z: -11.6, radius: 0.52, height: 2.5, label: 'Ballroom Stack L' },
      { id: 'SP2', x: 7.2, z: -11.6, radius: 0.52, height: 2.5, label: 'Ballroom Stack R' },
    ],
    tables: ballroomTables,
    features: ['Crystal Chandeliers', 'Velvet Drape Backdrop', 'Long Front Tables', 'HVAC Climate Control'],
  },
];

export const VENUE_BY_ID: Record<Venue['id'], Venue> = Object.fromEntries(
  VENUES.map((v) => [v.id, v])
) as Record<Venue['id'], Venue>;

export function cloneVenue(venue: Venue): Venue {
  return {
    ...venue,
    hallDims: { ...venue.hallDims },
    stage: { ...venue.stage },
    doorsWindows: venue.doorsWindows.map((d) => ({ ...d })),
    heaters: venue.heaters.map((h) => ({ ...h })),
    pillars: venue.pillars.map((p) => ({ ...p })),
    speakers: venue.speakers.map((s) => ({ ...s })),
    tables: venue.tables.map((t) => ({ ...t })),
    features: [...venue.features],
  };
}
