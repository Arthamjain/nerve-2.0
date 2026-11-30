# Engine, data and error parameters

SPEC Sections 7, 16 and 17 give the formulas. This file fixes every detail a formula leaves open: constants, rounding, validity, bad data, errors and edge cases. `packages/engine/test/vectors.json` holds 211 computed cases, 56 of them marked `5B` for the features in SPEC Section 17. The engine is correct when it reproduces all of them. `tools/ref_engine.py` is the arithmetic that produced them.

## 1. Rules for all engine code

| ID | Rule |
| --- | --- |
| EN-01 | Pure functions. Inputs in, outputs out. No store, network, clock, locale or global state. "Now" is always an argument |
| EN-02 | All constants live in `packages/engine/src/constants.ts` under the names in section 2. No number appears in a formula file except 0, 1 and 2 |
| EN-03 | Rounding is half away from zero, with a guard for binary error. Use only this function: `rhu(x, step = 1) = sign(x) × floor(abs(x / step) + 0.5 + 1e-9) × step`. Never `Math.round`, never `toFixed` |
| EN-04 | Percentages of whole numbers multiply first and divide after: `rhu(450 × 70 / 100, 10)`, never `0.7 × 450` |
| EN-05 | Compute with full precision. Round once, at the point the value is stored in `day_score`. The stored value is what every screen shows |
| EN-06 | A band or label is derived from the stored, rounded value. Readiness 66.5 stores as 67 and is high |
| EN-07 | A missing input gives `null`, never 0 and never `NaN`. Every function states what it returns when an input is null. A score that cannot be computed is stored as null with a `reason` |
| EN-08 | Any division guards its divisor. Maximum heart rate ≤ resting heart rate gives r = 0. A zero target gives 0% |
| EN-09 | Randomness comes only from `mulberry32(seed)` below. A permutation test seeds from the last date in its range written as the integer `yyyymmdd` |
| EN-10 | Every result carries `engine_version`. Changing any constant or formula raises the version and makes `recompute(range)` rewrite the affected days |
| EN-11 | Statistics: median of an even count is the mean of the middle two. Percentiles use linear interpolation between closest ranks. Spread = 1.4826 × median absolute deviation. Φ is the standard normal distribution function, accurate to 1e-7 or better |
| EN-12 | Arrays passed to the engine are sorted by time, oldest first, with no duplicates. The store guarantees it. The engine asserts it in development builds |

```ts
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Shuffle: for i from n-1 down to 1, j = floor(rnd() * (i + 1)), swap i and j.
// The pool is not reset between shuffles. p = (hits + 1) / (shuffles + 1).
```

## 2. Constants register

| ID | Name | Value | Used for |
| --- | --- | --- | --- |
| E-01 | `HRMAX_FORMULA` | 208 − 0.7 × age | Maximum heart rate when none is set or observed |
| E-02 | `HRMAX_LOOKBACK_DAYS` | 180 | Highest 1-minute mean that can replace the formula |
| E-03 | `INTENSITY_EDGES` | 0.30, 0.40, 0.60, 0.90 | Light, moderate, vigorous, near-maximal. Lower edge included |
| E-04 | `ZONE_EDGES` | 0.50, 0.60, 0.70, 0.80, 0.90 | Z1 to Z5. Lower edge included. Under 0.50 is no zone |
| E-05 | `BASELINE_NIGHTS` | 30 | Valid nights before today |
| E-06 | `SPREAD_FLOORS` | ln RMSSD 0.10, resting HR 2.0, respiratory rate 0.5, skin temperature 0.2 | Minimum spread in a z-score |
| E-07 | `Z_CLIP` | ±3 | Every z-score |
| E-08 | `READY_WEIGHTS` | 0.50, 0.20, 0.15, 0.10, 0.05 | HRV, resting HR, sleep, respiratory rate, temperature |
| E-09 | `READY_SHIFT`, `READY_GAIN` | 0.2, 0.9 | Readiness = clamp(rhu(100 × Φ(0.2 + 0.9 Z)), 1, 99) |
| E-10 | `READY_BANDS` | high ≥ 67, steady 34 to 66, low ≤ 33 | Band |
| E-11 | `CONFIDENCE_NIGHTS` | 7, 14 | Under 7 calibrating (no score). 7 to 13 provisional. 14 and over trusted |
| E-12 | `SLEEP_Z` | (performance − 0.85) / 0.12, clipped −3 to 1.25 | Sleep term |
| E-13 | `TEMP_Z` | −max(0, (abs(deviation) − 0.3) / 0.3), floor −3 | Temperature term |
| E-14 | `TRIMP_COEF` | male 0.64, 1.92. female 0.86, 1.67. not given 0.75, 1.795 | TRIMP per minute = r × a × e^(b × r) |
| E-15 | `R_FLOOR` | 0.30 | Minutes below it earn no TRIMP |
| E-16 | `LOAD_MAX`, `LOAD_K` | 21, 110 | Load = 21 × (1 − e^(−TRIMP / 110)), stored to one decimal |
| E-17 | `LOAD_BANDS` | light < 10, moderate < 14, high < 18, max ≥ 18 | Band from the stored value |
| E-18 | `STRENGTH_K` | 0.17 | Added TRIMP = max(0, 0.17 × effort × minutes − heart rate TRIMP of the session) |
| E-19 | `TARGET_OFFSETS` | high +1 to +4. steady −2 to +1. low −6 to −2 | Around the base |
| E-20 | `TARGET_BASE` | Median stored Load of the last 28 days. 10 when fewer than 10 days exist | Base |
| E-21 | `TARGET_CLAMP`, `TARGET_MIN_WIDTH` | 3 to 19. Width at least 2: at the bottom raise the top, elsewhere lower the bottom | Range, stored as whole numbers |
| E-22 | `BALANCE_LAMBDA` | 0.25 and 0.069 | 7-day and 28-day averages of daily TRIMP |
| E-23 | `BALANCE_WINDOW` | Last 120 days, seeded with the first day's value. Needs 28 days. Null when the 28-day average is 0 | Training balance |
| E-24 | `BALANCE_CLASSES` | < 0.6, < 0.8, ≤ 1.3, ≤ 1.5, above | well below, below, steady, above, well above |
| E-25 | `BALANCE_TARGET_CUT` | Over 1.5 lowers both ends of the Load target by 2 | Load target |
| E-26 | `SLEEP_BASE` | 465 minutes. 450 from age 65. 540 under 18. User can set 360 to 600 | Sleep need |
| E-27 | `DEBT_SHARE`, `DEBT_CAP` | 0.25, 90 minutes | Debt add-on from the last 7 nights |
| E-28 | `LOAD_ADD` | 0, 10, 20, 30 minutes at Load < 10, < 14, < 18, ≥ 18 | Sleep need |
| E-29 | `NAP_CREDIT_CAP` | 60 minutes | Sleep need |
| E-30 | `NEED_LIMITS` | base − 60 to base + 120, stored as whole minutes | Sleep need |
| E-31 | `SLEEP_SCORE` | 50 duration, 30 consistency (full within 30 minutes of the 13-night median onset, 0 at 150), 20 continuity (efficiency 0.75 to 0.90) | Sleep score |
| E-32 | `SLEEP_LABELS` | poor < 50, fair < 70, good < 85, great ≥ 85 | Label |
| E-33 | `SRI` | −100 + 200 × share of 1-minute epochs in the same state 24 hours apart, over the last 7 days. Needs 5 days | Regularity |
| E-34 | `BURN_TARGET` | Median active kcal of the last 30 valid days, to the nearest 10, at least 200. 400 until 7 valid days exist | Burn |
| E-35 | `ZONE_TARGET`, `ZONE_R` | 30 minutes. r ≥ 0.40 | Zone |
| E-36 | `HOURS_TARGET`, `HOUR_STEPS` | 12 hours. 250 steps in the clock hour | Hours |
| E-37 | `STRESS` | 5-minute windows, under 30 steps in the window and the one before, awake, outside workouts. Score = 3 × clamp((p − 0.5) / 0.45, 0, 1). Needs 50 reference windows in that part of the day | Stress |
| E-38 | `VITALS_RANGE` | Median ± 2 spreads. Two outliers on one night raise a notice | Vitals |
| E-39 | `VO2_FALLBACK` | 15.3 × maximum HR / resting HR | Cardio fitness, labelled estimate |
| E-40 | `HR_RECOVERY_S` | 60 | Heart rate at workout end minus 60 seconds later |
| E-41 | `GOMPERTZ`, `VITALITY_SHARE`, `VITALITY_CAP` | ln 2 / 8, 0.5, ±12 years | Vitality Age |
| E-42 | `INSIGHT` | 5 yes days and 5 no days in 90. Difference of means. 10,000 shuffles. Show at gap ≥ 3 and p < 0.10 | Journal insights |
| E-43 | `EXPERIMENT` | 14 days each side. 10 valid days each. Difference of medians ≥ one baseline spread, p < 0.10, kept on 70% of days | Experiments |
| E-44 | `TREND` | 90 days against 365. Under 180 days of history: 28 against 90. Steady within ±3% | Trends |
| E-45 | `MOMENTUM` | 100 × EWMA (λ 0.25) of the day score, against its 28-day EWMA. Over 1.05 building, under 0.95 easing | Momentum |
| E-46 | `ADAPTIVE` | 60th percentile of the last 9 valid days, within ±10% of the current target, to the nearest 10 for Burn. Zone ±2 within 15 to 45. Hours 8 to 14 | Monday proposals |
| E-47 | `CONSISTENT_WEEK` | 5 of 7 days met. Paused days leave the count | Consistency |
| E-48 | `COVERAGE_PARTIAL` | Waking coverage under 60% | Partial day |
| E-49 | `SIT` | 10-minute windows under 50 steps | Longest sit |
| E-50 | `BRISK` | ≥ 100 steps a minute. Fast ≥ 130 | Brisk minutes |
| E-51 | `WEEK_MINUTES` | Minutes at r 0.40 to under 0.60, plus twice the minutes at r ≥ 0.60 | Week minutes |
| E-52 | `EVENT_PLAN` | Each build week = rhu(previous build week × 108 / 100). Every 4th week = 80% of the last build week. Second-last week 70% and last week 50% of the last build week | Build for a date |
| E-53 | `COMEBACK` | 70% then 85% of the usual week minutes, to the nearest 10 | Comeback plan |
| E-54 | `ONE_REP` | weight × (1 + reps / 30), for 10 reps or fewer, whole kg | Strength |
| E-55 | `NAP` | Under 180 minutes, starting 10:00 to 19:00, at least 60 minutes from the main sleep | Naps |
| E-56 | `TRAVEL_SHIFT_H` | 2 hours from the home zone | Travel mode |
| E-57 | `TODAYS_ONE` | Largest gap ≥ 10% among the open goals. The action covers half the gap | Today's one |
| E-58 | `ENERGY_START` | clamp(rhu(0.6 × Readiness + 40 × min(1, sleep performance)), 5, 100). With no Readiness: rhu(85 × min(1, performance)), same clamp. With no main sleep: null, reason `no_sleep` | Energy |
| E-59 | `ENERGY_DRAIN` | 0.035 per awake minute. 0.25 per unit of TRIMP. 0.015 × the stress score for each scored still minute | Energy |
| E-60 | `ENERGY_GAIN` | 0.12 per nap minute, at most 90 nap minutes a day. 0.10 per Breathe minute | Energy |
| E-61 | `ENERGY_LIMITS`, `ENERGY_SLOT` | 5 to 100. One stored whole number per 15-minute slot, from the end of the main sleep to the newest data | Energy |
| E-62 | `RESTING_NEED` | 10 × kg + 6.25 × cm − 5 × age + s, where s is 5 (male), −161 (female), −78 (not given). Floor = rhu(that, 10) | Food |
| E-63 | `ENERGY_GOAL` | max(floor, rhu(median total energy of the last 14 valid days, 50)). With under 7 such days: rhu(resting need × 14 / 10, 50) | Food |
| E-64 | `FOOD_GOALS` | Protein 0.8 g per kg (1.6 while a strength Focus runs). Fibre 25 g. Plants 400 g. Saturated fat limit = energy goal × 10 / 100 / 9 g. Sodium limit 2,000 mg | Food |
| E-65 | `NUTRITION_SCORE` | Parts 25, 20, 15, 15, 12.5, 12.5 as in SPEC F-35, summed then rounded. Needs 2 entries and logged energy × 2 ≥ floor, else null with reason `not_enough_logged`. With energy hidden: rhu(the other five × 100 / 75). While the day is still open (before E-74's time), the energy part is 25 unless intake already passes 110% of the goal | Food |
| E-66 | `ATWATER` | 4, 4 and 9 kcal per gram of protein, carbohydrate and fat | Macro split, quick add |
| E-67 | `PLATES` | Bar 20 kg. Plates 25, 20, 15, 10, 5, 2.5, 1.25 kg. Per side, largest first, never passing the target | Plate calculator |
| E-68 | `MUSCLE` | Effective sets = primary + 0.5 × secondary. Fatigue = min(2, old × 0.5^(hours ÷ 24) + min(1, sets ÷ 10)). Freshness = rhu(100 × (1 − min(1, fatigue))). fresh ≥ 80, recovering ≥ 40, worked below | Muscle board |
| E-69 | `AUTO_PAUSE` | Pause after 5 s under 0.5 m/s. Resume after 3 s over 1.0 m/s | Structured workouts |
| E-70 | `TRACK` | One stored GPS point every 5 s. Points with accuracy worse than 30 m are not stored | Tracks |
| E-71 | `PACER`, `ROUTE_GAP` | Pace = goal seconds ÷ goal km. Ahead = done km × pace − elapsed. Projected = elapsed + remaining km × (elapsed ÷ done km), null at 0 km. Gap = distance now − the past track's distance at the same elapsed time, by linear interpolation. Past the end of the past track, its final distance is used | Pacer, race |
| E-72 | `ZONE_METHODS` | `reserve` (E-04). `max`: the same five edges on heart rate ÷ maximum. `threshold`: 0.70, 0.85, 0.90, 0.95, 1.00 of the threshold heart rate. `custom`: five rising bpm limits. Charts only | Zone settings |
| E-73 | `GLUCOSE_UNIT` | mmol/L = mg/dL ÷ 18.016, to one decimal | Glucose |
| E-74 | `DAY_REVIEW_FROM` | 20:00, or 2 hours before the planned bedtime when that is earlier | Day review |
| E-75 | `PLAN_BUILDER` | Splits and slots in SPEC 17.6. 4 slots for 30 minutes, 6 for 45, all for 60. 3 sets of 8 to 12, rest 90 s. No exercise twice in a session | Plan by rules |

## 3. Definitions and the correction layer

| ID | Term | Definition |
| --- | --- | --- |
| DF-01 | Civil date of a point | The date of `utc_ms + offset_min × 60000` |
| DF-02 | Main sleep of a date | The longest sleep session that ends on that date and is not a nap by E-55. The hour does not matter, so a day sleeper is scored like anyone else. If a longer session ends later the same date, it becomes the main sleep and the date is recomputed |
| DF-03 | Valid night, for a metric | A main sleep of 180 minutes or more with that metric present and inside its range in section 4 |
| DF-04 | Valid day | Waking coverage ≥ 60% and not paused |
| DF-05 | Awake minute | A minute outside every sleep session |
| DF-06 | Waking coverage | Awake minutes with a heart rate row divided by all awake minutes of the date |
| DF-07 | Sleep onset | The start of the first stage that is not awake |
| DF-08 | Time asleep | Sum of light, deep and REM minutes |
| DF-09 | Efficiency | Time asleep divided by session length |
| DF-10 | Sleeping heart rate | Mean of `hr_minute.mean` over asleep minutes |

Correction layer, used when `spec/ANNEX.md` is absent. When it is present, its ADJ rules replace these.

| ID | Rule |
| --- | --- |
| ADJ-01 | Corrected time asleep = raw time asleep − 10 minutes, not below 0. Both values are stored |
| ADJ-05 | Blood oxygen is shown as a nightly average with the word "estimate". It never enters a score |
| ADJ-07 | Sleep sessions are upserted by Google's session id on every sync of the last 72 hours. A revised session triggers recompute of that date and the next |

## 4. Validation of incoming data

A value outside its range is dropped, counted in the sync log and never stored in a typed table. The raw payload keeps it.

| ID | Field | Accept | Else |
| --- | --- | --- | --- |
| V-01 | Heart rate sample | 25 to 240 bpm | Drop |
| V-02 | Resting heart rate | 25 to 130 bpm | Null for that night |
| V-03 | Nightly RMSSD | 3 to 300 ms | Null |
| V-04 | Respiratory rate | 4 to 40 a minute | Null |
| V-05 | Blood oxygen | 70 to 100% | Null |
| V-06 | Skin temperature deviation | −5 to +5 °C | Null |
| V-07 | Steps in a minute | 0 to 300 | Drop |
| V-08 | Active kcal in a minute | 0 to 40 | Drop |
| V-09 | Sleep session length | 15 minutes to 18 hours, end after start | Drop the session |
| V-10 | Sleep stage | Inside its session, end after start. Overlaps are cut at the later stage's start | Fix as stated |
| V-11 | Workout length | 1 minute to 24 hours | Drop |
| V-12 | Timestamp | From 1 January 2015 to now + 10 minutes | Drop |
| V-13 | Offset | −720 to +840 minutes. Missing: the phone's offset at sync time, flagged `offset_guessed` | Fix as stated |
| V-14 | VO2 max | 10 to 90 | Null |
| V-15 | Weight, height | 20 to 300 kg, 100 to 250 cm | Reject the entry with the form message |
| V-16 | Blood pressure entry | Systolic 60 to 260, diastolic 30 to 160, systolic above diastolic | Reject with the form message |
| V-17 | Number as a string | Parse with `Number`, accept only finite results. Integers over 2^53 are kept as strings and used only as keys | Drop the point |
| V-18 | Source of a heart rate point | Only points whose source is the band feed `hr_minute`. Phone and other watch points are stored raw and ignored | Ignore |
| V-19 | Unknown field or enum value | Ignore the field, keep the point, log once per type | Continue |
| V-20 | Duplicate point | Same type, start time and source: the later fetch replaces the earlier | Upsert |
| V-21 | Food values per 100 g | Energy 0 to 900 kcal. Protein, carbohydrate and fat each 0 to 100 g, together at most 100.5 g. Sodium 0 to 40,000 mg | A looked-up food counts as not found. A typed one marks the field |
| V-22 | Food amount | 1 to 5,000 g | Mark the field |
| V-23 | Energy goal | From the floor to 6,000 kcal | Refuse (FLOWS K3) |
| V-24 | Glucose reading | 20 to 600 mg/dL | Drop. A typed one marks the field |
| V-25 | Strap sample | 25 to 240 bpm | Drop |
| V-26 | GPS point | Accuracy 30 m or better. Speed at most 12 m/s on foot and 25 m/s cycling | Drop |
| V-27 | Strength set | Weight 0 to 500 kg. Reps 1 to 200. Seconds 1 to 3,600 for timed exercises | Mark the field |
| V-28 | Lab value | A finite number. Range low under high when both are given | Mark the field |

## 5. Store rules

| ID | Rule |
| --- | --- |
| ST-01 | Natural keys. `hr_minute`: (minute_utc). `steps_minute`, `energy_minute`: (minute_utc). `sleep_session`: (google_id) or the ULID for a hand-made one. `nightly`: (date). `workout`: (google_id) or ULID. `baseline`: (date, metric). `day_score`: (date, key). `goal_event`: (date, goal). `daily_focus`: (date). `sleep_plan`: (date). `seal_award`: (seal_id, period_key). `day_state`: (date). `journal_entry`: (date, behaviour_id). `day_note`: (date). `morning_feel`: (date). `big_day`: (date) |
| ST-02 | Every write is `INSERT … ON CONFLICT (key) DO UPDATE`, inside one transaction per sync page or per user action |
| ST-03 | Indexes: every table with a `date` or `minute_utc` column has an index on it. `workout(start_utc)`, `sleep_session(end_utc)`, `notification_log(sent_utc)`, `seal_award(earned_utc)` |
| ST-04 | A user edit never overwrites Google's value. It is stored in `*_user` columns and wins at read time. Delete is a `deleted_utc` mark |
| ST-05 | `recompute(from, to)` is the only writer of `day_score`, `baseline`, `sleep_plan` and `day_state`. It runs after a sync commit, a profile change, an edit and an engine version change |
| ST-06 | Recompute order for one date: validate, corrections, baselines, sleep, Load, Readiness, Load target, daily three, extras, behaviour metrics, seals. Then the next date, because it reads this one |
| ST-07 | Screens read through typed query functions in `packages/store/queries`. No screen writes SQL |
| ST-08 | Migrations only add. A migration that must change a column copies the table. Each has a test that upgrades a database from every earlier version with data in it |
| ST-09 | Export writes every table. Import validates the schema version, runs in one transaction, and leaves the old data untouched on any failure |
| ST-11 | Every commit raises a version counter for each table it wrote. Query hooks name the tables they read and run again when one of those counters changes. Use Drizzle's live queries where they cover the case |
| ST-10 | The database is opened once. Writes are queued through one connection so two syncs cannot interleave. A second sync request while one runs joins the running one |
| ST-12 | Keys for the version 5 tables are in SPEC 17.5. `food_item.barcode` is unique among rows with source `off` |
| ST-13 | A `food_log` row carries its own copy of the nutrients for the amount eaten. Editing or deleting a food never changes a past entry |
| ST-14 | `energy_point`, `muscle_state` and the `day_score` keys `energy`, `nutrition` and `net_energy` are written only by `recompute` |
| ST-15 | `workout_track` and `hr_strap` are written in batches of 12 points or fewer, so a killed app loses at most one minute |

## 6. Errors

Each row is one case in the adapter's tests. "State" is from SPEC 8.3. Strings are COPY keys.

| ID | Failure | What the code does | State and string |
| --- | --- | --- | --- |
| ERR-01 | No network | Skip the sync. Keep stored data. Retry on the next open or background run | Offline, `state.offline` |
| ERR-02 | Timeout after 20 s | Retry once after 2 s, then treat as ERR-01 | Offline |
| ERR-03 | 401, or the refresh fails | Try one silent refresh. If it fails, stop syncing and keep all data | Error, `banner.signin` with the Sign in button (FLOWS H3) |
| ERR-04 | 403 on one data type | Mark that type `denied` in `sync_cursor`. Continue with the others. Features that need it show their no-data state | Per card, `state.nopermission` |
| ERR-05 | 400 on a filter | Log the request. Do not retry. Mark the type `adapter_error`. Continue with the others | Data health shows the type as failing |
| ERR-06 | 404 for a type | Treat as "this account has no such data". Stop asking for 24 hours | No-data state |
| ERR-07 | 429 | Wait for `Retry-After`, or 30 s if absent. At most three waits in one sync | None unless the sync then fails |
| ERR-08 | 5xx | Back off 1, 2, 4, 8 s. Then end the sync as failed | Stale after 6 hours |
| ERR-09 | Response is not valid JSON, or a page lacks the expected list | Discard the page. Do not move the cursor. Log it | None |
| ERR-10 | Sync interrupted (app killed, page fails midway) | Each page is its own transaction and moves the cursor only on commit, so the next run continues | None |
| ERR-11 | Database write fails or the disk is full | Roll back. Stop the sync. Show one message | Error, `error.storage` |
| ERR-12 | Database fails its integrity check on open | Rename the file, start a new one, offer Import and re-sync | Error, `error.database` |
| ERR-13 | A score throws | Catch at the recompute boundary. Store null with reason `engine_error`. Other scores still compute | The card shows `state.nodata` |
| ERR-14 | A render error in one block | A boundary around every Today block shows `state.blockerror` in that block only | Per block |
| ERR-15 | Permission refused (notifications, location) | Remember the answer. Do not ask again. The feature shows how to turn it on | Per feature |
| ERR-16 | Clock looks wrong: the phone's time is more than 10 minutes behind the newest stored point | Do not start the daily reveal or award seals until a sync confirms the time | None |
| ERR-17 | Background task not allowed by the system | Sync on open only. Data health says background sync is off | Data health |
| ERR-18 | Export, import, share or print fails | Keep the user on the screen with the message and Try again | `error.action` |
| ERR-19 | Food lookup fails: offline, 8 s timeout, 429, 5xx or a reply that is not JSON | No retry loop. Search shows stored foods. A barcode offers My food with the code kept | `food.lookup.off` or `food.notfound` |
| ERR-20 | Strap connection lost | Keep the workout running. Try to reconnect every 5 s. The reading is a dash meanwhile | None |
| ERR-21 | GPS fix lost during a workout | Keep the timer. Hold the distance. Leave a gap in the track. Pacer and route gap show a dash | None |
| ERR-22 | Phone calendar write or delete fails | The plan stays in Ojas. Say so once | `error.action` |
| ERR-23 | No clock app accepts the alarm | The Set alarm button is not shown | None |

No raw error text, code or stack reaches a screen. Every failure writes one line to the sync log: time, type, status and message. The sync log is a file, `sync.log`, in the app's private storage: one JSON object per line, trimmed to 30 days at the start of each sync. It is not a table, and it never holds a reading.

## 7. Edge cases

Each row is a test, named `edge.EC-xx`.

| ID | Case | Expected |
| --- | --- | --- |
| EC-01 | Sleep crosses midnight | Belongs to the date it ends on (DF-02). The daily three of both dates are unaffected |
| EC-02 | Two long sleeps end on one date | The longer is the main sleep. The other is a nap only if it meets E-55, else it is stored and ignored for scores |
| EC-03 | No sleep recorded | Readiness, sleep score and sleep need are null with reason `no_sleep`. The daily three still run. The Tonight card uses the base need |
| EC-04 | Sleep under 180 minutes | Shown, with sleep score. Not a valid night for baselines. Readiness is computed only if HRV and resting heart rate exist |
| EC-05 | HRV missing, resting heart rate present | Readiness null with reason `no_hrv`. The card says so |
| EC-06 | Fewer than 7 valid nights | Calibrating. No Readiness, no Load target. Dial shows the night count |
| EC-07 | All baseline values equal | Spread 0, so the floor is used |
| EC-08 | Band off all day | `day_state` = band not worn. No goal counts as missed. No pillars on the day strip |
| EC-09 | Band on for part of the day | Partial by E-48. Load and Zone carry the word "partial" |
| EC-10 | Day with a time zone change | One row per civil date by DF-01. The date may be 20 to 28 hours long. Hours target stays 12 |
| EC-11 | Daylight saving change | Same as EC-10. Minutes are stored in UTC, so none repeat or vanish |
| EC-12 | Phone clock changed by hand | ERR-16 |
| EC-13 | A sync at 23:59 that ends at 00:01 | Each point lands on its own date. Goal checks run for both dates. A goal reached yesterday and seen today is queued, not celebrated late with a notification |
| EC-14 | Google revises last night's sleep at noon | ADJ-07. Scores change. The dial glides to the new value. A note "Updated 12:05 pm" shows on the sleep card for that day. No second reveal |
| EC-15 | A revision lowers a total below a goal already celebrated | The `goal_event` and any seal stay. The pillar shows the true value |
| EC-16 | A workout arrives with no heart rate | Stored. Load reads "Waiting for heart rate" until minutes exist, then recompute |
| EC-17 | A workout logged by hand overlaps a detected one | Offer to merge. Until answered, only the detected one earns TRIMP |
| EC-18 | Workout spanning midnight | TRIMP goes to each date by minute. The workout row belongs to its start date |
| EC-19 | Maximum heart rate at or below resting | r = 0 for every minute. Profile shows a message asking for a correction |
| EC-20 | Profile sex or birth date changed | Recompute everything from the first day. Seals already earned stay |
| EC-21 | Target changed during the day | Applies from the next date. Today keeps the target it started with |
| EC-22 | A goal met, then the day is paused | The `goal_event` stays. The day leaves streak and average counts |
| EC-23 | First day of use, synced at 3 pm | Totals count from midnight if the backfill has them. The day is valid only if coverage passes E-48 |
| EC-24 | 180 days of backfill | Baselines and scores are built oldest first. No celebration plays for past days. Seals earned in the past are awarded silently with their true dates |
| EC-25 | Reinstall and import | Layout, settings, seals and history return. No celebration replays |
| EC-26 | Two syncs requested at once | ST-10 |
| EC-27 | Leap day, year end, week 53 | Date maths passes for 29 February 2028 and for ISO week 53 of 2026 |
| EC-28 | Value exactly on a band edge | Lower edge belongs to the higher band (E-10, E-17, E-32). Tested at 33, 34, 66, 67 and at Load 10.0, 14.0, 18.0 |
| EC-29 | Progress over 100% | Keeps counting. 200% and over shows "2×". Shown percent stops at 999 |
| EC-30 | Very long text or large numbers | Steps to 99,999 and kcal to 9,999 fit their tiles at 130% text size |
| EC-31 | Age under 18 or birth date missing | D-20. Missing birth date: onboarding does not finish without it |
| EC-32 | Cycle tracking on | Baselines follow FLOWS I14. With it off, no cycle data is read anywhere |
| EC-33 | Notification due during quiet hours or a Big day | Dropped, not delayed, except a sync problem notice, which waits until morning |
| EC-34 | App opened with no data at all and no sign-in | Onboarding. If skipped: Today in its empty state with Connect and Try the demo |
| EC-35 | Demo source on, then real sign-in | Demo data is deleted in one transaction before the first real sync. The user confirms first |
| EC-36 | A food entry is added, edited or deleted for a past date | Recompute that date only |
| EC-37 | A stored food's values are edited | Past entries keep their copied values (ST-13) |
| EC-38 | Food log switched off | `nutrition` and `net_energy` are null with reason `food_off`. Food tiles, cards and widgets hide. Entries stay stored |
| EC-39 | Quick add where energy and macros disagree by more than 20% (E-66) | Saved as typed. The entry shows a small "energy and macros differ" mark. Nothing is blocked |
| EC-40 | App killed during a strength session | The draft resumes with every ticked set (FLOWS K8) |
| EC-41 | A routine is edited while a session from it is open | The open session keeps its own copy |
| EC-42 | Two workouts of one kind on a date with one plan | The first links. The second stays unlinked |
| EC-43 | Strap and band both have a minute | The band's minute is used. The strap's is kept in `hr_strap` only (R-35) |
| EC-44 | Zone method changed | `day_score` is byte-identical. Zone charts and time in zone are computed at read time from `hr_minute` |
| EC-45 | Energy on a day with no Readiness yet | The performance-only start in E-58 |
| EC-46 | Under 18, or Pregnancy mode, with the food log on | No energy number on any food screen, widget or export preview. Score by the hidden-energy rule in E-65 |
| EC-47 | A plan's day passes with no workout | The plan stays, marked "planned". No notification, no other word |
| EC-48 | A looked-up food has no energy value | Treated as not found (FLOWS K2) |

## 8. Invariants and demo data

Property tests (fast-check, 1,000 runs each):

| ID | Invariant |
| --- | --- |
| INV-01 | Readiness is a whole number from 1 to 99 whenever it is not null |
| INV-02 | Readiness never falls when HRV rises with all else fixed, and never rises when resting heart rate rises |
| INV-03 | Load is from 0 to 21 and never falls when a minute of work is added |
| INV-04 | The Load target satisfies 3 ≤ low < high ≤ 19 and high − low ≥ 2 |
| INV-05 | Sleep need stays from base − 60 to base + 120 |
| INV-06 | Sleep score is from 0 to 100 and equals the sum of its three parts after rounding |
| INV-07 | The same inputs give the same outputs, bit for bit, on repeated calls |
| INV-08 | Recomputing a date twice leaves the store unchanged |
| INV-09 | Syncing the same page twice leaves the store unchanged |
| INV-10 | Shuffling the arrival order of pages gives the same final store |
| INV-11 | The band stored always matches the value stored |
| INV-12 | A seal once awarded is present after any recompute |
| INV-13 | Every minute of a date belongs to exactly one date, for any offset sequence |
| INV-14 | No function returns `NaN` or an infinite value for any finite input |
| INV-15 | Energy is a whole number from 5 to 100 whenever it is not null, and no input to it changes any other stored score |
| INV-16 | The nutrition score is from 0 to 100 and equals its parts summed and rounded |
| INV-17 | The plate calculator never passes the target, and falls short by less than twice the smallest plate when the target is at least the bar |
| INV-18 | The plan builder gives the same routines for the same answers and never repeats an exercise inside a session |

Demo source (`packages/sources/demo`), seed 42, 180 days ending on the day it is opened:

- A 31-year-old woman, 62 kg, 166 cm, resting heart rate near 56, RMSSD near 48, maximum heart rate 186.
- A weekly rhythm: three runs, one strength session, one long walk, two easy days. Sleep onset near 23:10 on work nights and 00:20 on free nights.
- Events placed by day index from the end: a five-day illness (days 60 to 56) with raised resting heart rate, breathing rate and temperature. A trip with a 5.5-hour shift (days 100 to 93). Two days with the band off (41, 40). One 40% coverage day (22). A late sleep revision on day 9.
- The last day is fixed, not random, and matches the images. Its inputs, checked against the reference arithmetic: baselines of RMSSD 48 ms (spread 0.18 in ln units), resting heart rate 56 (spread 2.5), with breathing rate and temperature at baseline. Last night: RMSSD 55, resting heart rate 54, 7 h 10 min asleep before correction and 7 h 00 min after, against a need of 480 minutes (base 465 plus 15 from a 60-minute debt). The 28 days before have a median Load of 10.0. Today, up to 1:15 pm: a 25-minute run made of 3 minutes at r 0.35 and 22 minutes at r 0.685, plus 25 other minutes at r 0.33, 412 active kcal, and 7 clock hours with 250 steps or more.
- The main sleep ends at 6:40 am, and the morning holds 40 scored still minutes at stress 2.0.
- Those inputs must give: Energy 81 at waking and 52 at 1:15 pm, Readiness 76 (high), run Load 6.7, day Load 8.2, target 11 to 14, sleep performance 88%, Burn 412 of 520, Zone 22 of 30, Hours 7 of 12, day score 0.75. A test asserts each one.
- The food log is off in the demo. The scenarios `food-week`, `strength-plan` and `interval-run` add a week of entries from invented demo foods, a built plan with two finished sessions, and an interval run with a stored track.
- The generator writes raw points through the same adapter path as Google data, so validation, corrections and recompute all run on it.
