import assert from 'node:assert/strict';
import { createLateRsvpBatch, generateSeedDataset } from '../src/data/seedGuests';
import { contrastRatio, THEMES } from '../src/data/themes';
import { generateSeatsForVenue, VENUES } from '../src/data/venues';
import { computeAllSeatViews } from '../src/lib/sightlines';
import { DEFAULT_WEIGHTS, runFullSolve, runLateRsvpResolve } from '../src/lib/solver';

console.log('--- Shaadi Seating Solver Verification Suite ---');

// 1. Check WCAG 4.5:1 body text contrast across all 3 colour stories
for (const theme of THEMES) {
  const ratio = contrastRatio(theme.tokens.text, theme.tokens.wall);
  console.log(`Palette "${theme.name}" body/wall contrast: ${ratio}:1`);
  assert.ok(ratio >= 4.5, `Contrast failed for ${theme.name}: ${ratio}`);
}

// 2. Test FullSolve on all 3 venues
const seed = generateSeedDataset(400);
assert.equal(seed.guests.length, 400, 'Expected 400 seeded guests');

for (const venue of VENUES) {
  const seats = generateSeatsForVenue(venue.tables);
  const seatViews = computeAllSeatViews(venue, seats);

  const maxGuests = venue.capacity >= seed.guests.length + 20 ? seed.guests.length : venue.capacity - 20;
  const activeGuests = seed.guests.length > maxGuests ? seed.guests.slice(0, maxGuests) : seed.guests;
  const activeIds = new Set(activeGuests.map((g) => g.id));
  const activeHH = seed.households
    .map((h) => ({ ...h, memberIds: h.memberIds.filter((id) => activeIds.has(id)) }))
    .filter((h) => h.memberIds.length > 0);

  const res = runFullSolve(venue, seats, seatViews, activeHH, activeGuests, seed.keepApartPairs, DEFAULT_WEIGHTS);

  console.log(
    `Venue "${venue.shortName}": ${activeGuests.length} guests solved in ${res.solveTimeMs}ms | ` +
      `branch=${res.branchWon} | violations=${res.hardViolations.length} | ` +
      `elderSight=${Math.round(res.avgElderSightline * 100)}% | fairnessDelta=${res.fairnessDelta}`
  );
  assert.equal(res.hardViolations.length, 0, `Hard violations on ${venue.id}: ${res.hardViolations.join('; ')}`);
  assert.ok(res.solveTimeMs < 30000, 'Solver exceeded 30s budget');

  // Verify blocked seats score lower than Table 9 Seat 4
  const hero = seatViews['T9-S4'];
  const allScores = Object.values(seatViews).map((v) => v.sightline);
  const minScore = Math.min(...allScores);
  console.log(`  Table 9 Seat 4: ${hero.summary} (${Math.round(hero.sightline * 100)}%) | worst seat: ${Math.round(minScore * 100)}%`);
  assert.ok(hero.sightline > minScore, 'Hero seat should outscore obstructed seats');

  // 3. Test Late RSVP minimal-move ripple on Courtyard
  if (venue.id === 'courtyard-mandap') {
    const batch = createLateRsvpBatch(activeGuests.length);
    const ripple = runLateRsvpResolve(
      venue,
      seats,
      seatViews,
      activeHH,
      activeGuests,
      seed.keepApartPairs,
      res,
      batch.household,
      batch.guests
    );
    console.log(
      `  Late RSVP Ripple: ${ripple.movedGuests.length} moved, ${ripple.stayedCount} stayed put, ` +
        `violations=${ripple.hardViolations.length}`
    );
    assert.equal(ripple.hardViolations.length, 0, `Ripple violations: ${ripple.hardViolations.join('; ')}`);
    assert.ok(ripple.movedGuests.length <= 10, `Expected minimal ripple <= 10 moves, got ${ripple.movedGuests.length}`);
  }
}

console.log('✅ All Shaadi Seating Solver, sightline, ripple & contrast checks passed!');
