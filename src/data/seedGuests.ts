import type { FamilySide, Guest, Household, KeepApartPair } from '../types';

// Deterministic PRNG so the 400-guest seed is stable across refreshes and matches demo script
function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BRIDE_SURNAMES = [
  'Mehta', 'Kapoor', 'Malhotra', 'Bhatia', 'Nair', 'Rao', 'Desai', 'Joshi',
  'Khanna', 'Bansal', 'Chopra', 'Iyer', 'Menon', 'Sethi', 'Kulkarni', 'Verma',
  'Arora', 'Sood', 'Tandon', 'Bajaj', 'Gill', 'Kaur', 'Chawla', 'Talwar',
];

const GROOM_SURNAMES = [
  'Sharma', 'Agarwal', 'Patel', 'Singhania', 'Gupta', 'Reddy', 'Chatterjee', 'Bose',
  'Mittal', 'Goel', 'Saxena', 'Srivastava', 'Dubey', 'Tiwari', 'Kohli', 'Dhawan',
  'Oberoi', 'Rathore', 'Chauhan', 'Jain', 'Banerjee', 'Khatri', 'Luthra', 'Bedi',
];

const FIRST_NAMES_F = [
  'Ananya', 'Priya', 'Meera', 'Kavita', 'Neha', 'Sunita', 'Ritu', 'Pooja',
  'Divya', 'Sneha', 'Shreya', 'Aditi', 'Nandini', 'Kiran', 'Asha', 'Rekha',
  'Seema', 'Roshni', 'Tara', 'Sonia', 'Usha', 'Geeta', 'Lata', 'Maya',
  'Ishita', 'Rhea', 'Aarti', 'Vidya', 'Savitri', 'Kamla', 'Anjali', 'Bhavna',
];

const FIRST_NAMES_M = [
  'Aarav', 'Rohan', 'Vikram', 'Rajesh', 'Suresh', 'Arjun', 'Siddharth', 'Karan',
  'Dev', 'Nikhil', 'Amit', 'Sanjay', 'Manoj', 'Deepak', 'Ashok', 'Ramesh',
  'Harish', 'Anil', 'Vivek', 'Gaurav', 'Rahul', 'Kabir', 'Pranav', 'Rishi',
  'Mohan', 'Dinesh', 'Prakash', 'Vijay', 'Sunil', 'Ajay', 'Tarun', 'Varun',
];

const ELDER_TITLES_M = ['Dada Ji', 'Nana Ji', 'Tau Ji', 'Chacha Ji', 'Uncle', 'Bade Papa'];
const ELDER_TITLES_F = ['Dadi Ji', 'Nani Ji', 'Bua Ji', 'Mausi Ji', 'Aunty', 'Badi Maa'];

export interface SeedDataset {
  guests: Guest[];
  households: Household[];
  keepApartPairs: KeepApartPair[];
}

export function generateSeedDataset(totalGuests = 400): SeedDataset {
  const rng = mulberry32(20261218);
  const guests: Guest[] = [];
  const households: Household[] = [];

  // Pre-seed named hero households for memorable demos!
  const heroHouseholds: {
    id: string;
    name: string;
    family: FamilySide;
    priority: number;
    members: Partial<Guest>[];
    keepApart?: string[];
  }[] = [
    {
      id: 'HH-BRIDE-PARENTS',
      name: 'Mehta (Bride Parents)',
      family: 'bride',
      priority: 5,
      members: [
        { name: 'Rajesh Mehta', role: 'parent', isVip: true, prefersWarm: true, relation: 'Father of Bride', dietary: 'Veg' },
        { name: 'Sunita Mehta', role: 'parent', isVip: true, prefersWarm: true, relation: 'Mother of Bride', dietary: 'Veg' },
        { name: 'Savitri Mehta (Dadi Ji)', role: 'elder', isElder: true, isVip: true, needsWheelchair: true, prefersWarm: true, relation: 'Grandmother', dietary: 'Jain' },
        { name: 'Mohan Mehta (Dada Ji)', role: 'elder', isElder: true, isVip: true, prefersWarm: true, relation: 'Grandfather', dietary: 'Jain' },
      ],
    },
    {
      id: 'HH-GROOM-PARENTS',
      name: 'Sharma (Groom Parents)',
      family: 'groom',
      priority: 5,
      members: [
        { name: 'Ashok Sharma', role: 'parent', isVip: true, prefersWarm: true, relation: 'Father of Groom', dietary: 'Veg' },
        { name: 'Rekha Sharma', role: 'parent', isVip: true, prefersWarm: true, relation: 'Mother of Groom', dietary: 'Veg' },
        { name: 'Kamla Sharma (Dadi Ji)', role: 'elder', isElder: true, isVip: true, prefersWarm: true, relation: 'Grandmother', dietary: 'Jain' },
        { name: 'Prakash Sharma (Dada Ji)', role: 'elder', isElder: true, isVip: true, needsWheelchair: true, prefersWarm: true, relation: 'Grandfather', dietary: 'Veg' },
      ],
    },
    {
      id: 'HH-BRIDE-MAMA',
      name: 'Kapoor (Mama Ji)',
      family: 'bride',
      priority: 4,
      members: [
        { name: 'Vikram Kapoor', role: 'couple_family', isVip: true, prefersWarm: false, relation: 'Maternal Uncle', dietary: 'Non-Veg' },
        { name: 'Kavita Kapoor', role: 'couple_family', isVip: true, prefersWarm: true, relation: 'Maternal Aunt', dietary: 'Veg' },
        { name: 'Aarav Kapoor', role: 'couple_family', relation: 'Cousin', dietary: 'Non-Veg' },
        { name: 'Ishita Kapoor', role: 'couple_family', relation: 'Cousin', dietary: 'Veg' },
      ],
    },
    {
      id: 'HH-GROOM-CHACHA',
      name: 'Sharma (Chacha Ji)',
      family: 'groom',
      priority: 4,
      keepApart: ['HH-UNCLE-VERMA'],
      members: [
        { name: 'Ramesh Sharma (Chacha Ji)', role: 'elder', isElder: true, isVip: true, prefersWarm: true, relation: 'Paternal Uncle', dietary: 'Veg' },
        { name: 'Geeta Sharma', role: 'elder', isElder: true, prefersWarm: true, relation: 'Paternal Aunt', dietary: 'Veg' },
        { name: 'Nikhil Sharma', role: 'couple_family', relation: 'Cousin', dietary: 'Non-Veg' },
        { name: 'Shreya Sharma', role: 'couple_family', relation: 'Cousin', dietary: 'Veg' },
      ],
    },
    {
      id: 'HH-UNCLE-VERMA',
      name: 'Verma (Tau Ji — Delhi)',
      family: 'bride',
      priority: 4,
      keepApart: ['HH-GROOM-CHACHA'],
      members: [
        { name: 'Dinesh Verma (Tau Ji)', role: 'elder', isElder: true, prefersWarm: true, relation: 'Elder Uncle', dietary: 'Veg' },
        { name: 'Usha Verma', role: 'elder', isElder: true, prefersWarm: true, relation: 'Aunt', dietary: 'Veg' },
        { name: 'Tarun Verma', role: 'guest', relation: 'Cousin', dietary: 'Non-Veg' },
        { name: 'Rhea Verma', role: 'guest', relation: 'Cousin', dietary: 'Veg' },
      ],
    },
    {
      id: 'HH-UNCLE-MALHOTRA',
      name: 'Malhotra (Bua Ji)',
      family: 'bride',
      priority: 3,
      keepApart: ['HH-UNCLE-GOEL'],
      members: [
        { name: 'Harish Malhotra', role: 'elder', isElder: true, prefersWarm: true, relation: 'Uncle', dietary: 'Veg' },
        { name: 'Seema Malhotra (Bua Ji)', role: 'elder', isElder: true, prefersWarm: true, relation: 'Aunt', dietary: 'Veg' },
        { name: 'Kabir Malhotra', role: 'guest', relation: 'Cousin', dietary: 'Non-Veg' },
      ],
    },
    {
      id: 'HH-UNCLE-GOEL',
      name: 'Goel (Fufa Ji — Jaipur)',
      family: 'groom',
      priority: 3,
      keepApart: ['HH-UNCLE-MALHOTRA'],
      members: [
        { name: 'Suresh Goel', role: 'elder', isElder: true, prefersWarm: true, relation: 'Uncle', dietary: 'Jain' },
        { name: 'Asha Goel', role: 'elder', isElder: true, prefersWarm: true, relation: 'Aunt', dietary: 'Jain' },
        { name: 'Varun Goel', role: 'guest', relation: 'Cousin', dietary: 'Veg' },
        { name: 'Anjali Goel', role: 'guest', relation: 'Cousin', dietary: 'Veg' },
      ],
    },
    {
      id: 'HH-NANI-NAIR',
      name: 'Nair (Nani Ji Family)',
      family: 'bride',
      priority: 4,
      members: [
        { name: 'Meera Nair (Nani Ji)', role: 'elder', isElder: true, isVip: true, needsWheelchair: true, prefersWarm: true, relation: 'Grandmother', dietary: 'Veg' },
        { name: 'Rishi Nair', role: 'couple_family', relation: 'Uncle', dietary: 'Veg' },
        { name: 'Divya Nair', role: 'couple_family', relation: 'Aunt', dietary: 'Veg' },
      ],
    },
    {
      id: 'HH-UNCLE-PATEL',
      name: 'Patel (Ahmedabad)',
      family: 'groom',
      priority: 3,
      keepApart: ['HH-UNCLE-KHANNA'],
      members: [
        { name: 'Anil Patel', role: 'elder', isElder: true, prefersWarm: true, relation: 'Uncle', dietary: 'Jain' },
        { name: 'Bhavna Patel', role: 'elder', isElder: true, prefersWarm: true, relation: 'Aunt', dietary: 'Jain' },
        { name: 'Dev Patel', role: 'guest', relation: 'Cousin', dietary: 'Veg' },
        { name: 'Aditi Patel', role: 'guest', relation: 'Cousin', dietary: 'Vegan' },
      ],
    },
    {
      id: 'HH-UNCLE-KHANNA',
      name: 'Khanna (Chandigarh)',
      family: 'bride',
      priority: 3,
      keepApart: ['HH-UNCLE-PATEL'],
      members: [
        { name: 'Vijay Khanna', role: 'elder', isElder: true, prefersWarm: true, relation: 'Uncle', dietary: 'Non-Veg' },
        { name: 'Lata Khanna', role: 'elder', isElder: true, prefersWarm: true, relation: 'Aunt', dietary: 'Veg' },
        { name: 'Karan Khanna', role: 'guest', relation: 'Cousin', dietary: 'Non-Veg' },
        { name: 'Pooja Khanna', role: 'guest', relation: 'Cousin', dietary: 'Veg' },
      ],
    },
  ];

  let gCounter = 1;

  for (const h of heroHouseholds) {
    const memberIds: string[] = [];
    for (const m of h.members) {
      const id = `G-${String(gCounter++).padStart(3, '0')}`;
      memberIds.push(id);
      guests.push({
        id,
        name: m.name || 'Guest',
        householdId: h.id,
        family: h.family,
        role: m.role ?? 'guest',
        isElder: m.isElder ?? false,
        isVip: m.isVip ?? false,
        needsWheelchair: m.needsWheelchair ?? false,
        prefersWarm: m.prefersWarm ?? false,
        dietary: m.dietary ?? 'Veg',
        relation: m.relation,
      });
    }
    households.push({
      id: h.id,
      name: h.name,
      family: h.family,
      memberIds,
      priority: h.priority,
      hasElder: h.members.some((m) => m.isElder),
      hasWheelchair: h.members.some((m) => m.needsWheelchair),
      hasVip: h.members.some((m) => m.isVip),
      keepApartHouseholdIds: h.keepApart ?? [],
    });
  }

  // Generate remaining households until exactly totalGuests (default 400)
  let hCounter = 1;
  while (guests.length < totalGuests) {
    const remaining = totalGuests - guests.length;
    const rawSize = rng() < 0.25 ? 2 : rng() < 0.6 ? 4 : rng() < 0.85 ? 5 : rng() < 0.96 ? 3 : 6;
    const size = Math.min(remaining, rawSize);
    const family: FamilySide =
      hCounter % 5 === 0 ? 'mutual' : hCounter % 2 === 0 ? 'groom' : 'bride';
    const surnames = family === 'groom' ? GROOM_SURNAMES : BRIDE_SURNAMES;
    const surname = surnames[Math.floor(rng() * surnames.length)];
    const hhId = `HH-${String(hCounter++).padStart(3, '0')}`;

    const isElderHousehold = rng() < 0.24;
    const isWheelchairHousehold = !isElderHousehold ? rng() < 0.03 : rng() < 0.14;
    const isVipHousehold = rng() < 0.1;
    const memberIds: string[] = [];

    for (let i = 0; i < size; i++) {
      const id = `G-${String(gCounter++).padStart(3, '0')}`;
      const isFemale = i % 2 === 1;
      const baseName = isFemale
        ? FIRST_NAMES_F[Math.floor(rng() * FIRST_NAMES_F.length)]
        : FIRST_NAMES_M[Math.floor(rng() * FIRST_NAMES_M.length)];

      const isElder = isElderHousehold && i < Math.min(2, size);
      const isChild = !isElder && i >= 3 && rng() < 0.25;
      const needsWheelchair = isWheelchairHousehold && i === 0;
      const dietaryRoll = rng();
      const dietary: Guest['dietary'] =
        dietaryRoll < 0.56 ? 'Veg' : dietaryRoll < 0.72 ? 'Jain' : dietaryRoll < 0.8 ? 'Vegan' : 'Non-Veg';

      let displayName = `${baseName} ${surname}`;
      if (isElder && rng() < 0.55) {
        const title = isFemale
          ? ELDER_TITLES_F[Math.floor(rng() * ELDER_TITLES_F.length)]
          : ELDER_TITLES_M[Math.floor(rng() * ELDER_TITLES_M.length)];
        displayName = `${baseName} ${surname} (${title})`;
      }

      memberIds.push(id);
      guests.push({
        id,
        name: displayName,
        householdId: hhId,
        family,
        role: isElder ? 'elder' : isVipHousehold ? 'couple_family' : isChild ? 'child' : family === 'mutual' ? 'friend' : 'guest',
        isElder,
        isVip: isVipHousehold && i < 2,
        needsWheelchair,
        prefersWarm: isElder || needsWheelchair || rng() < 0.2,
        dietary,
      });
    }

    households.push({
      id: hhId,
      name: `${surname} Family${hCounter > 12 ? ` #${hCounter}` : ''}`,
      family,
      memberIds,
      priority: isVipHousehold ? 4 : isElderHousehold ? 3 : family === 'mutual' ? 1 : 2,
      hasElder: isElderHousehold,
      hasWheelchair: isWheelchairHousehold,
      hasVip: isVipHousehold,
      keepApartHouseholdIds: [],
    });
  }

  const keepApartPairs: KeepApartPair[] = [
    {
      id: 'KA-1',
      householdA: 'HH-GROOM-CHACHA',
      householdB: 'HH-UNCLE-VERMA',
      reason: 'Land dispute from 2019 — seat at least 10 m apart',
    },
    {
      id: 'KA-2',
      householdA: 'HH-UNCLE-MALHOTRA',
      householdB: 'HH-UNCLE-GOEL',
      reason: 'Old business rivalry — keep on opposite sides of aisle',
    },
    {
      id: 'KA-3',
      householdA: 'HH-UNCLE-PATEL',
      householdB: 'HH-UNCLE-KHANNA',
      reason: 'Loud political debates — keep well separated',
    },
  ];

  return { guests, households, keepApartPairs };
}

export function createLateRsvpBatch(existingCount: number): {
  household: Household;
  guests: Guest[];
} {
  const hhId = `HH-LATE-${Date.now().toString(36).slice(-4).toUpperCase()}`;
  const g1: Guest = {
    id: `G-LATE-${existingCount + 1}`,
    name: 'Kishore Bansal (Mausa Ji)',
    householdId: hhId,
    family: 'bride',
    role: 'elder',
    isElder: true,
    isVip: true,
    needsWheelchair: false,
    prefersWarm: true,
    dietary: 'Jain',
    isLateRsvp: true,
    relation: 'Late RSVP Elder',
  };
  const g2: Guest = {
    id: `G-LATE-${existingCount + 2}`,
    name: 'Sunanda Bansal (Mausi Ji)',
    householdId: hhId,
    family: 'bride',
    role: 'elder',
    isElder: true,
    isVip: true,
    needsWheelchair: false,
    prefersWarm: true,
    dietary: 'Jain',
    isLateRsvp: true,
    relation: 'Late RSVP Elder',
  };
  const g3: Guest = {
    id: `G-LATE-${existingCount + 3}`,
    name: 'Rohan Bansal',
    householdId: hhId,
    family: 'bride',
    role: 'guest',
    isElder: false,
    isVip: false,
    needsWheelchair: false,
    prefersWarm: false,
    dietary: 'Veg',
    isLateRsvp: true,
    relation: 'Cousin',
  };
  const g4: Guest = {
    id: `G-LATE-${existingCount + 4}`,
    name: 'Priya Bansal',
    householdId: hhId,
    family: 'bride',
    role: 'guest',
    isElder: false,
    isVip: false,
    needsWheelchair: false,
    prefersWarm: false,
    dietary: 'Veg',
    isLateRsvp: true,
    relation: 'Cousin',
  };

  return {
    household: {
      id: hhId,
      name: 'Bansal (Late RSVP — Mumbai)',
      family: 'bride',
      memberIds: [g1.id, g2.id, g3.id, g4.id],
      priority: 4,
      hasElder: true,
      hasWheelchair: false,
      hasVip: true,
      keepApartHouseholdIds: [],
    },
    guests: [g1, g2, g3, g4],
  };
}
