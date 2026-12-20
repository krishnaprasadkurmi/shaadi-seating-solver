/**
 * Shaadi Seating Solver — AWS Amplify Gen 2 Backend Definition
 * Connects Amplify Data (AppSync + DynamoDB), Lambda functions, and Step Functions
 * (FullSolve, LateRSVP, BookSeat) when deployed with `@aws-amplify/backend`.
 */
import { a } from '@aws-amplify/backend';

export const schema = a.schema({
  Venue: a
    .model({
      name: a.string().required(),
      stageType: a.enum(['mandap', 'arch', 'drape']),
      capacity: a.integer().required(),
      heating: a.string().required(),
      indoor: a.boolean().required(),
      ambientTempC: a.float().required(),
    })
    .authorization((allow) => [allow.publicApiKey()]),

  Event: a
    .model({
      title: a.string().required(),
      venueId: a.id().required(),
      themeId: a.string().required(),
      guestCount: a.integer().required(),
      lastSolveStatus: a.string(),
    })
    .authorization((allow) => [allow.publicApiKey()]),

  Seat: a
    .model({
      eventId: a.id().required(),
      tableId: a.string().required(),
      index: a.integer().required(),
      status: a.enum(['AVAILABLE', 'HELD', 'BOOKED']),
      holdUntil: a.integer(),
      heldBy: a.string(),
      guestId: a.string(),
      sightline: a.float(),
      distanceM: a.float(),
      angleDeg: a.float(),
      warmth: a.float(),
      draught: a.float(),
      stepFreeRoute: a.boolean(),
    })
    .authorization((allow) => [allow.publicApiKey()]),

  Household: a
    .model({
      eventId: a.id().required(),
      name: a.string().required(),
      family: a.enum(['bride', 'groom', 'mutual']),
      hasElder: a.boolean().required(),
      hasWheelchair: a.boolean().required(),
      priority: a.integer().required(),
    })
    .authorization((allow) => [allow.publicApiKey()]),
});
