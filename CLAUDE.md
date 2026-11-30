# Ojas: standing instructions

Ojas is a local-first Android app (React Native on Expo, TypeScript) that reads Google Fitbit Air data from the Google Health API, scores it on the phone and shows it in the Horizon design language. It is for people working to become very good at something. It must take them one minute a day.

## The one rule

You never need to ask the owner a question. Every decision is already made in `/spec`. When something looks open, use `spec/00_START.md` section 4 (how to decide without asking), write one line in `docs/DEVIATIONS.md`, and keep building.

## Where things are

| Need | File |
| --- | --- |
| What to do next | `docs/PROGRESS.md`, then the task card in `spec/TASKS.md` |
| How to work, decisions, fallbacks | `spec/00_START.md` |
| Behaviour of any action | `spec/FLOWS.md` (94 flowcharts) |
| Exact sizes, colours, components, screens | `spec/PARAMS_DESIGN.md`, `packages/tokens/horizon.json` |
| Exact motion, haptics, gestures, budgets | `spec/PARAMS_MOTION.md` |
| What makes a screen Ojas, the palette's measurements, the light, the three shaders | `spec/VISUAL.md`, `packages/tokens/shaders/` |
| Constants, data rules, errors, edge cases | `spec/PARAMS_ENGINE.md`, `packages/engine/test/vectors.json` |
| Every string, notification and number format | `spec/COPY.md` |
| Formulas, schema, product detail | `spec/SPEC.md` |
| Wording rules, purpose map, guardrails | `spec/PSYCHOLOGY.md` |
| Requirements R-01 to R-36 | `spec/PANEL.md` |
| Acceptance scripts, pre-mortem | `spec/QA.md` |
| Screen images | `spec/screens/*.png` with `spec/SCREENS.md` |

Read only what the task card lists. Do not read all of `/spec` at once. It is over 100,000 tokens.

## Order of authority

1. A health-safety rule (SPEC 14.2) or a guardrail (PSYCHOLOGY 5 and 6.3)
2. `spec/FLOWS.md` for behaviour
3. `spec/PARAMS_*.md`, `horizon.json` and `vectors.json` for exact values
4. `spec/COPY.md` for words
5. `spec/SPEC.md`
6. The screen images, for layout intent only

Higher beats lower. Log each conflict you resolve in `docs/DEVIATIONS.md`.

## Commands

- `npm run check`: typecheck, lint, unit tests, flow check, token lint, string lint. Must pass before every commit.
- `npm run test:engine -- <name>`: one engine test file.
- `npm run flows`: parse and lint every chart in `spec/FLOWS.md`.
- `npm run e2e`: Maestro flows on the emulator, demo data.
- `npm run android`: development build on the emulator or phone.

## Every task

1. Read the task card. Read only its `Read` list.
2. Write the tests first. For engine code, use the vectors.
3. Build exactly what the card says. Nothing more.
4. Run `npm run check`. Fix the cause, never the test.
5. Add the task's evidence to `docs/PROGRESS.md`: commands run and their result lines.
6. Commit once: `T-0xx: title`.

## Never

- Ask the owner something `/spec` already answers.
- Add an AI feature, chat, assistant or generated text outside Settings > Models.
- Show a number that was not read from the store. No number lives in component state.
- Hard-code a colour, size, duration or user-facing string. Use tokens and `en.json` / `hi.json`.
- Take a path `spec/FLOWS.md` does not draw, or add a control with no flow (R-23).
- Create a table or column that SPEC 11.5, 16.7, 16.10 or 17.5 does not list.
- Animate through React state. Motion runs on the UI thread (Reanimated shared values driving Skia).
- Add a hue outside the six colours, a shadow, a blur behind a panel, or a gradient outside CL-17.
- Edit a shader file without a new reference render (SH-01).
- Write guilt, alarm or diagnosis copy. State a cause from an experiment or comparison (R-30).
- Show weight outside the Body log and its own tile (R-24).
- Call a network address beyond Google's unless R-14, R-29 or R-31 allows it.
- Ship a nutrient value, a lab range or a glucose range of your own. They come from the user or the lookup.
- Show a weight goal, energy "left", or red for passing a food goal (R-32).
- Copy code from adityaongit/pulse or ryanbr/noop.
- Leave a TODO, a placeholder, sample data outside the demo source, or a skipped test.
- Mark a task done without the evidence in `docs/PROGRESS.md`.

## Always

- Engine code: pure functions, no I/O, no system clock, no unseeded randomness. Same inputs give the same outputs on any device (R-13).
- Every write is one transaction with a natural key, safe to run twice (R-12).
- Every screen handles the six states in SPEC 8.3 and they are reachable from the dev menu.
- Every animation can be interrupted, starts from the current value, and has a reduced-motion path.
- The band word and the number never disagree: derive the band from the rounded value shown.
- Times are stored as UTC milliseconds plus the offset in minutes. Days come from the point's own offset.

## When compacting

Keep: the current task ID, the files changed, the failing test names, and the `Read` list of the task. Drop file contents. They can be read again.
