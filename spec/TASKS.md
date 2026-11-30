# Task book

Do the tasks in the order they appear in this file. One task, one commit. Phase 5B was added in version 5, so its numbers (T-091 to T-106) come before the optional Phase 6 and the final T-120. Each card lists what to read, what to build and how to know it is done. The general definition of done in `00_START.md` 3.2 applies to every card, so cards list only what is specific. "Vectors" means `packages/engine/test/vectors.json`.

A card's `Read` list is the whole reading for that task. Section numbers refer to `spec/SPEC.md` unless a file is named.

## Phase 0: foundation

### T-001 Scaffold the repository
- **Goal:** a monorepo that builds, tests and checks itself.
- **Read:** 00_START 5, 6, 7. SPEC 11.1, 11.2.
- **Build:** npm workspaces: `apps/mobile` (Expo, Expo Router, TypeScript strict), `packages/engine`, `sources`, `store`, `tokens`. ESLint with the React Native and TypeScript rules. Vitest in the engine, Jest and RNTL in the app. Scripts `check`, `test:engine`, `flows`, `e2e`, `android`. `check` runs, in this order: typecheck, ESLint, `scripts/check-clean.mjs`, `lint-tokens.mjs`, `lint-strings.mjs`, `check-contrast.mjs`, `check-vectors.mjs`, `check-flows.mjs`, the engine tests, the app tests. The scripts come with the bundle. Do not rewrite them. Run `git init` and make the first commit. Create `docs/PROGRESS.md`, `DEVIATIONS.md`, `VERIFY.md`, `HUMAN_TODO.md` from the bundle.
- **Done when:** `npm run check` exits 0. `npm run flows` prints "94 charts, 0 problems". The app opens to a black screen on the emulator.

### T-002 Tokens, themes and fonts
- **Goal:** every visual value comes from one file.
- **Read:** PARAMS_DESIGN 1 to 3. SPEC 9.2 to 9.4. `packages/tokens/horizon.json`. VISUAL 3.
- **Build:** a typed loader for `horizon.json`. A theme provider with dark and light. Khand-SemiBold and the three Hind weights bundled and loaded before first paint. A `Text` component that takes a role (`hero` … `micro`) and a colour token only. `/dev/type` showing every role in both themes and both languages. The contrast script from PM-23.
- **Done when:** `lint-tokens` fails on a planted `#fff` or `fontSize: 15` in its own test. `check-contrast.mjs` passes for both themes, including its colour-blind checks. A test planted with the old `ready.steady` blue fails it.

### T-003 Strings and formats
- **Goal:** no screen writes or formats text by hand.
- **Read:** COPY, all of it.
- **Build:** `en.json` and `hi.json` with every key in COPY section 4 and 5. A `t(key, values)` function with plural rules. `format.ts` implementing NF-01 to NF-20. `lint-strings.mjs` for COPY sections 1 and 2, with the `safety.` and `models.` exemptions. The `safety-copy` test from PM-26.
- **Done when:** one test per NF row passes with the examples in the table. Both JSON files hold the same keys.

### T-004 Time
- **Goal:** one module owns every date decision.
- **Read:** 00_START D-09, D-12. PARAMS_ENGINE DF-01, EC-10, EC-11, EC-27, INV-13.
- **Build:** `packages/engine/src/time.ts`: civil date of a point, start and end of a civil date in UTC for a given offset history, ISO week key, weekday, add days, minutes between. No date library.
- **Done when:** tests pass for a 5.5-hour shift, a daylight saving change, 29 February 2028, week 53 of 2026 and INV-13.

### T-005 Store
- **Goal:** the schema, keys and query layer for everything that will ever be stored.
- **Read:** SPEC 11.5, 16.7, 16.10 (tables only). PARAMS_ENGINE 5. FLOWS group F storage lines and H10.
- **Build:** Drizzle schema for every table and column listed. Natural keys ST-01. Indexes ST-03. `*_user` and `deleted_utc` columns by ST-04. Migration 0001. One write queue (ST-10). Table version counters and a `useQuery(tables, fn)` hook (ST-11). Integrity check on open (ERR-12).
- **Done when:** a test creates the database, lists its tables and matches the list in the spec exactly, with none extra. Writing any row twice leaves one row.

### T-006 Source interface and demo data
- **Goal:** the whole app can run with no Google account.
- **Read:** SPEC 11.4, 5.3. PARAMS_ENGINE 4, 8.
- **Build:** the `Source` interface. `packages/sources/demo` generating 180 days from seed 42 as raw points, with the events and the fixed last day in PARAMS_ENGINE 8. Dev scenarios named in QA: `bad-week`, `night-shift`, `trip`, `brisk-walk`, `big-day`, `expired-token`, `429`, `partial-day`, `disk-full`.
- **Done when:** two runs with the same seed give byte-identical points. The last day's raw totals are Burn 412, Zone 22, Hours 7.

### T-007 Shell, navigation and the dev menu
- **Goal:** the frame every screen sits in.
- **Read:** PARAMS_DESIGN L-10 to L-17, SC-30, C-30. SPEC 8.1, 8.3. PARAMS_ENGINE ERR-14. PARAMS_MOTION M-37, M-43, M-44.
- **Build:** the four tabs and the add button with its sheet (C-30). An error boundary around each screen and each Today block. `/dev/kit`, `/dev/motion`, `/dev/states`, `/dev/type`, `/dev/probe`, absent from release builds. A state switch in the dev menu that forces any of the six states and any scenario.
- **Done when:** each tab opens. The add sheet opens and closes by drag (G-06). A thrown error inside one block shows `state.blockerror` in that block only.

### T-008 Sign-in
- **Goal:** read access to Google Health, or a clean fallback.
- **Read:** SPEC 5.2, 5.5. 00_START D-34, HUMAN-01. FLOWS A2, H3.
- **Build:** FLOWS A2 and H3 exactly. Tokens in the platform keystore. With no `GOOGLE_CLIENT_ID`: `onb.connect.unset` and the demo button.
- **Done when:** `flow.A2` and `flow.H3` tests cover every exit with a mocked provider. With a client ID present, a real sign-in is attempted and its result is written to `docs/VERIFY.md`.

### T-009 Probe
- **Goal:** replace every guess about the API with an observation.
- **Read:** SPEC 5.3, 5.4, 13 part A.
- **Build:** `/dev/probe` pulling 7 days of every type and writing `docs/PROBE.md`: field paths, types, counts, sampling gaps. Never a reading. Save one response per type under `packages/sources/google/fixtures/` with every value replaced by a same-typed dummy.
- **Done when:** signed in: `docs/PROBE.md` exists and each VERIFY in 5.3 to 5.5 is marked in `docs/VERIFY.md`. Not signed in: fixtures are hand-built from 5.3 and 5.4, the task is listed in `docs/HUMAN_TODO.md`, and work continues.

### T-010 Phase 0 gate
- **Build:** run `/review phase-0`. Fix findings. Merge `phase-0`.
- **Done when:** the Phase 0 list in SPEC 12.3 is met or each unmet item is in `docs/HUMAN_TODO.md` with its fallback in use.

## Phase 1: engine

### T-011 Engine core and the vector runner
- **Goal:** the shared arithmetic and the test that judges the rest.
- **Read:** PARAMS_ENGINE 1, 2. `tools/ref_engine.py`.
- **Build:** `rhu`, `clamp`, `median`, `spread`, `percentile`, `phi`, `ewma`, `mulberry32`, `constants.ts` with E-01 to E-57. `vectors.test.ts` that loads the vectors and calls the function named in each case's `fn`, marking functions not yet built as pending by name in one list.
- **Done when:** cases `round`, `mulberry32`, `baseline`, `z` pass. `check-vectors.mjs` confirms the file's hash.

### T-012 Heart rate, TRIMP and Load
- **Read:** SPEC 7.1, 7.3. E-01 to E-04, E-14 to E-18.
- **Build:** `hrmax`, `reserve`, `zone`, `intensity`, `trimpMinute`, `load`, `loadBand`, `strengthAddon`, and `dayLoad(minutes, profile, workouts)`.
- **Done when:** cases `hrmax`, `reserve`, `classify`, `trimp_min`, `load_day`, `load`, `strength_addon` pass. INV-03 passes.

### T-013 Baselines
- **Read:** SPEC 7.1. E-05 to E-07. DF-02, DF-03. EC-07.
- **Build:** `baseline(metric, nights, date)` over the last 30 valid nights before the date, and `zScore`.
- **Done when:** tests cover fewer than 7 nights, exactly 30, equal values (EC-07) and a night outside its V- range being skipped.

### T-014 Readiness
- **Read:** SPEC 7.2. E-08 to E-13. EN-06, EN-07. EC-03 to EC-06.
- **Build:** `readiness(inputs)` returning value, band, confidence, Z, each term, and a `reason` when null.
- **Done when:** cases `readiness`, `readiness_band`, `confidence` pass. INV-01, INV-02, INV-11 pass.

### T-015 Load target and Training balance
- **Read:** SPEC 7.4, 7.5. E-19 to E-25.
- **Build:** `loadTarget(history, band, balance, flags)` where flags carry the heart switch and the day-before-Big-day cap. `trainingBalance(trimps)`.
- **Done when:** cases `load_target`, `balance` pass. INV-04 passes.

### T-016 Sleep
- **Read:** SPEC 7.6, 16.1 (F-01, F-02), F-08, F-15. E-26 to E-33, E-55. DF-02 to DF-10. ADJ-01.
- **Build:** main sleep and nap selection, correction, `sleepNeed`, performance, `sleepScore`, `sri`, sleeping heart rate, lowest point, dip, pre-bed heart rate, social jet lag, the bedtime plan with its 15-minute cap (FLOWS E1).
- **Done when:** cases `sleep_need`, `sleep_score`, `sri`, `dip`, `social_jet_lag` pass. INV-05, INV-06 pass. EC-01, EC-02, EC-04 pass.

### T-017 Daily three and movement extras
- **Read:** SPEC 7.7, F-09, F-10, F-20, F-21. E-34 to E-36, E-48 to E-51. FLOWS J9.
- **Build:** Burn, Zone, Hours for a date with targets by weekday. Coverage and partial. Zone by pace exactly as FLOWS J9. Longest sit, brisk minutes, week minutes, intensity mix, charge window.
- **Done when:** case `week_minutes` passes. Tests cover a 40% coverage day, the heart switch, and EC-21, EC-29.

### T-018 Stress and vitals
- **Read:** SPEC 7.8, 7.9, F-04. E-37, E-38. FLOWS J6.
- **Build:** stress windows and levels. Vitals ranges, outliers, the two notice rules, suppressions and the long dip, as pure functions that return a decision and its inputs.
- **Done when:** case `stress` passes. Tests cover each exit of FLOWS J6.

### T-019 Fitness
- **Read:** SPEC 7.10, F-19. E-39, E-40.
- **Build:** VO2 max with fallback, heart rate recovery, the walk test. Fitness level percentiles only if the FRIEND table file `packages/engine/src/data/friend.json` exists. If it does not: level is null with reason `no_reference_table`, and the item goes to `docs/HUMAN_TODO.md`. Do not type the table from memory.
- **Done when:** cases `vo2_fallback`, `walk_test` pass.

### T-020 Behaviour metrics
- **Read:** PSYCHOLOGY 3 and 6.1. E-45 to E-47, E-57.
- **Build:** day score, Momentum, the day mark, Today's one selection with its ordered rules, adaptive targets, consistent weeks.
- **Done when:** cases `day_score`, `burn_proposal` pass. Each rule in PSYCHOLOGY 6.1 has a test.

### T-021 Understanding
- **Read:** SPEC 7.12, 7.13, F-05, F-07, F-13. E-42 to E-44.
- **Build:** trends, journal insights, experiments, compare two periods, What was different with its eight ordered checks and a three-line limit.
- **Done when:** cases `trend`, `insight`, `experiment` pass with the exact p values. What was different never returns more than three lines.

### T-022 Plans and strength
- **Read:** SPEC F-11, F-16, F-17, F-22. E-52 to E-54.
- **Build:** comeback plan, event plan, Focus period and Hold arithmetic, one-rep estimate, progression suggestion, Vitality Age (7.11, E-41) for the inputs with published years.
- **Done when:** cases `comeback`, `event_plan`, `one_rep_max`, `vitality` pass.

### T-023 Recompute, validation and invariants
- **Goal:** raw points in, every stored score out, the same way every time.
- **Read:** PARAMS_ENGINE 3 to 8. SPEC 11.3.
- **Build:** validation V-01 to V-20 at the adapter boundary. Minute rollups. `recompute(from, to)` in the order of ST-06, catching per score (ERR-13). `daySummary(date)` returning one typed object for screens. Property tests INV-01 to INV-14. Edge tests EC-01 to EC-35 that are engine or store cases. A golden snapshot of all 180 demo days.
- **Done when:** recomputing the demo twice gives identical tables. The last demo day reads Readiness 76, Load 8.2, target 11 to 14, sleep 7 h 00 min, 88%, day score 0.75. PF-06 passes.

### T-024 Phase 1 gate
- **Build:** `docs/REFERENCES_CHECK.md` listing each constant E-01 to E-57 with its source in SPEC 15 and a status: confirmed from the paper, or DECISION, or VERIFY. Run `/review phase-1`.
- **Done when:** all 155 vectors without a `phase` field pass. The 56 marked `5B` are the only pending names, and they wait for T-091. Engine coverage is over 95% of lines.

## Phase 2: the Horizon kit and the Body lens

### T-025 Primitives
- **Read:** PARAMS_DESIGN 1, 2, C-31 to C-37, AX-01 to AX-09. PARAMS_MOTION M-19, M-20, M-22, M-23.
- **Build:** Card, Button (three kinds), Chip, Switch, Segmented control, List row, Sheet, Undo bar, Banner, Skeleton, Empty state, on `/dev/kit` in both themes.
- **Done when:** each has an RNTL test for its label, role, 48 target and disabled state.

### T-026 Motion kit
- **Read:** PARAMS_MOTION 1, 4, 5, 6. PARAMS_MOTION M-48, M-49. VISUAL 4.1, 5.1.
- **Build:** token-to-Reanimated helpers for each duration, curve and spring. `haptics.ts` with H-01 to H-10 and the setting. The `motion` prop plumbing (MB-04). Gesture constants G-01 to G-14. `/dev/motion` with replay, 0.1× and reduced switches. The lint rule from PM-07.
- **Done when:** a test proves two haptics 10 ms apart send one. Reduced motion from the system flips every registered sheet to its reduced form.

### T-027 Odometer and numerals
- **Read:** PARAMS_DESIGN TY-01 to TY-04, C-18. PARAMS_MOTION M-30.
- **Build:** Skia numerals in fixed digit slots with units. The roll.
- **Done when:** a snapshot test shows the bounding box does not change width while counting 0 to 99.

### T-028 Horizon dial
- **Read:** PARAMS_DESIGN C-01, C-02, CL-12. SPEC 9.5 (dial). Images 01, 10. VISUAL 4. PARAMS_DESIGN CL-15 to CL-17. The shaders `skywash.sksl` and `arc.sksl`. Image 18.
- **Build:** the dial as one Skia canvas at Full and Compact. Cached static picture (MB-07). The sky wash shader with a static fallback. All states in C-01.
- **Done when:** image snapshots at 390 wide match in both themes for ready, calibrating and quiet. PF-02 passes. SH-02 compiles both shaders on the device, and each fallback of SH-03 is on `/dev/kit`. Side by side with image 18, the arcs, tracks and glow match.

### T-029 Pillars and the Daily three
- **Read:** PARAMS_DESIGN C-06 to C-08. Image 01, 10. PARAMS_DESIGN CL-15, CL-17.
- **Build:** the three pillar sizes and both cards with every state in C-06.
- **Done when:** snapshots for under target, met, 2×, paused, partial and by pace.

### T-030 Header, freshness chip, day strip, Horizon bar
- **Read:** PARAMS_DESIGN L-11, C-03 to C-05. PARAMS_MOTION M-28. FLOWS B4. PARAMS_MOTION M-41.
- **Done when:** `flow.B4` passes. The strip never offers a future day.

### T-031 Today
- **Read:** SPEC 8.6. PARAMS_DESIGN SC-02, C-09 to C-11. FLOWS B1, H10. 00_START D-18.
- **Build:** Today rendered from `home_layout`, reading only `daySummary`. The Essentials preset. All six states. Tonight and Today's one as display only for now.
- **Done when:** `flow.B1` passes. QA-08 step 4 passes. PF-03 passes on demo.

### T-032 Reveal and value glide
- **Read:** PARAMS_MOTION 2 (M-01 to M-03), 3. FLOWS B2. PARAMS_MOTION M-47, M-48.
- **Done when:** `flow.B2` covers all four paths. At 0.1× each start time in the table is within one frame. PF-01 capture is saved in `docs/evidence/`.

### T-033 Day swipe and pull to sync
- **Read:** PARAMS_MOTION M-04, M-05, G-03 to G-05, G-12. FLOWS B4, B5.
- **Done when:** `flow.B5` passes with the demo source. A swipe released at 20% returns, at 30% changes day.

### T-034 Charts
- **Read:** PARAMS_DESIGN C-13 to C-17, CL-05 to CL-10, AX-03. PARAMS_MOTION M-11 to M-13, G-08. Images 03 to 06. PARAMS_MOTION M-42. PARAMS_DESIGN CL-09.
- **Build:** baseline chart, night strip, heart rate day chart, zone bars, hourly bars, sparkline, the scrub, and the "See the data" table for each.
- **Done when:** each chart has snapshots for full, sparse and empty data and a screen reader summary test.

### T-035 Contributor rows and the Explain sheet
- **Read:** PARAMS_DESIGN C-12, C-19. PARAMS_MOTION M-14, M-15. FLOWS B6. SPEC 14.2.
- **Done when:** `flow.B6` passes. Every Explain sheet ends with `safety.wellness`.

### T-036 Readiness detail
- **Read:** PARAMS_DESIGN SC-04, C-26. SPEC 8.2 (Readiness), F-05. FLOWS I2. Image 03, 11.
- **Done when:** `flow.I2` passes. The gate in SPEC 16.8 for Phase 2 passes.

### T-037 Sleep, Load and Vitals detail
- **Read:** PARAMS_DESIGN SC-05, SC-06, SC-13. FLOWS B3, B7. Images 04, 05.
- **Done when:** `flow.B3` and `flow.B7` pass. QA-04 steps 1 to 3 pass.

### T-038 Transitions
- **Read:** PARAMS_MOTION M-09, M-10, M-16, G-07. SPEC 10.6.
- **Done when:** PF-04 passes. Back during the transition reverses from where it is.

### T-039 Edit Today and its memory
- **Read:** SPEC 8.6. PARAMS_DESIGN SC-03, C-31, CL-11. PARAMS_MOTION M-21, G-02, G-09. FLOWS B9, H10. Images 09, 10. PARAMS_MOTION M-39, M-40.
- **Build:** edit mode, presets, the tile registry (the 27 tiles in 8.6 and the 10 in 16.7, each bound to a `daySummary` field), `home_layout`, `layout_history`, restore.
- **Done when:** `flow.B9`, `flow.H10` and QA-10 pass.

### T-040 Phase 2 gate
- **Build:** snapshots for every screen so far in both themes, both languages, at 100, 130 and 200%. Run `/review phase-2`.
- **Done when:** the Phase 2 list in SPEC 12.3 is met. QA-01 and QA-07 pass.

## Phase 3: real data and the Day lens

### T-041 Google adapter
- **Goal:** the one module that knows Google's field names.
- **Read:** SPEC 5.3, 5.4. PARAMS_ENGINE 4, 6. `docs/PROBE.md` if it exists.
- **Build:** request builder (three spellings, filters, paging, 14-day and 90-day windows), response parser to raw points, validation, the `fetch` wrapper with the host allow-list (PM-20), 250 ms spacing, ERR-01 to ERR-09.
- **Done when:** contract tests replay every fixture. One test per ERR row. A request to any other host fails the test.

### T-042 Sync engine
- **Read:** SPEC 5.6, 11.3. PARAMS_ENGINE ST-02, ST-10, ERR-10, ERR-11, EC-13, EC-26. FLOWS H1.
- **Build:** cursors per type, the 72-hour re-pull, one transaction per page, the join rule for a second request, the sync log, recompute of touched dates, then the table version bump.
- **Done when:** `flow.H1` passes. INV-09 and INV-10 pass. Killing the sync between pages and starting again loses and repeats nothing.

### T-043 Backfill, background, stale and revised data
- **Read:** FLOWS A3, H4, H5. PARAMS_ENGINE EC-14, EC-15, EC-24, ERR-16, ERR-17.
- **Done when:** `flow.A3`, `flow.H4`, `flow.H5` pass. A backfill awards past seals silently and plays nothing.

### T-044 Onboarding
- **Read:** FLOWS A1. PARAMS_DESIGN SC-01. COPY onboarding. SPEC F-31. 00_START D-13, D-14, D-19, D-20. PARAMS_MOTION M-38.
- **Done when:** `flow.A1` passes with every skip path. Under-18 and missing birth date behave as D-20 and EC-31.

### T-045 Day goals
- **Read:** PARAMS_DESIGN SC-14. PARAMS_MOTION M-06, M-07, M-08. FLOWS C1, C2, C3. Image 06.
- **Done when:** `flow.C1`, `flow.C2`, `flow.C3` pass. A goal moment plays once per goal per date across restarts. EC-22 passes.

### T-046 Move: calendar and workouts
- **Read:** PARAMS_DESIGN SC-12, SC-15, C-21, C-22. FLOWS D1, D3, D6, J1. 00_START D-31. PARAMS_ENGINE EC-16 to EC-18. PARAMS_MOTION M-50.
- **Done when:** the four flow tests pass. A workout with no heart rate reads "Waiting for heart rate" and fills in after the next sync.

### T-047 Training balance and cardio fitness screens
- **Read:** PARAMS_DESIGN SC-08, SC-18. SPEC 7.5, 7.10.
- **Done when:** the balance screen states that it predicts nothing. Fitness level hides its percentile when the table is absent.

### T-048 Tonight, bedtime and naps
- **Read:** PARAMS_DESIGN C-10. FLOWS E1, I22. SPEC F-15.
- **Done when:** `flow.E1` and `flow.I22` pass. The countdown updates each minute with no layout shift.

### T-049 Notifications
- **Read:** COPY 5. FLOWS H2. 00_START D-15.
- **Build:** one sender function that every notification passes through, applying NR-01 to NR-08 and writing `notification_log`.
- **Done when:** `flow.H2` passes with a fake clock. Sending five kinds in one day delivers three by the priority order.

### T-050 Night heart, coverage, brisk minutes, travel
- **Read:** SPEC F-01, F-02, F-10, F-21, F-25. FLOWS J8, J9, I15.
- **Done when:** the three flow tests pass. The Phase 3 gate in SPEC 16.8 passes. QA-06 passes.

### T-051 Settings, profile, quiet mode
- **Read:** PARAMS_DESIGN SC-29. FLOWS J3, J4, J5. PARAMS_ENGINE EC-19, EC-20. SPEC 14.2 item 5.
- **Done when:** the three flow tests pass. Changing sex or birth date recomputes everything and keeps every seal. QA-05 steps 1 to 3 pass.

### T-052 Export, import, delete
- **Read:** FLOWS H6, H7, H11. PARAMS_ENGINE ST-09, EC-25. COPY confirmations.
- **Done when:** the three flow tests pass. Export then delete then import restores a byte-identical `day_score`.

### T-053 Phase 3 gate
- **Build:** run `/review phase-3`. If signed in with real data, compare seven days with Google Health as SPEC 12.3 asks and save the table in `docs/evidence/`. If not, list it under HUMAN-02.
- **Done when:** QA-03, QA-08 and QA-11 pass.

## Phase 4: habits and depth

### T-054 Today's one
- **Read:** PSYCHOLOGY 3, 6.1. SPEC F-12. PARAMS_DESIGN C-09. PARAMS_MOTION M-24. FLOWS B8, I6. COPY Today's one.
- **Done when:** `flow.B8` and `flow.I6` pass. QA-01 passes in full.

### T-055 Journal, behaviours and insights
- **Read:** PARAMS_DESIGN SC-23, C-23. FLOWS E2, J2. SPEC 7.12.
- **Done when:** both flow tests pass. No insight shows under its threshold. The line never contains a word from VO-04.

### T-056 Symptoms and vitals notices
- **Read:** SPEC 7.9, F-04, 14.2. FLOWS I13, J6. PARAMS_DESIGN C-24.
- **Done when:** both flow tests pass. QA-05 steps 4 and 5 pass.

### T-057 Week recap, proposals and Focus
- **Read:** PARAMS_DESIGN SC-24, C-25. FLOWS G2, C4, I5. SPEC F-11, F-31.
- **Done when:** the three flow tests pass. Hold lowers targets and leaves seals alone.

### T-058 Strength
- **Read:** PARAMS_DESIGN SC-17, C-39. PARAMS_MOTION M-26. FLOWS D4, I21. SPEC F-22.
- **Done when:** both flow tests pass. A session's added Load matches case `strength_addon`.

### T-059 Stress and Breathe
- **Read:** PARAMS_DESIGN SC-07, C-38. PARAMS_MOTION M-25. FLOWS E3. SPEC F-18.
- **Done when:** `flow.E3` passes. The stress screen carries its one-line caveat.

### T-060 Trends, compare, day notes
- **Read:** PARAMS_DESIGN SC-21, SC-26. FLOWS G1, I3, I4. SPEC 7.13, F-06, F-07. Image 07.
- **Done when:** the three flow tests pass.

### T-061 Morning feel
- **Read:** PARAMS_DESIGN C-27. FLOWS I1. SPEC F-03.
- **Done when:** `flow.I1` passes.

### T-062 Experiments
- **Read:** PARAMS_DESIGN SC-25, C-28. FLOWS I7. SPEC F-13. Image 12.
- **Done when:** `flow.I7` passes. Nine valid days gives "Not enough days". Excluded subjects cannot be chosen.

### T-063 Comeback, week minutes, sleep extras
- **Read:** FLOWS I9, I8. SPEC F-08, F-09, F-14, F-16, F-20.
- **Done when:** both flow tests pass. QA-02 passes.

### T-064 Body log
- **Read:** PARAMS_DESIGN SC-10. FLOWS I12. SPEC F-23. PANEL R-24.
- **Done when:** `flow.I12` passes. The `weight-scope` test (PM-27) passes.

### T-065 Big day
- **Read:** SPEC 16.10 (F-32). FLOWS I23. PSYCHOLOGY 6.4. COPY `guide.bigday`.
- **Done when:** `flow.I23` and QA-09 pass.

### T-066 Phase 4 gate
- **Build:** run `/review phase-4`.
- **Done when:** the Phase 4 lists in SPEC 12.3 and 16.8 are met.

## Phase 5: delight

### T-067 Seals: rules and storage
- **Read:** SPEC 8.4. FLOWS F1, F3. PARAMS_DESIGN SC-22, C-20. Image 08.
- **Done when:** `flow.F1` and `flow.F3` pass. INV-12 passes. Each seal's rule has a test with a boundary day.

### T-068 Seals: the medallion and the celebration
- **Read:** SPEC 10.7. PARAMS_MOTION M-17, M-18, G-10. 00_START D-24. FLOWS F2. VISUAL 4.2, 4.3. PARAMS_MOTION M-46, PF-13. The shader `seal.sksl`. Image 17.
- **Build:** the seal component around `seal.sksl`, used as shipped: the motif drawn as a child shader, tilt from M-49 and from a drag, the ink uniform driven by M-17, the grid drawn from images (SH-06), the flat fallback (SH-03).
- **Done when:** `flow.F2` passes. At most two celebrations play per open. PF-09 is recorded.

### T-069 Share cards
- **Read:** FLOWS D5. SPEC 11.6.
- **Done when:** `flow.D5` passes. A shared image contains no location unless the user ticked it.

### T-070 Widgets
- **Read:** PARAMS_DESIGN C-40. FLOWS H9.
- **Done when:** `flow.H9` passes. A widget is never blank and hides scores in quiet mode and on a Big day.

### T-071 Start a workout
- **Read:** PARAMS_DESIGN SC-16. FLOWS D2. PARAMS_MOTION M-45.
- **Done when:** `flow.D2` passes, including the app being killed mid-workout and resumed.

### T-072 Vitality Age
- **Read:** SPEC 7.11, 14.2. PARAMS_DESIGN SC-09. FLOWS G3.
- **Done when:** `flow.G3` passes. Hidden under 18. The caveat is always visible.

### T-073 Build for a date and fitness checks
- **Read:** PARAMS_DESIGN SC-19, SC-08. FLOWS I10, I11. SPEC F-17, F-19.
- **Done when:** both flow tests pass. QA-04 step 4 passes.

### T-074 Doctor report
- **Read:** PARAMS_DESIGN SC-28. FLOWS I17. SPEC F-27.
- **Done when:** `flow.I17` passes. A 90-day report is two pages and opens in a standard PDF reader.

### T-075 Month recap, Year ribbon, challenge
- **Read:** SPEC F-29. PARAMS_DESIGN SC-27, C-29. PARAMS_MOTION M-29, G-11. FLOWS I19, J7. Image 13.
- **Done when:** both flow tests pass. The pinch holds the frame budget (PF-01 method).

### T-076 Read aloud, sound, sunrise theme
- **Read:** SPEC F-30. COPY 6. PARAMS_MOTION 5, M-27. FLOWS I20.
- **Done when:** `flow.I20` passes. Speech equals the on-screen string.

### T-077 Phase 5 gate
- **Build:** run `/review phase-5`. Play every sheet, M-01 to M-50, on `/dev/motion` at 1× and 0.1× and save the frame captures. Put each screen through the ten questions in VISUAL section 7 and record the answers.
- **Done when:** QA-01 to QA-11 pass. Every PF budget has a recorded number.

## Phase 5B: parity with Bevel, Whoop and Apple Fitness

Everything here is specified in SPEC Section 17. Read 17.0 once before T-091.

### T-091 Engine: the parity pack
- **Read:** SPEC 17.2 to 17.4, 17.6. PARAMS_ENGINE E-58 to E-75, INV-15 to INV-18.
- **Build:** `restingNeed`, `energyGoalDefault`, `macroKcal`, `portion`, `nutritionScore`, `netEnergy`, `energyStart`, `energyNow`, `plates`, `effectiveSets`, `muscleFreshness`, `intervalTotal`, `pacer`, `routeGap`, `mmol`, `zoneByMethod`, and `buildPlan(days, equipment, minutes)` over the tables in 17.6.
- **Done when:** the 56 cases marked `5B` pass, so no pending name is left. INV-15 to INV-18 pass. `buildPlan(3, 'db', 45)` gives the example in 17.6, and all 45 answer combinations give sessions with no repeated exercise.

### T-092 Store: version 5 tables
- **Read:** SPEC 17.5. PARAMS_ENGINE ST-12 to ST-15, V-21 to V-28.
- **Build:** migration 0002 with every table and column in 17.5 and nothing else. Validation at each write.
- **Done when:** the table-list test of T-005 passes against 11.5, 16.7, 16.10 and 17.5 together. The upgrade test from migration 0001 with data passes.

### T-093 Energy
- **Read:** SPEC F-33. FLOWS K5. PARAMS_DESIGN C-41, SC-31. PARAMS_MOTION M-31. COPY `energy.*`. PANEL R-33.
- **Build:** `recompute` writes `energy_point`. The Energy screen, tile, card and widget.
- **Done when:** `flow.K5` passes. Demo reads 81 at waking and 52 at 1:15 pm with the word estimate. A test changes each Energy input and finds every other `day_score` key unchanged.

### T-094 Food log
- **Read:** SPEC F-34. FLOWS K1, K4. PARAMS_DESIGN C-42, SC-32, SC-33. PARAMS_MOTION M-32. PARAMS_ENGINE EC-36 to EC-39. COPY section 7.
- **Build:** the switch and its intro screen. Search over stored foods, My foods, recipes, quick add, favourites, recents. Edit, move, copy an entry, a meal or a day, multi-select, delete with undo. CSV import into My foods. Photo attach.
- **Done when:** `flow.K1` and `flow.K4` pass with lookup off. No nutrient value exists in the repository outside the demo scenario and test fixtures.

### T-095 Food lookup and barcode
- **Read:** SPEC F-34 (the VERIFY list). FLOWS K2. PANEL R-31. PARAMS_ENGINE V-21, ERR-19, EC-48. 00_START D-38, HUMAN-07.
- **Build:** an Open Food Facts adapter behind the same `fetch` wrapper. Its host joins the allow-list only while `settings.food_lookup_on` is true. Barcode scanning on the phone. The cache. The attribution line. Record each VERIFY in `docs/VERIFY.md`.
- **Done when:** `flow.K2` passes against recorded fixtures. With lookup off, a test finds no request to any food host. With it on, the request body and URL hold the barcode or the search words and the country, and nothing else.

### T-096 Nutrition goals, score and net energy
- **Read:** SPEC F-35. FLOWS K3. PARAMS_DESIGN C-43, SC-34. PANEL R-32. PARAMS_ENGINE E-62 to E-66, EC-46.
- **Done when:** `flow.K3` passes. An energy goal under the floor is refused. Under 18 and Pregnancy mode show no energy number on any food screen, tile or widget. `safety.foodlow` shows once in a week that meets its rule. No screen shows energy "left". QA-13 passes.

### T-097 Timeline
- **Read:** SPEC F-36. FLOWS K6. PARAMS_DESIGN C-44, SC-35.
- **Done when:** `flow.K6` passes. Every row type opens its own screen. The demo's last day lists sleep, the run and the goal events in time order.

### T-098 Exercise library and routines
- **Read:** SPEC F-37, 17.6. FLOWS K7. PARAMS_DESIGN C-46, SC-36, SC-37. 00_START D-37.
- **Build:** the library loader (D-37 decides the source), the 48 core exercises always present, custom exercises, the routine editor.
- **Done when:** `flow.K7` passes. Every core id in 17.6 exists in `exercise_def` with its groups. Search by name, muscle and equipment works offline.

### T-099 Live strength session
- **Read:** SPEC F-37. FLOWS K8 (it extends D4 and I21). PARAMS_DESIGN C-47, C-48, SC-38. PARAMS_MOTION M-33, M-36, PF-11. PARAMS_ENGINE EC-40, EC-41.
- **Build:** the live screen, autofill from last time, the plate calculator sheet, the exercise details sheet, notes and reflection, progress charts and records per exercise, screen kept awake.
- **Done when:** `flow.K8` passes, including a kill after each of three sets. The three plate examples in F-37 show as written. PF-11 passes. QA-14 passes.

### T-100 Muscle board
- **Read:** SPEC F-38. PARAMS_DESIGN C-45, SC-39. PARAMS_ENGINE E-68.
- **Done when:** after the scenario `strength-plan`, the board matches the freshness vectors for the groups trained, and untrained groups read "no sets yet".

### T-101 Training calendar and planned sessions
- **Read:** SPEC F-39. FLOWS K9. PARAMS_DESIGN C-52. COPY N-12. PARAMS_ENGINE EC-42, EC-47, ERR-22.
- **Done when:** `flow.K9` passes with calendar permission given and refused. The phone calendar event carries the routine name and nothing else. The week recap shows `plan.count`.

### T-102 Plan built by rules
- **Read:** SPEC F-40, 17.6. FLOWS K10.
- **Done when:** `flow.K10` passes. Nothing is stored before Accept. Accept with placement creates four weeks of plans on the chosen weekdays.

### T-103 Structured workouts
- **Read:** SPEC F-41. FLOWS K11, K12 (they extend D2). PARAMS_DESIGN C-49, C-50, SC-40. PARAMS_MOTION M-34, M-35, H-11. PARAMS_ENGINE E-69 to E-71, V-26, ERR-21.
- **Build:** the builder, the running screen, interval cues, pacer, race a past route, alerts, voice lines from `voice.*`, auto-pause, the ongoing notification, `workout_track`.
- **Done when:** both flow tests pass on a replayed GPS fixture. A kill mid-workout resumes the same workout. QA-15 passes.

### T-104 Zone settings, lab values, technical report
- **Read:** SPEC F-43, F-44, F-49. FLOWS K14, K15, K20. PARAMS_DESIGN C-51, SC-41, SC-44. PANEL R-34.
- **Done when:** the three flow tests pass. Changing the zone method leaves `day_score` byte-identical (EC-44). A lab value appears in the doctor report only when ticked. The technical report file holds no reading, checked by a test that searches it for every value in the demo's last day.

### T-105 Pregnancy mode, wake alarm, day review and the small additions
- **Read:** SPEC F-46, F-47, F-48, F-49. FLOWS K17, K18, K19. COPY section 7.
- **Build:** the three flows, the weekly strength-time goal, the extra workout charts and cardio records, the added journal behaviours, the contraception field, the two widgets.
- **Done when:** the three flow tests pass. With Pregnancy mode on, a render of every screen finds no Load target, Vitality Age, experiment, plan or energy goal. The Set alarm button is absent on iPhone.

### T-106 Phase 5B gate
- **Build:** run `/review phase-5b`.
- **Done when:** the gate table in SPEC 17.7 is met. QA-13, QA-14 and QA-15 pass. QA-08 still passes with the food log on.

## Phase 6: optional, in this order

| Task | Feature | Read | Done when |
| --- | --- | --- | --- |
| T-078 | Health Connect source | SPEC 5.2 | The same contract tests as T-041 pass on its fixtures |
| T-079 | Cycle-aware baselines | SPEC F-24, FLOWS I14 | `flow.I14` passes. Cycle data is absent from an export unless ticked |
| T-080 | Air and heat | SPEC F-26, FLOWS I16, PANEL R-29 | `flow.I16` passes. The request carries rounded coordinates and nothing else |
| T-081 | Drive backup | SPEC F-28, FLOWS I18 | `flow.I18` passes. Restore fails cleanly without the passphrase |
| T-082 | Models | SPEC 11.8, FLOWS H8 | `flow.H8` passes. With no model installed, no AI wording appears anywhere |
| T-083 | Personal weights | SPEC F-03 | Off by default. The Explain sheet names the weights in use |
| T-084 | iPhone build | SPEC 11.1 | The same e2e scripts pass on the simulator |
| T-107 | Heart rate strap | SPEC F-42, FLOWS K13, PANEL R-35 | `flow.K13` passes on a simulated device. A minute with both sources uses the band (EC-43) |
| T-108 | Glucose | SPEC F-45, FLOWS K16, PANEL R-34 | `flow.K16` passes. No range, score or alert exists for glucose anywhere |

## Release

### T-120 Final acceptance
- **Read:** QA 3 and 4.
- **Build:** run every script and every guard. Fill `docs/evidence/`. Write `docs/RELEASE.md`: what was built, every deviation, every open VERIFY, every item waiting on the owner.
- **Done when:** the list in QA section 4 is fully ticked.
