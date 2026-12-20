/**
 * Shaadi Seating Solver — AWS Amplify Gen 2 Entry Point
 *
 * Orchestrates:
 * - Amplify Hosting (React + Vite + R3F frontend)
 * - Amplify Data (AppSync + DynamoDB tables for Venue, Event, Seat, Household)
 * - AWS Step Functions (FullSolve, LateRSVP, BookSeat — see ../aws/step-functions/)
 * - AWS Lambda (ComputeSightlines, HoldSeat, ConfirmSeat — see ../aws/lambdas/)
 *
 * To deploy to an Amplify branch once AWS credentials & @aws-amplify/backend are installed:
 *   npm install @aws-amplify/backend @aws-amplify/backend-cli
 *   npx ampx sandbox
 */
export const AMPLIFY_BACKEND_CONFIG = {
  projectName: 'Shaadi Seating Solver',
  workflows: {
    fullSolve: 'aws/step-functions/FullSolve.asl.json',
    lateRsvp: 'aws/step-functions/LateRSVP.asl.json',
    bookSeat: 'aws/step-functions/BookSeat.asl.json',
  },
  lambdas: {
    holdSeat: 'aws/lambdas/holdSeat.ts',
  },
  solverReference: 'solver/solver.py',
} as const;
