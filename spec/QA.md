# Acceptance: people, scripts and the pre-mortem

The app is finished when every script here passes on demo data and every guard in section 3 is in place. Scripts run as Maestro flows in `apps/mobile/e2e/`, named by their ID.

## 1. Who uses Ojas

Ojas is for people working to become very good at something. Each person below stands for a need the build must meet. The last column is the script that proves it.

| ID | Person | What they need from one minute a day | Must never happen | Script |
| --- | --- | --- | --- | --- |
| P-01 | Student, 19, exams in three weeks. Sleeps late, sits for hours | A bedtime to aim for. A nudge to move each hour. A quiet exam day | A lecture about sleep. Scores on the morning of the exam | QA-01, QA-09 |
| P-02 | Founder, 34. Travels twice a month, irregular days | An honest read of how run-down she is. Scores that survive time zones | A broken history after a flight. Guilt for a missed week | QA-02, QA-06 |
| P-03 | Junior doctor, 27, on rotating night shifts | Sleep counted whenever it happens. No morning assumptions | A main sleep ignored because it ended at 4 pm | QA-03 |
| P-04 | Club runner, 22, training for a half marathon | Load against a target. A build plan. Honest experiments | A claim that one thing caused another | QA-04 |
| P-05 | Sitar player, 41, concert on Saturday | Calm before the day. Nothing to react to | Any prompt or celebration before the concert | QA-09 |
| P-06 | Accountant, 52, returning to exercise, on a heart rate medicine | Movement goals that work without heart rate. Clear safety lines | A Load target pushing him harder. A diagnosis | QA-05 |
| P-07 | Teacher, 47, reads Hindi, uses large text | Everything readable in Hindi at 150% | Clipped numbers. English left untranslated on core screens | QA-07 |
| P-08 | Analyst, 30, trusts nothing she cannot check | Every number traceable to its inputs | Two screens showing different values for one metric | QA-08 |
| P-09 | Engineer, 26, lifts four days a week | A plan he did not have to design. Sets logged in a tap. To know which muscles are ready | A lost session when the app is killed. A lecture about form | QA-14 |
| P-10 | Law student, 23, wants enough protein and steadier meals | Quick logging. Her own goals. Indian home food she can add once | A weight goal. A countdown of what is "left". Red when she goes over | QA-13 |

## 2. Scripts

Each step states what must be true. "Demo" means the demo source with seed 42 on its last day.

**QA-01 The one-minute morning (FT-01, FT-02, FT-05).**
1. Cold start on demo. The dial reaches its final state in under 2 s (PF-03).
2. The reveal plays once: numeral 76 in `ready.high`, band line "high", guidance `guide.high` with 11 to 14.
3. Close and reopen. No reveal. Content fades in.
4. Today's one shows one action with Accept, Swap, Not today. Tap Accept. The row stays, the buttons leave.
5. Tap the tick circle. It fills, H-05 fires, and `daily_focus.state` is `done`.
6. Total taps from open to done: two.

**QA-02 A bad week (FT-03, FT-08, FT-13).**
1. Load the dev scenario `bad-week`: five days of low Readiness, no goals met, two days band off.
2. Today on day five uses the same layout and the same tone as day one. No string from COPY section 2 appears anywhere.
3. The day strip shows no pillars on band-off days, and `ready.low` appears nowhere except the Readiness numeral and its underline.
4. Today's one proposes a recovery action. Decline it. Nothing else appears in its place.
5. Open You > Week. It shows numbers against plan with no judgement words. Hold is one tap away.
6. Day six, a good day: no "welcome back", no recap of the gap. A comeback plan is offered once if the gap was 7 days or more.

**QA-03 Shift work (DF-02).**
1. Load the scenario `night-shift`: sleep 08:30 to 15:40 for five days.
2. Each of those sleeps is the main sleep of its date. Readiness exists for each date.
3. The Readiness notification time follows the end of sleep, not the morning.
4. The Tonight card proposes a bedtime from the user's own onset median, whatever the hour.

**QA-04 Training (FT-04, FT-09).**
1. On demo, open Load from the dial. The numeral travels to the header (M-09). First frame within 100 ms.
2. Heart rate chart ends at 1:15 pm with no hours drawn after it. Zone bars sum to the Zone minutes on Day goals.
3. Open the Explain sheet. Inputs, formula in words, accuracy line, engine version and `safety.wellness` are present.
4. Start "Build for a date" eight weeks out. The plan reads 432, 467, 504, 403, 544, 588, 412, 294 from a 400 start.
5. Open an ended experiment. The verdict is one of the three fixed phrases and the caveat line is present.

**QA-05 Heart switch and safety.**
1. Turn on "heart medication or a heart rhythm condition" in Profile.
2. Load target suggestions are gone. The notice about heart rate based scores is on Readiness and Load.
3. A 30-minute brisk walk in the scenario `brisk-walk` fills Zone with the words "counted by pace".
4. In the journal, switch on chest pain with the network off. `safety.care` appears at once.
5. Log blood pressure 182 over 96. `safety.bp` appears. No score changes.

**QA-06 Travel and time.**
1. Load the scenario `trip`: a 5.5-hour shift on day 3.
2. Every date has exactly one row in `day_score` per key. No date is missing or doubled.
3. Travel mode turned on by itself. Vitals notices are held for two days.
4. Set the phone clock back one day. No reveal plays and no seal is awarded until the next sync (ERR-16).

**QA-07 Hindi and large text.**
1. Set the language to Hindi and text size to 150%.
2. Today, Readiness, Sleep and Day goals show no English except the product terms in VO-11.
3. No numeral, label or button is clipped. The tile grid is one column. The Compact dial stacks.
4. Turn on the screen reader. The dial reads as one sentence (C-01). Every chart offers "See the data".

**QA-08 One number, one value.**
1. For Readiness, Load, sleep duration, Burn, Zone and Hours: read the value on Today, on its detail screen, in the Explain sheet, in the export file and in the widget snapshot. All are equal.
2. Recompute the last 30 days from the dev menu. `day_score` is byte-identical afterwards.
3. Sync the same fixture pages twice, then in reverse order. Table row counts and a checksum of `day_score` do not change.
4. Turn on airplane mode. Every screen still opens from stored data.
5. A proxy log of one full session shows Google hosts only.

**QA-09 Big day.**
1. Load the scenario `big-day`: a Big day tomorrow with a start time of 10:00.
2. Today, the day before: Today's one is a sleep action, the Tonight lines are on, and the top of the Load target is under 14.
3. On the day: Today shows `guide.bigday` and no score anywhere, including the widget. No goal notification is sent before 10:00.
4. Tap Show my numbers. The numbers appear and stay for the rest of the day.
5. The next day: a day note with the label exists, and the week recap names the day.

**QA-10 Make it mine (FT-11).**
1. Long-press a card on Today. Edit mode opens.
2. Remove the Daily three, add two tiles, move Tonight to the top, set the dial to Full. Tap Done.
3. Force-stop the app. Reopen. The layout is identical.
4. Export, delete all data, import. The layout is identical and no celebration replays.
5. "Restore previous layout" returns the layout from before step 2.

**QA-11 Failures are calm.**
1. Scenario `expired-token`: the banner `banner.signin` shows, all data stays, and Sign in starts FLOWS H3.
2. Scenario `429`: the sync waits and finishes with no message.
3. Scenario `partial-day`: Load and Zone carry "partial" and the day is not counted as missed.
4. Throw inside one Today block from the dev menu. Only that block shows `state.blockerror`.
5. Fill the disk in the scenario `disk-full`. One message, `error.storage`. No data is lost.

**QA-13 A day of food (R-31, R-32).**
1. First tap on Food opens the intro with `safety.foodcare`. Turn it on with lookup off.
2. Create "Dal" as My food with per-100 g values. Log 180 g at lunch. Log two more entries by quick add.
3. The Food day shows the entries, the nutrient bars and a score. No screen shows energy "left", and no bar turns red past a goal.
4. Try to set the energy goal 100 under the floor. It is refused with `food.goal.floor`.
5. A proxy log of the whole script shows no request to any food host.
6. Set the profile age to 16. Every energy number is gone from the food screens, tile and widget, and the score still shows.
7. Turn the food log off. Tiles and cards leave Today. Turn it on. The entries are back.

**QA-14 A strength session (F-37, F-38, F-40).**
1. Build a plan: 3 days, dumbbells, 45 minutes. Full body A reads goblet squat, dumbbell bench press, one-arm dumbbell row, dumbbell Romanian deadlift, plank, dumbbell lateral raise.
2. Accept. Start Full body A. Tick three sets, typing 22.5 kg for one of them.
3. Force-stop the app. Reopen. The session offers to resume with three sets ticked.
4. Open the plate calculator for 82.5 kg on a 20 kg bar. It reads 25 + 5 + 1.25 a side.
5. Finish with effort 7 and reflection 4. The day's Load rises by the strength add-on. The Muscle board shows the trained groups below 100 and the rest untouched.
6. Start the same routine again. Last time's weights show in grey, 22.5 kg among them.

**QA-15 An interval run (F-41).**
1. Build 6 repeats of 3 minutes with 90-second recoveries, a 10-minute warm-up and a 5-minute cool-down. The total reads 40 min 30 s.
2. Start it on the replayed GPS fixture with voice on. Each step change gives H-11 and one spoken line.
3. The ongoing notification shows the timer. Tapping it returns to the workout.
4. Stand still in the fixture for 6 seconds. The workout pauses. Move. It resumes.
5. Force-stop the app mid-run. Reopen. The same workout continues from its true elapsed time.
6. Finish. The workout is saved with its track, waits for heart rate, and scores when the Air's minutes land.

**QA-12 Five-second test.** Show Today on demo for 5 seconds to someone who has not seen it. They can say the Readiness band, whether Load is under or in its range, and roughly how long the sleep was. Record the answer in `docs/evidence/`. This is HUMAN-03 and never blocks.

## 3. Pre-mortem: how this build goes wrong, and the guard for each

Written from the analyst's chair. Each guard is a thing in the repository, not an intention.

| ID | Failure | Guard | Proof |
| --- | --- | --- | --- |
| PM-01 | Two screens show different values for one metric | D-07: every number is read from `day_score`. Formatting in one module | QA-08 step 1 |
| PM-02 | Rounding differs between the number and its band | EN-03, EN-05, EN-06 | Vectors `readiness_band`, EC-28 |
| PM-03 | Floating point drift (0.7 × 450) | EN-04 | Vectors `comeback`, `event_plan`, `round` |
| PM-04 | Days shift after travel or a clock change | DF-01, D-09, one time module | INV-13, EC-10 to EC-12, QA-06 |
| PM-05 | Duplicated rows after a retried sync | ST-01, ST-02, page transactions | INV-09, INV-10 |
| PM-06 | A celebration plays twice, or late | Unique keys on `goal_event` and `seal_award`. `celebration_queue` | FLOWS C1 and F2 tests |
| PM-07 | Motion stutters because it runs through React | MB-01. A lint rule bans `useState` and `setState` in `components/canvas/` | PF-01 capture |
| PM-08 | Hard-coded colours, sizes and strings creep in | `lint-tokens.mjs`, `lint-strings.mjs` in `npm run check` | The check fails on a planted violation in its own test |
| PM-09 | The API's field names were guessed | The adapter is the only file that knows them. Recorded fixtures. `docs/VERIFY.md` | Adapter contract tests |
| PM-10 | A feature appears that no flow describes | R-23: every control carries `flowId`. A test lists all `flowId` values and fails on one that is not in FLOWS | `flow-coverage` test |
| PM-11 | A flow branch has no code | Each flow has `flow.<ID>` tests, one per exit | The coverage test counts exits per chart |
| PM-12 | Tests are edited to pass | `vectors.json` has a pinned SHA-256 in `scripts/check-vectors.mjs`. The reviewer checks the diff for changed expectations | `npm run check` |
| PM-13 | Placeholders and TODOs ship | `npm run check` greps for `TODO`, `FIXME`, `lorem`, `placeholder` and `.skip(` | The check |
| PM-14 | Context is lost between sessions | `docs/PROGRESS.md` protocol. One task per commit | The file after each task |
| PM-15 | Today slows down with 180 days of minute data | ST-03, PF-08. Screens read day-level tables. Minute tables are read for one day at a time | The query plan test |
| PM-16 | Screens do not update after a sync | ST-11: commits bump a table version and query hooks re-run | A test that syncs while Today is mounted |
| PM-17 | Foreground and background sync collide | ST-10 | EC-26 |
| PM-18 | A recompute removes a seal | INV-12. Awards are never deleted | Property test |
| PM-19 | Notifications pile up | NR-01 to NR-08, one sender function | The H2 flow test with a fake clock |
| PM-20 | An unplanned network call | One `fetch` wrapper with an allow-list. A test fails on any other host | QA-08 step 5 |
| PM-21 | Demo data mixes with real data | EC-35 | Its test |
| PM-22 | Layout breaks at large text or in Hindi | L-22, TY-07 | Snapshots at 100, 130 and 200%, in both languages |
| PM-23 | Contrast fails in the light theme | A script computes contrast for every text and surface pair in `horizon.json` | `npm run check` |
| PM-24 | A migration loses data | ST-08 | Upgrade tests |
| PM-25 | The code grows layers nobody asked for | The reviewer flags any abstraction with one caller and any option no flow uses | `/review` |
| PM-26 | A health line is reworded | Keys under `safety.` are compared in a test with their text in SPEC 14.2 and COPY sections 4 and 7 | `safety-copy` test |
| PM-27 | Weight leaks onto another screen | R-24. A test renders every screen on demo and searches for the weight value | `weight-scope` test |
| PM-28 | An insight overstates its evidence | E-42, E-43, VO-04. Fixed phrases only | Vectors `insight`, `experiment` |
| PM-29 | A crash in one score blanks the day | ERR-13, ERR-14 | Their tests |
| PM-30 | The build waits for the owner | 00_START sections 3.4 and 4 | `docs/HUMAN_TODO.md` exists and the build ran past it |
| PM-31 | Food numbers feed restriction | R-32: floor on the goal, no "left" counter, no red, no weight goal, numbers hidden under 18 | QA-13, and a string lint that bans "remaining" |
| PM-32 | A food request leaves the phone without consent | The food host is on the allow-list only while lookup is on | The T-095 test |
| PM-33 | Nutrient values are invented | Ojas ships none. Values come from the lookup, the user or a file the user imports | The T-094 check, and the reviewer |
| PM-34 | Energy is read as a measurement | Always shown with "estimate". Its Explain sheet says what it is. It feeds nothing | The T-093 test |
| PM-35 | A strap minute is counted on top of the band's | R-35, EC-43 | The T-107 test |
| PM-36 | A zone setting silently changes scores | E-72, EC-44 | The T-104 test |
| PM-37 | Colours drift: a new hue appears, or two colours grow too close | D-44, VC-01 to VC-07. `check-contrast.mjs` checks contrast and colour-blind separation | `npm run check` |
| PM-38 | A shader fails on a phone and the hero is blank | SH-02 compiles at start-up in development. SH-03 gives each a fallback | `/dev/kit` shows every fallback |
| PM-39 | A screen ships with no motion, or with motion nobody specified | VISUAL 5.3 lists the sheets for every screen. Sheets exist only in PARAMS_MOTION | The ten questions, at T-077 |

## 4. Before calling it finished

- [ ] `npm run check` and `npm run e2e` pass from a clean clone.
- [ ] QA-01 to QA-11 and QA-13 to QA-15 pass. QA-12 is recorded or listed in `docs/HUMAN_TODO.md`.
- [ ] Every flow built has its tests, and the flow coverage test passes: 88 flows through Phase 5B, and H8, I14, I16, I18, K13 and K16 if Phase 6 was built.
- [ ] All 211 vectors and all 18 invariants pass.
- [ ] Every screen passes the ten questions in VISUAL section 7, and all 50 motion sheets play on `/dev/motion`.
- [ ] Every row of section 3 has its proof in `docs/evidence/` or in the test output.
- [ ] `docs/DEVIATIONS.md`, `docs/VERIFY.md` and `docs/HUMAN_TODO.md` are current and each entry says what was done.
- [ ] A release build installs on a phone, opens with no network, and shows the demo.
