# Deviations

One line per decision made under `spec/00_START.md` section 4: date, task, what the spec said or left open, what was done, and why.

- 2026-11-30, owner: the product is named **Nerve 2.0**, package `com.arthamjain.nerve2`, not Ojas / `app.ojas.mobile`. Strings say Nerve.
- 2026-11-30, T-008 (D-34): no Google Cloud OAuth client exists (HUMAN-01), so the Google Health API path is not built. Health Connect (D-34 path 3) is the source, the route the owner's first Nerve already used with the Fitbit Air. Strings that said "Connect Google Health" say "Connect Health Connect"; the stale line still says "Open Google Health to sync your Air", which is the app that syncs the band.
- 2026-11-30, D-03 and section 6: Drizzle and MMKV not used. Plain `expo-sqlite` with hand-written SQL (the listed fallback) and the `settings` table.
- 2026-11-30, D-25: small charts are drawn with `react-native-svg`, not Skia, so they render the same on the web build used for layout checks. The dial, its arcs and the sky wash use Skia and the shipped shaders.
- 2026-11-30, D-32: icons are drawn as SVG paths in `components/Icon.tsx` (the listed fallback), so no icon package can break the native build.
- 2026-11-30, T-005: `steps_minute` carries a `metres` column for distance (Health Connect reports distance per interval); `sleep_session.end_date`, `hr_minute.date` and the other `date` columns are stored so queries by civil date need no date maths in SQL. `vital_point` holds the nightly records before they are reduced into `nightly`. `routine` and `session_draft` hold strength routines and an open session.
- 2026-11-30, T-016: sleep debt sums only the nights that have both a recorded sleep and a stored need. Counting a band-off night as zero sleep would add 90 minutes of need after every night the band was charging.
- 2026-11-30, T-017: waking coverage on an open day counts awake minutes up to the newest data, not up to the clock, because the band syncs in batches.
- 2026-11-30, C-01: on the Full dial the Load block sits above the canvas and the Sleep block below it, instead of over the corners of the canvas as in image 1, so no text can sit on an arc at any screen width (owner asked for no overlapping text).
- 2026-11-30, T-006: the demo's sample day is fixed at 1:15 pm; the demo writes its points with its own clock so they pass the V-12 check when opened earlier in the day.
- 2026-11-30, scope: Phase 5B features food log, barcode lookup, structured workouts, plan builder, muscle board, widgets, doctor report and the 3D seal shader are not built in this pass. Their engine functions exist and pass their vectors. Seals are drawn as flat ink stamps (SH-03 fallback).

## Flow gaps

- B8: Swap moves to the next largest gap; there is no separate confirmation screen for Accept, since tapping the circle marks the action done.
- 30 Nov 2026, owner request: Today gains a fourth header size, "Scores", now the default: Readiness, Load and Sleep as three open 270° gauges in one row, each opening its detail (the reference apps' score-first layout, SPEC 2.3 rule 1). Own art: open arcs, never closed concentric rings (SPEC 3.3). Full, Compact and Bar stay in Edit Today.
- 30 Nov 2026, T-072 Vitality Age: SPEC 7.11 gives effect sizes but no reference values. References chosen: VO2 max 47 (men), 40 (women), 43.5 (unset) at age 20, minus 0.3 a year after; resting heart rate 60 bpm; sleep 7 to 9 h (below 7 h HR 1.12, above 9 h HR 1.30). The four "fit in Phase 5" inputs are left out until fitted. Pace compares with the same reading 30 days earlier.
