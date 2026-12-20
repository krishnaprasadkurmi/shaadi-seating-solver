# Shaadi Seating Solver

> **Seat 400 guests at a winter wedding.** Give grandparents a spot away from the draught, leave space for wheelchairs, and keep those two uncles at separate tables.
>
> **The hard part:** Finding a workable seating plan when everyone wants the same warm tables, then adjusting it when a family RSVPs at the last minute.
>
> **Stack:** **AWS Amplify** · **AWS Step Functions** · **AWS Lambda** · React Three Fiber · TypeScript · OR-Tools CP-SAT

## Features
- **3 Venues with modular 3D previews**: *Udaipur Heritage Courtyard* (`mandap`), *Kew Botanical Marquee* (`arch`), *Taj Mahal Grand Ballroom* (`drape`).
- **3 Colour Stories**: *Marigold and Maroon*, *Sage, Blush and Ivory*, and *Midnight Blue and Champagne* — driving stage, cloth, florals, carpet, and UI contrast (`>= 4.5:1` WCAG AA verified).
- **Winter Comfort Field & Hall Plan**: Drag patio/tower heaters, draught doors/windows, and tables to watch warmth (°C) and draught fields update live.
- **Constrained Household Solver**: Keeps households atomic, enforces keep-apart rival-uncle separation (> 8.5 m), wheelchair step-free clearance, and elder draught limits with balanced fairness across both families.
- **First-Person 3D Seat View** (`1.15 m` eye height, `FOV 60°`): Shares the exact obstacle geometry (`pillars`, `speakers`, `tallCentrepiece`) with the raycast sight-line scorer, plus neighbouring-seat comparison and a 2D low-power/reduced-motion fallback.
- **Cross-Tab Seat Booking**: Simulates DynamoDB conditional writes (`AVAILABLE → HELD (10m TTL) → BOOKED`) synced across tabs via `BroadcastChannel` + `localStorage`.
- **Late RSVP Ripple**: Minimal-move re-solve with 3D gold trails showing only moved guests shifting while unaffected households stay put.
- **Exports & Guest "Find My Seat" Page**: Printable table cards, CSV export, and interactive seat lookup with live first-person preview.

## AWS & Backend Blueprints
- **Amplify Gen 2**: [amplify/backend.ts](amplify/backend.ts), [amplify/data/resource.ts](amplify/data/resource.ts)
- **Step Functions**:
  - [aws/step-functions/FullSolve.asl.json](aws/step-functions/FullSolve.asl.json)
  - [aws/step-functions/LateRSVP.asl.json](aws/step-functions/LateRSVP.asl.json)
  - [aws/step-functions/BookSeat.asl.json](aws/step-functions/BookSeat.asl.json)
- **Lambda Handlers**: [aws/lambdas/holdSeat.ts](aws/lambdas/holdSeat.ts)
- **CP-SAT Reference Solver**: [solver/solver.py](solver/solver.py)

## Quick Start

```bash
npm install
npm run test:solver
npm run dev
```

## Demo Script (~2 min)
1. **Venues**: Start on *Shaadi Seating Solver*, choose *Udaipur Heritage Courtyard*.
2. **Palette**: Toggle colour stories — stage, cloth, florals, and carpet re-colour instantly.
3. **Plan**: Drag a heater across the courtyard and watch the warmth heatmap update live around grandparents' tables.
4. **Solve**: Click **Run FullSolve** (Step Functions + Lambda pipeline) to watch households float up and settle with `0` hard violations.
5. **Seat View**: Click **Hero: Table 9, Seat 4**, compare neighbouring seats, inspect a pillar-blocked seat, then hold & confirm a booking (open a second tab to verify double-booking is blocked).
6. **Ripple**: Click **Add Late RSVP Household** to see gold arcs for moved guests while everyone else stays put.
7. **Export**: Search a guest name on the **Find My Seat** page or print table cards.
