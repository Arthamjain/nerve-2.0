# Progress

Next: Phase 5B screens (food log, plan builder, structured workouts), widgets, the 3D seal shader.

## Done on 30 November 2026

- Spec unpacked: 41 files, every hash matched the table.
- Engine (`packages/engine`): all 211 vectors pass, including the 56 marked 5B. `computeDay` turns raw minutes into every score.
- Store (`packages/store`): schema, idempotent ingest with validation, `recompute` oldest first, seals and records. The 180-day demo through the real store reproduces the sample day: Readiness 76 high, Load 8.2 against 11 to 14, run Load 6.7, sleep 7 h 00 against 8 h (88%), Burn 412 of 520, Zone 22 of 30, Hours 7 of 12, 8,412 steps, day score 0.75, Energy 81 at waking and 52 at 1:15 pm.
- App (`apps/mobile`): Today with three dial sizes and arrangeable blocks, Body, Move, You, ten detail screens, onboarding, Health Connect sync with backfill and a background task, Explain sheets, seal celebration, English and Hindi.
- `npm run check`: typecheck, clean, tokens ok, strings ok (654 keys), contrast ok, vectors ok, 94 charts with 0 problems, 212 + 10 + 16 tests pass.
- Layout check: `tools/qa/screens.mjs` walks the web build at 390 x 844 with the demo; screenshots reviewed for clipped or overlapping text and fixed.

## Done on 30 November 2026, owner request: Whoop and Apple layout, missing features

- Today: "Scores" header (three gauges: Readiness, Load with its target bracket, Sleep %), default for new layouts. Web check at 375 x 812: no overlap.
- T-072 Vitality Age: `vitalityParts` in the engine (4 new tests), `/body/vitality`, Body tab card. Demo: 29.3 at age 31, pace −0.1.
- `npm run check`: tokens ok, strings ok (681 keys), 94 charts 0 problems, 216 + 10 + 16 tests pass.
