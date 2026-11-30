# Flows

## 0. How to read a flow

This tab defines 94 actions: 42 in groups A to H, 32 in groups I and J, added in version 3, and 20 in group K, added in version 5. Each has an ID, a purpose line, the tables it reads and writes, and a flowchart with every branch, including the failures. The charts are written in Mermaid, which is plain text: Claude Code reads the exact branches, and GitHub or any Markdown viewer draws them. A build that takes a path not drawn here is wrong.

### Rules every flow obeys

1. **Store first.** A screen draws from stored data and never waits on the network.
2. **One transaction per write,** keyed so that running it twice changes nothing (R-12).
3. **Every failure ends in a named state** from Spec 8.3, with one action the user can take.
4. **Commit, then animate.** An animation starts only after the data it shows is stored.
5. **No invented numbers.** A number on screen comes from `day_score` or a raw table. Nothing is estimated in the interface layer.
6. **Each flow has a test** named `flow.<ID>`.

Every chart in this tab has been run through the Mermaid 12.4.0 parser and through a structure lint that looks for dead ends, decisions with one exit and steps nothing leads to. All 94 pass. The lint found one fault in the first 42, a missing No exit in H8, now fixed. Phase 0 adds a build step that renders every chart in `FLOWS.md`. A chart that fails to parse is a defect in this document, to be fixed here before any code follows it. The index below covers groups A to H. Groups I and J, added in version 3, each open with their own list.

### Index

| Group | Flows |
| --- | --- |
| A. First run | A1 Onboarding, A2 Connect Google, A3 Backfill |
| B. Daily check | B1 Open the app, B2 Morning reveal, B3 See my heart rate, B4 Change day, B5 Pull to sync, B6 Open a score and its Explain sheet, B7 Edit sleep times, B8 Today's one, B9 Edit Today |
| C. Goals | C1 Goal reached, C2 Change targets, C3 Pause a day, C4 Weekly target proposal |
| D. Workouts | D1 Detected workout arrives, D2 Start a workout, D3 Add a past workout, D4 Strength session, D5 Share, D6 Delete a workout |
| E. Evening | E1 Bedtime plan, E2 Journal check-in, E3 Breathe |
| F. Seals | F1 Evaluate and award, F2 Celebrate, F3 View the collection |
| G. Long run | G1 Trend view, G2 Week recap and plan, G3 Vitality Age |
| H. System | H1 Sync, H2 Send a notification, H3 Sign-in expired, H4 Stale data and band not worn, H5 Data revised later, H6 Export, H7 Delete all data, H8 Models, H9 Widget refresh, H10 Remember layout and state, H11 Import |

## A. First run

### A1. Onboarding

Purpose: get from install to a useful Today in one sitting (R-20). Writes `profile`, `settings`, `goal`.

```mermaid
flowchart TD
  S(["App opened, no profile"]) --> W["Welcome: what Ojas does, in three lines"]
  W --> D{"Try the demo or set up?"}
  D -- Demo --> DM["Load the demo source, show the Demo badge"] --> T(["Today on demo data"])
  D -- "Set up" --> P["Profile: birth date, sex, height, weight, optional max heart rate"]
  P --> V{"Age 18 or over?"}
  V -- No --> LM["Limited mode: daily three and sleep duration only"] --> AN
  V -- Yes --> AN["Anchors: usual wake, lunch, end of work, bedtime"]
  AN --> G["Connect Google: flow A2"]
  G --> N["Ask notification permission, naming the three kinds"]
  N --> B["Backfill: flow A3"]
  B --> TG["Propose daily three targets from history. User edits"]
  TG --> T2(["Today"])
```

### A2. Connect Google

Purpose: read-only access with the user understanding what they grant. Writes tokens to the keystore and one `sync_cursor` row per data type.

```mermaid
flowchart TD
  S(["Connect Google tapped"]) --> E["Explain: read-only, three scopes, and the unverified-app warning they will see"]
  E --> O["Open Google sign-in"]
  O --> R{"Result"}
  R -- Cancelled --> C(["Back to the explain screen. Nothing stored"])
  R -- "Some scopes refused" --> PA["Say which data is missing and what will not work"] --> O
  R -- "All granted" --> TK["Store tokens in the keystore"]
  TK --> H{"Account has a Google Health profile with a paired band?"}
  H -- No --> NH(["Explain: pair the Air in Google Health first. Retry button"])
  H -- Yes --> OK(["Connected. Continue to backfill"])
```

### A3. Backfill

Purpose: fill history without blocking the user. Writes every raw table, `raw_payload`, `baseline`, `day_score`.

```mermaid
flowchart TD
  S(["Backfill starts"]) --> Q["Queue daily types, sleep and workouts for 180 days"]
  Q --> F["Fetch a page, archive it, map it, upsert"]
  F --> U["Update progress. Show the first numbers as they land"]
  U --> M{"More pages?"}
  M -- Yes --> F
  M -- No --> HR["Queue 28 days of heart rate in the background"]
  HR --> EN["Run the engine for every day that has data"]
  EN --> CAL{"Seven or more baseline nights?"}
  CAL -- Yes --> RD(["Scores visible"])
  CAL -- No --> CB(["Calibrating state: n of 7 nights"])
  F -- "429 or 5xx" --> BO["Back off as in Spec 5.4. Keep the cursor"] --> F
  F -- "401 twice" --> RA(["Sign-in expired: flow H3"])
  F -- Offline --> OF(["Pause. Resume by itself when online"])
```

## B. Daily check

### B1. Open the app

Purpose: the Check step. Today appears from stored data in under 2 seconds, then quietly updates. Reads `day_score`, `goal`, `celebration_queue`. Writes nothing until sync.

```mermaid
flowchart TD
  S(["App launched"]) --> L{"App lock on?"}
  L -- Yes --> BIO["Biometric prompt"] --> BF{"Passed?"}
  BF -- No --> LK(["Stay locked"])
  BF -- Yes --> RS
  L -- No --> RS["Read today's stored scores and goals"]
  RS --> DR["Draw Today from stored data"]
  DR --> CQ{"Celebration queued?"}
  CQ -- Yes --> PL["Play it: flow F2"] --> SY
  CQ -- No --> RV{"First open since today's Readiness was stored?"}
  RV -- Yes --> MR["Morning reveal: flow B2"] --> SY
  RV -- No --> SY["Start a sync: flow H1"]
  SY --> CH{"Any shown value changed?"}
  CH -- Yes --> GL["Glide old to new. Update the freshness chip"] --> ID(["Idle"])
  CH -- No --> ID
```

### B2. Morning reveal

Purpose: make the daily check a ritual, once. Reads `day_score`. Writes `settings.reveal_seen_date`.

```mermaid
flowchart TD
  S(["Reveal due"]) --> RM{"Reduced motion on?"}
  RM -- Yes --> FD["Fade to the final state in 150 ms"] --> MK
  RM -- No --> QM{"Quiet mode on?"}
  QM -- Yes --> QS["Show the guidance line only. No number"] --> MK
  QM -- No --> SEQ["Run the 2.3 s sequence: Spec 10.2"]
  SEQ --> TP{"User taps during it?"}
  TP -- Yes --> JP["Jump to the final state"] --> MK
  TP -- No --> MK["Mark the reveal seen for this date"]
  MK --> ONE(["Show Today's one: flow B8"])
```

### B3. See my heart rate

Purpose: answer "what has my heart done today" in two taps (R-07, R-18). Reads `hr_minute`, `hr_raw` for the last 3 days, `workout`. Writes nothing. The Air gives no live reading, so the newest stored point is shown with its time.

```mermaid
flowchart TD
  S(["User wants heart rate"]) --> T["Today"]
  T --> A{"Which path?"}
  A -- "Tap the Load arc" --> LD["Load detail"]
  A -- "My metrics row: Heart rate" --> LD
  LD --> HD{"Heart rate stored for this day?"}
  HD -- No --> NB(["Say whether the band was not worn or has not synced. Offer Sync"])
  HD -- Yes --> CH["Draw the day's chart from hr_minute, baseline first"]
  CH --> FR{"Newest point older than 6 h?"}
  FR -- Yes --> ST["Mark the gap on the chart. Show the stale chip"] --> SC
  FR -- No --> SC["User drags along the chart"]
  SC --> RO["Hairline follows the finger. Readout: time, bpm, zone. One tick per minute"]
  RO --> WK{"Finger inside a workout?"}
  WK -- Yes --> WD["Readout adds the workout name. A tap opens its detail"] --> RL
  WK -- No --> RL["Release: hairline fades. Readout returns to the day summary"]
  RL --> DT{"Tap See the data?"}
  DT -- Yes --> TB(["Minute table with CSV export"])
  DT -- No --> E(["Stay on Load detail"])
```

### B4. Change day

Purpose: compare today with other days without leaving home. Reads `day_score`. Writes nothing.

```mermaid
flowchart TD
  S(["Swipe sideways, or tap a day cell"]) --> DR["The dial morphs with the finger between the two days"]
  DR --> RL{"Released past halfway, or flicked?"}
  RL -- No --> BK(["Spring back to the current day"])
  RL -- Yes --> FU{"Target day in the future?"}
  FU -- Yes --> RB(["Rubber band. Stay on today"])
  FU -- No --> LD["Load that day's stored scores"]
  LD --> HV{"Scores exist?"}
  HV -- Yes --> SH(["Show the day. Every card follows. Selection tick"])
  HV -- No --> EM(["Empty day: nothing was recorded"])
```

### B5. Pull to sync

Purpose: let the user ask for fresh data and see the answer. Runs flow H1.

```mermaid
flowchart TD
  S(["Pull down on Today"]) --> TH{"Past the threshold?"}
  TH -- No --> RL(["The horizon springs back"])
  TH -- Yes --> ON{"Online?"}
  ON -- No --> OF(["Offline mark, light tap, no spinner"])
  ON -- Yes --> RN["Run sync. A band of light travels along the horizon"]
  RN --> RS{"Result"}
  RS -- "New data" --> GL(["Values glide. Chip updates. Tick"])
  RS -- "Nothing new" --> NN(["Chip says: checked just now"])
  RS -- Failed --> ER(["Error state with its one action"])
```

### B6. Open a score and its Explain sheet

Purpose: show why the number is what it is (rule 7). Reads `day_score.inputs`, `baseline`. Writes nothing.

```mermaid
flowchart TD
  S(["Tap the Readiness numeral"]) --> SE["The numeral travels to the detail header"]
  SE --> CF{"Confidence"}
  CF -- calibrating --> CL(["Show n of 7 nights and what unlocks"])
  CF -- "provisional or trusted" --> CT["Contributor rows from the stored inputs"]
  CT --> EX{"Tap How this is calculated?"}
  EX -- Yes --> SH["Sheet: inputs, baselines, formula in words, accuracy grade, sources, engine version"]
  SH --> CL2(["Close by drag or by tapping outside"])
  EX -- No --> TR(["Scroll on: trend chart with week, month, 6 months"])
```

### B7. Edit sleep times

Purpose: let the user correct a wrong night, since scores depend on it. Writes `sleep_session.user_start` and `user_end`, then `day_score`.

```mermaid
flowchart TD
  S(["Sleep detail: Edit"]) --> ED["Drag bed and wake time on the night strip"]
  ED --> VL{"Valid: wake after bed, under 16 h, no overlap with another session?"}
  VL -- No --> MS(["Say what is wrong. Keep the editor open"])
  VL -- Yes --> SV["Store as a user override beside Google's session"]
  SV --> RC["Recompute Sleep, need and Readiness for that day and the next"]
  RC --> SH(["Values glide. A small edited mark appears. Google's later re-pull never overwrites the override"])
```

### B8. Today's one

Purpose: the Choose step. One action, chosen by rule, accepted by the user (rules 2, 3, 4). Reads `day_score`, `goal`, 7-day averages. Writes `daily_focus`.

```mermaid
flowchart TD
  S(["Reveal ends, or first open of the day"]) --> PR["Engine proposes one action: Psychology 3.1"]
  PR --> U{"User choice"}
  U -- Accept --> AC["State accepted. Optional reminder at the anchor time"]
  U -- Swap --> NX{"Another gap of 10% or more?"}
  NX -- Yes --> PR2["Propose the next one"] --> U
  NX -- No --> HL["Offer hold or a 5% stretch"] --> U
  U -- "Not today" --> SK(["State skipped. No more prompts today"])
  U -- "No response" --> AC
  AC --> MN["Check the condition after each sync"]
  MN --> DN{"Condition met?"}
  DN -- Yes --> DM["State done. Day mark. One quiet tick"] --> E(["Card shows done"])
  DN -- "Day ended" --> MS(["State missed. Stored. Never shown as a failure"])
```

### B9. Edit Today

Purpose: the user decides which numbers sit on the first screen (rule 2, R-21). Reads the block catalogue and `home_layout`. Writes through flow H10.

```mermaid
flowchart TD
  S(["Long-press any card, or tap Edit beside My metrics"]) --> EM["Edit mode: each block shows a remove button and a drag handle. The tab bar hides"]
  EM --> A{"User action"}
  A -- "Drag a handle" --> RO["The block follows the finger. Others make room. A tick on drop"] --> SV
  A -- Remove --> PN{"Is it the Horizon dial?"}
  PN -- Yes --> NO["It cannot be removed. Offer the Bar size"] --> A
  PN -- No --> RM["The block leaves. An Undo bar shows for 6 seconds"] --> SV
  A -- Add --> AD["Pick a card or a metric tile from the catalogue"] --> SV
  A -- "Dial size" --> HS["Full, Compact or Bar. The dial morphs to the new size"] --> SV
  A -- Preset --> PR{"Replace the current layout?"}
  PR -- No --> A
  PR -- Yes --> AP["Apply the preset"] --> SV
  A -- "Restore previous" --> RP["Load the newest row of layout_history"] --> SV
  SV["Save at once: flow H10"] --> A
  A -- Done --> EX(["Leave edit mode. Today shows the new layout"])
```

## C. Goals

### C1. Goal reached

Purpose: the Do step's finish line. Mark it clearly once, then go quiet. Reads the day's totals, `goal`, `goal_pause`. Writes `goal_event`, one row per date and goal, so the moment can never play twice.

```mermaid
flowchart TD
  S(["A sync commits new totals"]) --> CK{"Did any goal cross 100% since the last check?"}
  CK -- No --> E0(["Pillars glide to their new height"])
  CK -- Yes --> PD{"Is the day paused?"}
  PD -- Yes --> E0
  PD -- No --> AL{"goal_event already exists for this date and goal?"}
  AL -- Yes --> E0
  AL -- No --> WR["Insert goal_event"]
  WR --> FG{"App in the foreground?"}
  FG -- Yes --> AN["Goal-reached moment on the pillar. Success haptic"] --> A3
  FG -- No --> NT{"Goal notifications on, and before 9 pm?"}
  NT -- Yes --> PN["One notification: Zone done. 30 minutes."] --> A3
  NT -- No --> QU["Queue the moment for the next open"] --> A3
  A3{"All three now met?"}
  A3 -- No --> E1(["Continue"])
  A3 -- Yes --> W3["All-three moment. Pillars rest in their finished state"]
  W3 --> SL(["Seal evaluation: flow F1"])
```

### C2. Change targets

Purpose: the user owns the goals (rule 2). Writes `goal`.

```mermaid
flowchart TD
  S(["Day goals: Change targets"]) --> ED["Edit by weekday, with the last 30 days shown beside each"]
  ED --> RG{"Inside the allowed range?"}
  RG -- No --> CL["Clamp, and say why"] --> ED
  RG -- Yes --> SV["Save. Applies from today"]
  SV --> TD{"Is today now over 100% only because the target fell?"}
  TD -- Yes --> NC(["Pillar shows full. No celebration"])
  TD -- No --> E(["Pillars rescale"])
```

### C3. Pause a day

Purpose: rest and illness without penalty (rule 5). Writes `goal_pause`.

```mermaid
flowchart TD
  S(["Pause today"]) --> RS["Optional reason: rest, unwell, travel, other"]
  RS --> SV["Store goal_pause for the date"]
  SV --> EF["Pillars show paused. Prompts stop. Streaks and Momentum skip the day"]
  EF --> UN{"Undone before midnight?"}
  UN -- Yes --> RV(["Pause removed. The day counts normally"])
  UN -- No --> E(["Day stays paused"])
```

### C4. Weekly target proposal

Purpose: keep targets within reach as the user changes (rule 3). Reads the last 9 days. Writes `target_proposal`, then `goal` on acceptance.

```mermaid
flowchart TD
  S(["Monday, first open"]) --> CP["Compute proposals: Psychology 3.4"]
  CP --> AN{"Any target would change?"}
  AN -- No --> E0(["No card"])
  AN -- Yes --> CD["Week card lists each change beside last week's numbers"]
  CD --> U{"Per target"}
  U -- Accept --> AP(["Apply from today"])
  U -- Decline --> KP(["Keep. Do not propose the same change for two weeks"])
  U -- Ignore --> EX(["Card expires Wednesday. Nothing changes"])
```

## D. Workouts

### D1. Detected workout arrives

Purpose: turn Google's session into a scored workout without duplicates (R-12, R-19). Writes `workout`, `day_score`.

```mermaid
flowchart TD
  S(["Sync returns an exercise session"]) --> DU{"Starts within 5 minutes of a stored workout?"}
  DU -- Yes --> MG["Merge: Google's times, the user's type, effort and notes"] --> HR
  DU -- No --> NW["Insert the workout"] --> HR
  HR{"Heart rate stored for its whole span?"}
  HR -- No --> WT(["State: waiting for heart rate. Re-check on each sync for 72 h"])
  HR -- Yes --> CLN["Clean the samples by the annex rules"]
  CLN --> SC["Compute TRIMP, Load, zone minutes, recovery heart rate"]
  SC --> DY["Recompute the day's Load"]
  DY --> SH(["Shown in Today's workouts and in Move"])
```

### D2. Start a workout

Purpose: record what the band cannot label, with phone GPS for distance. Writes `workout` with source `ojas`.

```mermaid
flowchart TD
  S(["Add button: Start workout"]) --> TY["Pick a type. Recent types first"]
  TY --> GP{"Outdoor type, and location allowed?"}
  GP -- No --> NG["Timer only. Say that distance is off"] --> FN
  GP -- Yes --> RN["Timer, distance and pace from phone GPS"] --> FN
  FN["Finish"] --> SH{"Shorter than 2 minutes?"}
  SH -- Yes --> DC(["Ask: discard or keep"])
  SH -- No --> SV["Save. State: waiting for heart rate"]
  SV --> EF["Ask effort 1 to 10. Skippable"]
  EF --> LT(["When heart rate lands, flow D1 merges and scores it"])
```

### D3. Add a past workout

Purpose: complete the record by hand. Writes `workout`.

```mermaid
flowchart TD
  S(["Add button: Add workout"]) --> FM["Type, start, end"]
  FM --> VL{"Overlaps a stored workout?"}
  VL -- Yes --> OV(["Offer to open the existing one"])
  VL -- No --> SV["Save, source ojas"]
  SV --> HR{"Heart rate stored for that span?"}
  HR -- Yes --> SC["Score it as in flow D1"] --> E(["Day's Load recomputed"])
  HR -- No --> EF["Ask effort 1 to 10"]
  EF --> ES["Estimate Load from effort times minutes. Mark it estimated"] --> E
```

### D4. Strength session

Purpose: count work that heart rate under-reads. Writes `workout`, `strength_set`, `record`.

```mermaid
flowchart TD
  S(["Add button: Strength session"]) --> RP{"Repeat the last session?"}
  RP -- Yes --> CP["Copy its exercises and sets as a draft"] --> LG
  RP -- No --> NW["Empty draft"] --> LG
  LG["Log sets: exercise, reps, weight"] --> AS["The draft saves after every set"]
  AS --> FN["Finish. Rate effort 1 to 10"]
  FN --> PR{"Does any set beat a stored record?"}
  PR -- Yes --> RC["Store the record. Quiet mark on the set"] --> LD
  PR -- No --> LD["Add the strength Load: Spec 7.3"]
  LD --> E(["Day's Load and weekly strength minutes update"])
```

### D5. Share

Purpose: let the user show an achievement if they want to. Used for workouts, seals, days and weeks. Writes nothing.

```mermaid
flowchart TD
  S(["Share tapped"]) --> RN["Render the card on the phone from stored values"]
  RN --> PV["Preview. Switches: hide heart rate, hide where the route starts and ends"]
  PV --> SH{"Share or save?"}
  SH -- Share --> SS(["System share sheet. Ojas keeps no copy"])
  SH -- Save --> PH{"Photo permission?"}
  PH -- No --> EX(["Explain, and offer share instead"])
  PH -- Yes --> SD(["Saved to photos"])
```

### D6. Delete a workout

Purpose: remove a wrong entry without touching Google's copy. Writes `workout`, `day_score`.

```mermaid
flowchart TD
  S(["Workout detail: Delete"]) --> CF{"Confirmed?"}
  CF -- No --> E0(["Nothing changes"])
  CF -- Yes --> SR{"Source"}
  SR -- ojas --> RM["Remove the row"] --> RC
  SR -- google --> HD["Mark it hidden. Google's copy stays in Google Health"] --> RC
  RC["Recompute the day's Load"] --> UN["Undo bar for 6 seconds"]
  UN --> E(["Done. Earned seals and day marks are unaffected"])
```

## E. Evening

### E1. Bedtime plan

Purpose: the Close step. Turn sleep need into a clock time the user can meet (R-02). Reads `day_score`, `profile`, last night's plan. Writes `sleep_plan`.

```mermaid
flowchart TD
  S(["6 pm, or the first open after it"]) --> ND["Compute tonight's sleep need: Spec 7.6"]
  ND --> WK["Wake time: the user's set wake time, else their usual one"]
  WK --> BT["Bedtime = wake time minus need"]
  BT --> ST{"More than 15 minutes earlier than last night's plan?"}
  ST -- Yes --> CP["Cap the shift at 15 minutes"] --> SH
  ST -- No --> SH["Tonight card shows the bedtime and the parts of the need"]
  SH --> RM{"Bedtime reminder on?"}
  RM -- Yes --> NT(["One notification 30 minutes before"])
  RM -- No --> E(["Card only"])
```

### E2. Journal check-in

Purpose: capture behaviours the band cannot sense, in under a minute. Writes `journal_entry`.

```mermaid
flowchart TD
  S(["Evening card, or add button: Journal"]) --> LS["Tracked behaviours as switches, grouped by day and night"]
  LS --> AN["Answer. Each answer saves at once"]
  AN --> FU{"Was it a yes with a follow-up?"}
  FU -- Yes --> AK["Ask the one follow-up: how much, or when"] --> DN
  FU -- No --> DN["Done row shows the week's seven ticks"]
  DN --> IN{"Does any behaviour now have 5 yes and 5 no in 90 days?"}
  IN -- Yes --> RI["Compute its insight: Spec 7.12. Show it only if it passes"] --> E(["Close"])
  IN -- No --> E
```

### E3. Breathe

Purpose: one response to a high-stress stretch. Writes `breathe_session`.

```mermaid
flowchart TD
  S(["Stress screen, or add button: Breathe"]) --> LN["Pick 1, 3 or 5 minutes"]
  LN --> RN["A disc rises for 4 s and sinks for 6 s. Soft haptic on each inhale"]
  RN --> EX{"Left early?"}
  EX -- Yes --> SV1["Save it if 30 s or more passed"] --> E(["Back. No judgement copy"])
  EX -- No --> SV2["Save the session"] --> E
```

## F. Seals

A seal has exactly one home at each stage, so nothing about it is left to guesswork.

| Stage | Where it lives | Detail |
| --- | --- | --- |
| Definition | Code, `seal_def` | id, rule function, title key, motif, colour token. Shipped with the app, versioned |
| Award | Table `seal_award` | id, seal\_id, period\_key, earned\_on, awarded\_at, evidence\_json, engine\_version, celebrated\_at. Unique on seal\_id plus period\_key |
| Pending celebration | Table `celebration_queue` | award\_id, queued\_at. Deleted once shown |
| Display | You tab, Seals | Earned first, newest first. Marked New for 7 days |
| Progress on locked seals | Table `seal_progress` | seal\_id, current, needed, updated\_at. A cache that can be rebuilt |
| Records | Table `record` | metric, value, date, workout\_id. Shown under Seals. A record is a fact, so it updates when beaten |
| Share image | Nowhere | Rendered on demand. Never stored |
| Export | The export zip | `seal_award.csv` and `record.csv` |

`period_key` makes an award impossible to duplicate: `once` for one-time seals, `2026-W48` for weekly ones, `2026-11` for monthly ones. `evidence_json` holds the exact values and dates that satisfied the rule. **An earned seal is never taken back,** even if Google later revises the data behind it.

### F1. Evaluate and award

Purpose: reward consistency and return (rule 8). Reads `day_score`, `goal_event`, `daily_focus`. Writes `seal_award`, `celebration_queue`, `seal_progress`.

```mermaid
flowchart TD
  S(["The engine finished scoring a day, or a goal_event was stored"]) --> EV["Run each seal rule on stored data"]
  EV --> MT{"Rule met?"}
  MT -- No --> PG["Update seal_progress"] --> E0(["End"])
  MT -- Yes --> EX{"Row exists for this seal_id and period_key?"}
  EX -- Yes --> E0
  EX -- No --> IN["Insert seal_award with its evidence"]
  IN --> CQ["Insert a celebration_queue row"]
  CQ --> FG{"App in the foreground, and nothing animating?"}
  FG -- Yes --> PL(["Play now: flow F2"])
  FG -- No --> NT{"Seal notifications on?"}
  NT -- Yes --> PN(["One notification: You earned a seal. No artwork"])
  NT -- No --> WQ(["Wait in the queue for the next open"])
```

### F2. Celebrate

Purpose: make earning a seal an event, once. Writes `seal_award.celebrated_at`, deletes the queue row.

```mermaid
flowchart TD
  S(["Foreground, and the queue has rows"]) --> OD["Take the oldest. At most two per app open"]
  OD --> RM{"Reduced motion?"}
  RM -- Yes --> ST["Show the seal still, with a 150 ms fade"] --> CT
  RM -- No --> AN["Seal press animation with a heavy haptic: Spec 10.3"] --> CT
  CT["Card below: title, what earned it, the evidence line"] --> U{"User action"}
  U -- "Tap anywhere" --> MK
  U -- Share --> SH["Flow D5"] --> MK
  MK["Set celebrated_at. Delete the queue row"] --> GO(["The seal sits first in You, Seals"])
```

### F3. View the collection

Purpose: a lasting record the user can handle. Reads `seal_award`, `seal_progress`, `record`.

```mermaid
flowchart TD
  S(["You tab: Seals"]) --> GR["Grid: earned by date, then locked with progress, then records"]
  GR --> TP{"Tap a seal"}
  TP -- Earned --> DV["3D view: drag to turn it with inertia. It tilts with the phone"]
  DV --> EV["Below: title, rule, evidence, date earned, Share"] --> E(["Back returns the seal to its grid cell"])
  TP -- Locked --> LK["The rule in plain words, and progress such as 18 of 30 days"] --> E
```

## G. Long run

### G1. Trend view

Purpose: show direction over time for one metric, using the ladder from the User research tab. Reads `nightly`, `day_score`, `baseline`. Writes nothing.

```mermaid
flowchart TD
  S(["Tap a metric in Trends, or a contributor row"]) --> RG["Range tabs: week, month, 6 months. Week first"]
  RG --> EN{"Enough days? Week 4, month 14, six months 60"}
  EN -- No --> NE(["Show what exists. Say how many more days are needed"])
  EN -- Yes --> DR["Average, change badge against the prior period, one rule-written sentence"]
  DR --> CH["Baseline chart. Six months uses monthly averages"]
  CH --> BD["Breakdown: days in each band"]
  BD --> AR{"Arrow down?"}
  AR -- Yes --> TL["One line: the daily average that would turn it: Spec 7.13"] --> E(["Explainer, and See the data"])
  AR -- No --> E
```

### G2. Week recap and plan

Purpose: the weekly loop. Close the week honestly and set the next one. Reads the week's stored days. Writes `week_plan`, `week_note`.

```mermaid
flowchart TD
  S(["Sunday, 6 pm"]) --> BL["Build the recap from stored days: five numbers against plan"]
  BL --> NT{"Recap notifications on?"}
  NT -- Yes --> PN["One notification"] --> CD
  NT -- No --> CD["Week card on Today until Monday night"]
  CD --> OP["Open: consistency per goal, sleep average and regularity, Load days, best day"]
  OP --> RF["One question: how did the week feel? Free text, optional, kept on the phone"]
  RF --> NX["Next week: Load days, sleep hours, strength minutes. Prefilled from this week"]
  NX --> SV(["Saved. Monday's target proposals follow: flow C4"])
```

### G3. Vitality Age

Purpose: tie habits to long-term health, with its limits in view. Reads 6-month averages. Writes `day_score` monthly.

```mermaid
flowchart TD
  S(["Body tab: Vitality Age"]) --> AG{"Age 18 or over, and 90 days of data?"}
  AG -- No --> NA(["Explain what is needed. No number"])
  AG -- Yes --> CM["Compute monthly from 6-month averages: Spec 7.11"]
  CM --> SH["Age, pace, and each input with its years"]
  SH --> TP{"Tap an input?"}
  TP -- Yes --> DT["Its value, the reference, the study behind it, the one habit that moves it"] --> CV
  TP -- No --> CV(["The caveat line stays visible"])
```

## H. System

### H1. Sync

Purpose: move data from Google to the phone safely, however it is interrupted (R-12). Writes every raw table, `raw_payload`, `sync_cursor`, `day_score`.

```mermaid
flowchart TD
  S(["Trigger: app open, pull, or background task"]) --> LK{"A sync already running?"}
  LK -- Yes --> E0(["Join it. Never run two"])
  LK -- No --> ON{"Online?"}
  ON -- No --> OF(["Mark offline. End"])
  ON -- Yes --> TK{"Token valid?"}
  TK -- No --> RF["Refresh silently"] --> RK{"Worked?"}
  RK -- No --> H3(["Sign-in expired: flow H3"])
  RK -- Yes --> LP
  TK -- Yes --> LP["Per data type: fetch from the cursor, archive, map, upsert and move the cursor in one transaction"]
  LP --> RP["Re-pull the last 72 h of sleep, workouts and daily values"]
  RP --> CR["Apply the correction layer"]
  CR --> EN["Recompute each affected day"]
  EN --> PS["Hooks, in order: goal events C1, Today's one B8, seals F1, notifications H2, widgets H9"]
  PS --> DN(["Store the sync time and result"])
  LP -- "429" --> BO["Wait for Retry-After. Resume the same type"] --> LP
  LP -- "5xx or timeout" --> B2["Back off 1, 2, 4, 8 s. Then stop this run and keep the cursor"] --> DN
```

### H2. Send a notification

Purpose: reach the user only at the moments that matter (rule 9). Writes `notification_log`.

```mermaid
flowchart TD
  S(["An event wants to notify"]) --> KD{"This kind switched on?"}
  KD -- No --> X(["Drop"])
  KD -- Yes --> QH{"Between bedtime and wake time?"}
  QH -- Yes --> HL{"Is it the bedtime reminder or the morning Readiness?"}
  HL -- No --> Q2(["Hold until wake time. Drop if stale by then"])
  HL -- Yes --> CP
  QH -- No --> CP{"Three already sent today, not counting reminders the user set?"}
  CP -- Yes --> X
  CP -- No --> DU{"Same kind already sent for this date?"}
  DU -- Yes --> X
  DU -- No --> SN(["Send. Write notification_log"])
```

### H3. Sign-in expired

Purpose: recover access without losing data or nagging. Writes `sync_cursor.status`.

```mermaid
flowchart TD
  S(["Token refresh fails with invalid grant"]) --> MK["Mark the source as needing sign-in. Stop background sync"]
  MK --> BN["Banner on Today: Google sign-in expired"]
  BN --> TP{"User taps Sign in again?"}
  TP -- Yes --> A2["Flow A2"] --> OK(["Sync resumes from the stored cursors. No data is lost"])
  TP -- No --> ST(["The app keeps working on stored data. One notification after 24 h, then silence"])
```

### H4. Stale data and band not worn

Purpose: never present old data as current, and never punish a day off the wrist (rule 7, guardrails). Writes `day_state`.

```mermaid
flowchart TD
  S(["After each sync, and on open"]) --> AG{"Newest heart rate point older than 6 h?"}
  AG -- No --> OK(["Fresh"])
  AG -- Yes --> SY{"Did the last sync succeed?"}
  SY -- No --> NE(["Sync problem state"])
  SY -- Yes --> ST["Stale chip: open Google Health to sync your Air"]
  ST --> D1{"No heart rate for 24 h?"}
  D1 -- No --> E(["Wait"])
  D1 -- Yes --> NW["Day state: band not worn. No scores, no misses, no prompts"]
  NW --> D3{"Three days running?"}
  D3 -- Yes --> ON(["One gentle notification. Then none"])
  D3 -- No --> E
```

### H5. Data revised later

Purpose: accept Google's corrections without confusing the user or taking anything back. Writes `sleep_session`, `workout`, `day_score`.

```mermaid
flowchart TD
  S(["The re-pull returns a changed sleep session or workout"]) --> DF{"User override stored for it?"}
  DF -- Yes --> KP["Keep the override. Store Google's new values beside it"] --> RC
  DF -- No --> UP["Upsert by Google's id"] --> RC
  RC["Recompute that day and the next"] --> CH{"Did a shown score move by 1 point or more?"}
  CH -- No --> E0(["Silent"])
  CH -- Yes --> VW{"Has the user seen the old value today?"}
  VW -- No --> E0
  VW -- Yes --> NT["Glide to the new value. The Explain sheet notes that Google revised the data"]
  NT --> SE(["Earned seals and day marks stay as they were"])
```

### H6. Export

Purpose: the user's data is theirs (R-18). Reads every table. Writes one file outside the app.

```mermaid
flowchart TD
  S(["Settings: Export"]) --> BG["Build a zip on the phone: JSON, one CSV per table, a README of columns"]
  BG --> SZ{"Enough free space?"}
  SZ -- No --> ER(["Say how much is needed"])
  SZ -- Yes --> SH(["System share sheet. The raw archive is included only if ticked"])
```

### H7. Delete all data

Purpose: a clean, complete exit. Wipes everything.

```mermaid
flowchart TD
  S(["Settings: Delete all data"]) --> C1["List exactly what goes: scores, history, seals, journal, models, sign-in"]
  C1 --> C2{"User types DELETE?"}
  C2 -- No --> E0(["Nothing changes"])
  C2 -- Yes --> RV{"Online?"}
  RV -- Yes --> RG["Revoke the Google grant"] --> WP
  RV -- No --> WL["Tell the user to remove access in their Google account later"] --> WP
  WP["Wipe the database, keystore, model files and widget snapshots"] --> OB(["Back to onboarding"])
```

### H8. Models

Purpose: the one place a machine-learning model appears. Optional, on the phone, and never needed by any other feature (R-14, R-15). Writes `model_install`.

```mermaid
flowchart TD
  S(["Settings: Models"]) --> LS["List: name, size, licence, what it does, memory it needs"]
  LS --> PK["User picks one"]
  PK --> CK{"Enough memory and free space on this phone?"}
  CK -- No --> NO(["Say why it cannot run here"])
  CK -- Yes --> WF{"On Wi-Fi?"}
  WF -- No --> AK{"Use mobile data?"}
  AK -- No --> WT(["Wait for Wi-Fi"])
  AK -- Yes --> DL
  WF -- Yes --> DL["Download with progress. Can pause and resume"]
  DL --> VF{"Checksum matches the published one?"}
  VF -- No --> DE(["Delete the file. Say the download was damaged. Offer retry"])
  VF -- Yes --> RD["Ready. It runs with the network off"]
  RD --> US["A Notes card can appear on Body. The model reads daySummary only"]
  US --> NV{"Does its text contain a number that is not in daySummary?"}
  NV -- Yes --> RJ(["Discard the text. Show nothing"])
  NV -- No --> SHW(["Show it, labelled: Written on your phone by the model's name"])
  RD --> RM{"User removes the model?"}
  RM -- Yes --> GN(["File deleted. The Notes card disappears. Nothing else changes"])
  RM -- No --> KM(["The model stays installed"])
```

### H9. Widget refresh

Purpose: progress without opening the app. Writes `widget_snapshot`.

```mermaid
flowchart TD
  S(["Scores stored after a sync"]) --> WD["Write a small snapshot: Readiness, band, three goal ratios, time"]
  WD --> RQ["Ask the system to refresh the widgets"]
  RQ --> OS{"Refresh granted now?"}
  OS -- Yes --> DR(["Widgets redraw from the snapshot"])
  OS -- No --> LT(["Widgets keep the old snapshot with its time. Never blank"])
```

### H10. Remember layout and state

Purpose: an edit stays where the user left it, through restarts and updates (R-21, R-22). Writes `home_layout`, `layout_history`, `ui_state`.

```mermaid
flowchart TD
  S(["A layout or a remembered choice changes"]) --> VA{"Valid against the block catalogue?"}
  VA -- No --> RJ(["Reject the change. Keep the last good layout"])
  VA -- Yes --> WR["One transaction: copy the old layout to layout_history, write the new one"]
  WR --> KP["Keep the newest ten history rows"]
  KP --> OK(["Saved. No save button anywhere"])
  L(["App launch, or return from the background"]) --> RD["Read home_layout and ui_state"]
  RD --> EX{"Row exists and parses?"}
  EX -- No --> DF["Use the Essentials preset. Log why"] --> SH
  EX -- Yes --> UK{"Any block type this version does not know?"}
  UK -- Yes --> SK["Skip it on screen. Leave it untouched in the stored layout"] --> SH
  UK -- No --> SH["Draw Today exactly as the user left it"]
  SH --> NW{"Does the catalogue hold blocks newer than the layout?"}
  NW -- Yes --> DT(["Mark them New in the Add list. Never insert them unasked"])
  NW -- No --> EN(["Done"])
```

### H11. Import

Purpose: carry the layout and the data to a reinstall or a new phone. Reads an export file made by flow H6. Writes every table it restores.

```mermaid
flowchart TD
  S(["Settings: Import"]) --> PK["Pick an Ojas export file"]
  PK --> VL{"Readable, and from this version or an older one?"}
  VL -- No --> ER(["Say why it cannot be read. Nothing changes"])
  VL -- Yes --> CH{"What to restore?"}
  CH -- "Preferences only" --> PF["Layout, settings, targets, tracked behaviours"] --> DN
  CH -- Everything --> CF{"Replace the data on this phone?"}
  CF -- No --> E0(["Nothing changes"])
  CF -- Yes --> ALL["Restore every table. Recompute scores with the current engine"] --> DN
  DN(["Done. Today shows the restored layout"])
```

## I. Version 3 features

These flows carry the features in Spec Section 16. I23, Big day (F-32), was added last and follows I22. Features that only add a number to an existing screen (F-01, F-02, F-08, F-09, F-18, F-20) are computed in the engine step of flow H1 and shown through flows B6 and G1, so they need no chart of their own.

| Flow | Feature | Flow | Feature |
| --- | --- | --- | --- |
| I1 Morning feel | F-03 | I12 Body log entry | F-23 |
| I2 What was different | F-05 | I13 Symptom check | F-04 |
| I3 Day note | F-06 | I14 Cycle-aware baselines | F-24 |
| I4 Compare two periods | F-07 | I15 Travel mode | F-25 |
| I5 Focus period | F-11 | I16 Air and heat | F-26 |
| I6 Backup time | F-12 | I17 Doctor report | F-27 |
| I7 Experiment | F-13 | I18 Drive backup and restore | F-28 |
| I8 Tonight lines | F-14 | I19 Month recap | F-29 |
| I9 Comeback plan | F-16 | I20 Read aloud | F-30 |
| I10 Build for a date | F-17 | I21 Rest timer and progression | F-22 |
| I11 Fitness check | F-19 | I22 Nap | F-15 |

### I1. Morning feel

Purpose: learn how far Readiness matches how the user feels (rule 7). Writes `morning_feel`.

```mermaid
flowchart TD
  S(["Morning reveal ends"]) --> ON{"Morning feel switched on?"}
  ON -- No --> E0(["Nothing shown"])
  ON -- Yes --> AS{"Already answered today?"}
  AS -- Yes --> E0
  AS -- No --> SH["Show one row: How do you feel? Five words"]
  SH --> U{"User action"}
  U -- "Taps a word" --> SV["Store the answer for today"]
  U -- "Scrolls on or ignores it" --> HD(["Row hides at noon. Nothing stored"])
  SV --> CT{"30 or more answers in 60 days?"}
  CT -- No --> TH(["Row closes with a tick"])
  CT -- Yes --> AG["Recompute agreement for the Explain sheet"] --> TH
```

### I2. What was different

Purpose: turn a low score into facts the user can act on, with no cause claimed (rule 6, R-30). Reads `day_score`, `journal_entry`, `tz_segment`, `day_state`. Writes nothing.

```mermaid
flowchart TD
  S(["Readiness detail opens"]) --> LW{"Readiness low, or 15 points under yesterday?"}
  LW -- No --> E0(["Section not shown"])
  LW -- Yes --> QM{"Quiet mode on?"}
  QM -- Yes --> E0
  QM -- No --> CK["Run the eight checks in order: Spec F-05"]
  CK --> AN{"Any check true?"}
  AN -- No --> NN(["Show: Nothing in your data stands out"])
  AN -- Yes --> T3["Keep the first three. Write each as a fact with its number"]
  T3 --> TP{"User taps a line?"}
  TP -- Yes --> OP(["Open that metric's detail"])
  TP -- No --> ST(["Lines stay under the contributors"])
```

### I3. Day note

Purpose: let the user record context the band cannot sense, and see it on every chart. Writes `day_note`.

```mermaid
flowchart TD
  S(["Add button: Day note, or a long-press on a day cell"]) --> ED["One text line and an optional tag"]
  ED --> LN{"80 characters or fewer?"}
  LN -- No --> CT["Stop typing at 80. Show the count"] --> ED
  LN -- Yes --> SV{"Text empty?"}
  SV -- Yes --> DL["Delete any note stored for that date"] --> E0(["Dot removed from charts"])
  SV -- No --> WR["Upsert day_note for the date"] --> DT(["A dot marks the day on every chart"])
```

### I4. Compare two periods

Purpose: answer "was this month different from last" with medians and no claim of cause (R-30). Reads `day_score`, `nightly`, `day_note`. Writes `ui_state`.

```mermaid
flowchart TD
  S(["You tab: Compare"]) --> PK["Pick period A and period B, or a ready-made pair"]
  PK --> VL{"Each period 7 days or more, and no overlap?"}
  VL -- No --> MS["Say what to change"] --> PK
  VL -- Yes --> DT{"Each has data on at least 5 days?"}
  DT -- No --> NE(["Show what exists and say how many days are missing"])
  DT -- Yes --> CP["Medians for each chosen metric, and the difference"]
  CP --> MK["Mark differences under one baseline spread: within your usual variation"]
  MK --> SV["Remember the choice in ui_state"]
  SV --> SH(["Table shown. No cause stated"])
```

### I5. Focus period

Purpose: give four weeks one direction, or lower the bar on purpose during a heavy stretch (rules 2 and 5). Writes `focus_period`.

```mermaid
flowchart TD
  S(["Week screen: Choose a focus"]) --> AC{"A focus already running?"}
  AC -- Yes --> RP{"Replace it?"}
  RP -- No --> E0(["Nothing changes"])
  RP -- Yes --> CL["Close the old one as ended early"] --> PK
  AC -- No --> PK["Pick one: Sleep, Move more, Fitness, Strength, Calm, Hold"]
  PK --> HD{"Hold chosen?"}
  HD -- Yes --> HL["Burn and Zone targets at 80% for the period. Seals untouched"] --> SV
  HD -- No --> SV["Store focus_period for 28 days"]
  SV --> CD["Focus card on Today: week 1 of 4"]
  CD --> EN{"Day 28 reached?"}
  EN -- No --> WK(["Card updates each week"])
  EN -- Yes --> RV["Review: median of these 4 weeks against the 4 before"]
  RV --> NX{"User choice"}
  NX -- Keep --> SV
  NX -- Change --> PK
  NX -- None --> DN(["No focus. Targets return to their set values"])
```

### I6. Backup time

Purpose: plan for the obstacle before it arrives (rule 4). Writes `daily_focus`.

```mermaid
flowchart TD
  S(["User accepts Today's one"]) --> BK{"Add a backup time?"}
  BK -- No --> E0(["Flow B8 continues"])
  BK -- Yes --> PK["Pick a second anchor later than the first"]
  PK --> SV["Store backup_anchor in daily_focus"]
  SV --> T1["Wait until 30 minutes after the first anchor"]
  T1 --> DN{"Action done?"}
  DN -- Yes --> E1(["No reminder"])
  DN -- No --> LT{"Movement action, and the backup anchor is after 8 pm?"}
  LT -- Yes --> E1
  LT -- No --> RM["Queue one reminder at the backup anchor: flow H2"] --> E2(["Reminder sent if the daily limit allows"])
```

### I7. Experiment

Purpose: let the user test one change on their own data and get an honest verdict (R-30). Writes `experiment`, `experiment_day`.

```mermaid
flowchart TD
  S(["You tab: Experiments"]) --> RN{"One already running?"}
  RN -- Yes --> PG["Show its progress: day n of 14"] --> SP{"User stops it?"}
  SP -- Yes --> SX(["Stored as stopped. No result shown"])
  SP -- No --> KP(["It runs on"])
  RN -- No --> PK["Pick one change and one outcome from the fixed lists"]
  PK --> BL{"10 or more valid outcome days in the last 14?"}
  BL -- No --> WT(["Say how many more days of data are needed first"])
  BL -- Yes --> ST["Store the experiment. Add its question to the evening journal"]
  ST --> DY["Each evening: kept or not kept, stored in experiment_day"]
  DY --> EN{"Day 14 done?"}
  EN -- No --> DY
  EN -- Yes --> VD{"10 or more valid days in each half?"}
  VD -- No --> NE(["Result: Not enough days"])
  VD -- Yes --> CP["Medians, difference, share kept, permutation test"]
  CP --> CL{"Difference of one spread or more, p under 0.10, kept on 70% of days?"}
  CL -- Yes --> R1["Result: Clear change"] --> SH
  CL -- No --> R2["Result: No clear change"] --> SH
  SH(["Result card with the caveat line and Repeat to confirm"])
```

### I8. Tonight lines

Purpose: turn the bedtime into two or three earlier clock times the user can act on (rule 4). Reads `sleep_plan`. Writes `settings`.

```mermaid
flowchart TD
  S(["Tonight card: Edit lines"]) --> CH["Switches: last caffeine, last large meal, wind down"]
  CH --> SV["Store the choice in settings"]
  SV --> BT{"Is there a planned bedtime tonight?"}
  BT -- No --> E0(["Lines hidden until flow E1 has a bedtime"])
  BT -- Yes --> CP["Work each time back from the bedtime: 8 h, 3 h, 45 min"]
  CP --> PS{"Has a line's time already passed?"}
  PS -- Yes --> DM["Show that line dimmed, with no comment"] --> SH
  PS -- No --> SH(["Lines shown under the bedtime"])
```

### I9. Comeback plan

Purpose: make the first days back after a gap easy to finish (rules 3 and 8). Reads `goal_pause`, `day_state`, `symptom_entry`. Writes `comeback_plan`.

```mermaid
flowchart TD
  S(["First open on a day with data"]) --> GP{"4 or more of the last 7 days paused, unworn or unwell?"}
  GP -- No --> E0(["No plan"])
  GP -- Yes --> AC{"A plan already active, or declined this week?"}
  AC -- Yes --> E0
  AC -- No --> OF["Comeback card: 70% for 3 days, 85% for 4, then back"]
  OF --> U{"User choice"}
  U -- Decline --> DC(["Stored as declined. Targets stay as set"])
  U -- Accept --> SV["Store comeback_plan. Targets are scaled when read. The goal table is not changed"]
  SV --> DY["Each day: show the stage on the Daily three card"]
  DY --> FN{"Day 7 done?"}
  FN -- No --> DY
  FN -- Yes --> SL(["Plan complete. Seal evaluation: flow F1"])
```

### I10. Build for a date

Purpose: spread the build-up to an event over the weeks, with a hard stop on sudden jumps. Reads `day_score`, `workout`. Writes `event_plan`.

```mermaid
flowchart TD
  S(["Move tab: Event plan"]) --> FM["Event name, type and date"]
  FM --> VL{"Date 4 to 24 weeks away?"}
  VL -- No --> MS["Say the allowed range"] --> FM
  VL -- Yes --> HS{"28 days of Load history?"}
  HS -- No --> WT(["Say how many more days are needed"])
  HS -- Yes --> PL["Build the weekly targets: Spec F-17"]
  PL --> SH["Show the weeks as bars on a baseline, with the taper marked"]
  SH --> OK{"User accepts?"}
  OK -- No --> E0(["Nothing stored"])
  OK -- Yes --> SV["Store event_plan"]
  SV --> WK["Each Monday: show this week's target on the Week card"]
  WK --> TB{"Would the target lift Training balance above 1.3?"}
  TB -- Yes --> CT["Cut the week back to the limit. Say why in one line"] --> RN
  TB -- No --> RN{"Event date passed?"}
  RN -- No --> WK
  RN -- Yes --> DN(["Plan closes. The event day gets a day note"])
```

### I11. Fitness check

Purpose: a monthly measure of fitness the user can feel improving, with a safety line first (R-25). Writes `fitness_check`, `record`.

```mermaid
flowchart TD
  S(["Body tab: Fitness checks"]) --> PK["Pick a check"]
  PK --> SF["Safety line: stop if you feel pain, dizziness or chest discomfort"]
  SF --> HS{"Heart switch on in the profile?"}
  HS -- Yes --> DR["Add: check with your doctor first"] --> GO
  HS -- No --> GO{"User starts?"}
  GO -- No --> E0(["Back. Nothing stored"])
  GO -- Yes --> KD{"Which check?"}
  KD -- "One-mile walk" --> WK["Timer and GPS distance until 1.6 km"] --> FN
  KD -- "Stand, sit-to-stand or push-ups" --> TM["Timer or counter. User enters the result"] --> FN
  FN["Store fitness_check with its value"] --> HR{"Does the check need finishing heart rate?"}
  HR -- No --> SH
  HR -- Yes --> WT["State: waiting for heart rate. Re-check on each sync for 72 h"]
  WT --> LD{"Heart rate landed?"}
  LD -- No --> EX(["After 72 h: keep the time, show no estimate"])
  LD -- Yes --> CP["Compute the estimate: Spec F-19"] --> SH
  SH["Show the value on its trend. Update the record if beaten"] --> E1(["Done"])
```

### I12. Body log entry

Purpose: keep weight, waist and blood pressure as trends, with no target and no label (R-24). Writes `body_log`.

```mermaid
flowchart TD
  S(["Add button: Body log"]) --> KD{"Which kind?"}
  KD -- Weight --> W1["Enter kg or lb"] --> VL
  KD -- Waist --> W2["Enter cm or inches"] --> VL
  KD -- "Blood pressure" --> W3["Enter upper, lower and pulse"] --> VL
  VL{"Inside the plausible range for that kind?"}
  VL -- No --> MS(["Ask the user to check the number. Nothing stored"])
  VL -- Yes --> SV["Store body_log with the time and source"]
  SV --> BP{"Blood pressure of 180 or more upper, or 120 or more lower?"}
  BP -- Yes --> UR["Show the fixed line: a reading this high needs medical attention today"] --> SH
  BP -- No --> SH(["Trend updates. No target, no label"])
```

### I13. Symptom check

Purpose: how the user feels outranks any number, so red-flag symptoms get the urgent line at once (Spec 14.2). Writes `symptom_entry`, and `goal_pause` if the day is paused.

```mermaid
flowchart TD
  S(["Journal: symptom switches"]) --> AN["User sets one or more symptoms"]
  AN --> SV["Store symptom_entry for the date"]
  SV --> UR{"Chest pain, fainting, palpitations or breathless at rest?"}
  UR -- Yes --> UL["Show at once: this needs urgent care. No score, no delay, works offline"] --> PS
  UR -- No --> LR{"Dizziness or fainting, with resting heart rate under 40?"}
  LR -- Yes --> MA["Show: please get medical advice"] --> PS
  LR -- No --> PS{"Offer to pause today?"}
  PS -- Accept --> PD["Pause the day: flow C3"] --> E1(["Day marked unwell"])
  PS -- Decline --> E1
```

### I14. Cycle-aware baselines

Purpose: stop an expected monthly rise in temperature and heart rate from reading as a problem (R-26). Writes `cycle_log`, `settings`.

```mermaid
flowchart TD
  S(["Settings: cycle-aware baselines"]) --> EX["Explain what changes, and that Ojas predicts nothing"]
  EX --> ON{"User turns it on?"}
  ON -- No --> E0(["Off. Nothing stored"])
  ON -- Yes --> LG["User logs period start dates in the cycle log"]
  LG --> EN{"Two or more cycles logged?"}
  EN -- No --> WT(["Charts unchanged until two cycles exist"])
  EN -- Yes --> PH["Mark the 14 days before the next expected start as luteal. An estimate, labelled so"]
  PH --> AP["Shade those days on temperature, resting heart rate and HRV charts"]
  AP --> RD["Drop the temperature term from Readiness on those days"]
  RD --> BK(["Cycle data stays out of backup and export unless ticked"])
```

### I15. Travel mode

Purpose: keep days, baselines and the bedtime plan sensible across time zones. Writes `tz_segment`.

```mermaid
flowchart TD
  S(["App opens, or a sync runs"]) --> TZ{"Phone time zone 2 hours or more from home?"}
  TZ -- No --> AC{"A travel stretch still open?"}
  AC -- No --> E0(["Nothing to do"])
  AC -- Yes --> CL["Close the stretch at the return time"] --> E1(["Travel mode off"])
  TZ -- Yes --> OP{"A stretch already open?"}
  OP -- Yes --> DY
  OP -- No --> NW["Open a tz_segment. Show a Travel chip on Today"] --> DY
  DY["Assign each data point to a day by its own stored offset"]
  DY --> SK["Skip sleep consistency, regularity and social jet lag for these days"]
  SK --> HN["Hold vitals notices for the first two days"]
  HN --> BT["Move the bedtime plan towards local time: up to 60 min a day east, 90 west"]
  BT --> EN{"One day per hour of shift passed?"}
  EN -- No --> E2(["Travel mode stays on"])
  EN -- Yes --> CL
```

### I16. Air and heat

Purpose: move an outdoor session indoors when the air or the heat is bad, using one named source the user agreed to (R-29). Writes `env_reading`.

```mermaid
flowchart TD
  S(["Settings: Air and heat"]) --> CS["Consent screen names the source and what is sent: rounded coordinates only"]
  CS --> OK{"User agrees and grants approximate location?"}
  OK -- No --> E0(["Off. No request is ever made"])
  OK -- Yes --> FT["Fetch at most 4 times a day"]
  FT --> RS{"Result"}
  RS -- Failed --> KP(["Keep the last reading with its time. Hide it after 6 h"])
  RS -- OK --> SV["Store env_reading"]
  SV --> AQ{"Air quality poor or worse, or feels-like above 38 C?"}
  AQ -- No --> CD(["Card shows the value and its category"])
  AQ -- Yes --> T1["Today's one swaps an outdoor action for an indoor one"]
  T1 --> SW["Start workout shows one line on outdoor types"] --> CD
```

### I17. Doctor report

Purpose: hand a doctor two pages they can read in two minutes (R-28). Reads `nightly`, `day_score`, `body_log`, `symptom_entry`, `day_state`. Writes nothing.

```mermaid
flowchart TD
  S(["You tab: Doctor report"]) --> PD["Pick 30 or 90 days, and which sections to include"]
  PD --> DT{"Data on at least half the days?"}
  DT -- No --> NE(["Say the report would be mostly empty. Offer a shorter period"])
  DT -- Yes --> BD["Build the PDF on the phone from stored values"]
  BD --> PV["Preview"]
  PV --> U{"User action"}
  U -- Share --> SS(["System share sheet. Ojas keeps no copy"])
  U -- Back --> DS(["Report discarded"])
```

### I18. Drive backup and restore

Purpose: a new phone or a lost phone never costs the user their history (R-22). Writes `backup_log`, and every table on restore.

```mermaid
flowchart TD
  S(["Settings: Drive backup"]) --> PP["Set a passphrase. Warn that it cannot be recovered"]
  PP --> SC{"Drive app-data permission granted?"}
  SC -- No --> E0(["Off. Nothing uploaded"])
  SC -- Yes --> WK["Weekly, on Wi-Fi and charging: encrypt the database on the phone"]
  WK --> UP{"Upload to the hidden app folder worked?"}
  UP -- No --> RT["Log the failure. Retry next day. Tell the user after 3 failures"] --> WK
  UP -- Yes --> LG["Write backup_log. Keep the newest 4 backups"] --> OK(["Backed up"])
  R(["Onboarding or Settings: Restore"]) --> FD{"Backup found in Drive?"}
  FD -- No --> NF(["Say none was found"])
  FD -- Yes --> PW{"Passphrase opens it?"}
  PW -- No --> BD(["Say the passphrase is wrong. Nothing changes"])
  PW -- Yes --> RS["Restore every table. Recompute scores with the current engine"] --> DN(["Done"])
```

### I19. Month recap

Purpose: close the month and use the fresh start (rule 8). Reads the month's stored days. Writes `month_recap`.

```mermaid
flowchart TD
  S(["First open on or after the 1st"]) --> EX{"Recap already built for last month?"}
  EX -- Yes --> E0(["Card already shown or dismissed"])
  EX -- No --> DT{"Data on 10 or more days last month?"}
  DT -- No --> SK(["No recap this month"])
  DT -- Yes --> BL["Build from stored days: weeks, best day, sleep, Load days, records, seals, focus"]
  BL --> SV["Store month_recap"]
  SV --> CD["Month card on Today for 3 days"]
  CD --> CH["Propose the monthly challenge: flow J7"]
  CH --> U{"User action"}
  U -- Share --> SH["Flow D5"] --> E1(["Card stays until day 3"])
  U -- Dismiss --> E2(["Card removed. The recap stays in You"])
```

### I20. Read aloud

Purpose: hear the day's guidance without reading the screen. Uses the phone's own speech voice. Writes nothing.

```mermaid
flowchart TD
  S(["Speaker button on Today"]) --> PL{"Already speaking?"}
  PL -- Yes --> SP(["Stop"])
  PL -- No --> VO{"A system voice for the app language exists?"}
  VO -- No --> NV(["Say that the phone has no voice for this language"])
  VO -- Yes --> QM{"Quiet mode on?"}
  QM -- Yes --> GD["Speak the guidance line only. No numbers"] --> E1
  QM -- No --> RD["Speak the guidance line and Today's one, exactly as on screen"] --> E1(["Ends. Never starts by itself"])
```

### I21. Rest timer and progression

Purpose: pace a strength session and suggest the next step up, without deciding for the user (rule 2). Writes `strength_set`, `record`.

```mermaid
flowchart TD
  S(["A set is logged in a strength session"]) --> TM["Start the rest timer at the chosen length"]
  TM --> U{"User logs the next set early?"}
  U -- Yes --> RS["Cancel and restart the timer"] --> TM
  U -- No --> ED["Timer ends: one haptic"]
  ED --> FN{"Session finished?"}
  FN -- No --> WT(["Wait for the next set"])
  FN -- Yes --> OR["For sets of 10 reps or fewer: estimated one-rep maximum"]
  OR --> RC{"Beats the stored record for that exercise?"}
  RC -- Yes --> SR["Store the record"] --> PG
  RC -- No --> PG{"Every set at the top of the rep range, two sessions running?"}
  PG -- Yes --> HT(["Next session shows a hint: try 2.5 kg more"])
  PG -- No --> E0(["No hint"])
```

### I22. Nap

Purpose: count daytime sleep once, in the right place. Writes `sleep_session`, then `sleep_plan`.

```mermaid
flowchart TD
  S(["A sync returns a short sleep session, or the user taps Mark a nap"]) --> SR{"Source"}
  SR -- Google --> RL{"Under 3 h, starts 10:00 to 19:00, 60 minutes clear of the main sleep?"}
  RL -- No --> MG(["Treat as part of the main sleep: annex joining rule"])
  RL -- Yes --> NP
  SR -- User --> FM["Enter start and end"] --> VL{"Valid, and no overlap with a stored session?"}
  VL -- No --> MS(["Say what is wrong. Nothing stored"])
  VL -- Yes --> NP["Store it with is_nap set"]
  NP --> ND["Lower tonight's need by the nap, up to 60 minutes"]
  ND --> RC["Recompute the sleep plan: flow E1"] --> SH(["Nap shows as a short block on the night strip"])
```

### I23. Big day

Purpose: arrive at a day that matters rested and unshaken (rules 5 and 6). Reads `sleep_plan`, `experiment`. Writes `big_day`, `day_note`.

```mermaid
flowchart TD
  S(["Add button or calendar: Big day"]) --> FM["Date, label and optional start time"]
  FM --> VL{"Date within 60 days, and fewer than four planned?"}
  VL -- No --> MS["Say the limit"] --> FM
  VL -- Yes --> SV["Store big_day"]
  SV --> LD{"Is today one of the three days before?"}
  LD -- No --> WT(["Nothing changes yet. The date shows on the calendar"])
  LD -- Yes --> PR["Today's one is a sleep action. Tonight lines on. No experiment can start"]
  PR --> EV{"Is it the day before?"}
  EV -- Yes --> CP["Hold the top of the Load target under 14"] --> NX
  EV -- No --> NX{"Has the day arrived?"}
  NX -- No --> KP(["Lead-in continues"])
  NX -- Yes --> HD["Morning shows one guidance line. Scores hidden. No goal prompts until the start time passes, or 6 pm"]
  HD --> SH{"User taps Show my numbers?"}
  SH -- Yes --> NM["Numbers appear for the rest of the day"] --> AF
  SH -- No --> AF["After the day: add a day note with the label"]
  AF --> DN(["The week recap names the day"])
```

## J. Actions that had no chart

The recheck found actions in Spec 8.1 and 8.2 with no flow. These nine close that gap, and R-23 keeps it closed.

### J1. Edit a workout

Purpose: correct a type or an effort rating without touching Google's copy. Writes `workout`, `day_score`.

```mermaid
flowchart TD
  S(["Workout detail: Edit"]) --> CH{"What changes?"}
  CH -- Type --> TY["Pick a type. Recent types first"] --> SV
  CH -- Effort --> EF["Rate 1 to 10"] --> SV
  CH -- Notes --> NT["Edit the note"] --> SV
  SV["Store the change as a user field beside Google's values"] --> LD{"Does the change affect Load?"}
  LD -- No --> E0(["Saved"])
  LD -- Yes --> RC["Recompute the workout and the day's Load"] --> GL(["Values glide. Earned seals stay"])
```

### J2. Choose tracked behaviours

Purpose: the user decides what the journal asks (rule 2). The limit of 8 is a DECISION that keeps the check-in under a minute. Writes `behaviour`.

```mermaid
flowchart TD
  S(["Journal: Choose behaviours"]) --> LS["List by group, with those tracked ticked"]
  LS --> U{"User action"}
  U -- "Tick or untick" --> CT{"More than 8 tracked?"}
  CT -- Yes --> LM["Say the limit is 8, so the check-in stays short"] --> LS
  CT -- No --> SV["Store at once"] --> LS
  U -- "Add my own" --> NM["Name it. Yes or no only"] --> SV
  U -- Done --> E0(["Tomorrow's check-in uses the new list. Past answers are kept"])
```

### J3. Quiet mode

Purpose: let the numbers go away for a while without losing the guidance (R-17). Writes `settings`.

```mermaid
flowchart TD
  S(["Three low Readiness days in a row, or Settings: Quiet mode"]) --> SR{"How did it start?"}
  SR -- "Offered by the app" --> OF["One card: hide the numbers for a while?"] --> U
  SR -- "User opened Settings" --> U{"User choice"}
  U -- No --> E0(["Nothing changes. Not offered again for 14 days"])
  U -- Yes --> SV["Store quiet_until as 14 days from now"]
  SV --> HD["Readiness and sleep numbers give way to one guidance line everywhere, widgets included"]
  HD --> EN{"14 days passed, or switched off by hand?"}
  EN -- No --> ST(["Quiet mode stays on"])
  EN -- Yes --> BK(["Numbers return, with no recap of what was missed"])
```

### J4. Change a setting

Purpose: every preference saves at once and takes effect in a known way (R-22). Writes `settings`.

```mermaid
flowchart TD
  S(["Settings: any switch or choice"]) --> SV["Store at once. No save button"]
  SV --> KD{"What kind?"}
  KD -- "Units, time format, week start" --> RF(["Every screen redraws from stored values in the new format"])
  KD -- Theme --> TH(["Colours cross-fade in 320 ms"])
  KD -- "Notification kind" --> PM{"System permission granted?"}
  PM -- No --> AK(["Ask once. If refused, show how to allow it in system settings"])
  PM -- Yes --> E0(["Applies from the next event"])
  KD -- "App lock" --> BI{"Biometric check passes?"}
  BI -- No --> RV(["Switch returns to its old state"])
  BI -- Yes --> LK(["Lock applies from the next launch"])
  KD -- "Anchors or work days" --> RC(["Today's one and social jet lag use them from tomorrow"])
```

### J5. Edit profile

Purpose: a changed maximum heart rate or heart switch reaches every score that depends on it (R-01, R-03). Writes `profile`, then `day_score`.

```mermaid
flowchart TD
  S(["Settings: Profile"]) --> ED["Edit a field"]
  ED --> VL{"Value plausible?"}
  VL -- No --> MS["Say the allowed range"] --> ED
  VL -- Yes --> SV["Store the profile"]
  SV --> FD{"Which field?"}
  FD -- "Maximum heart rate, birth date or sex" --> RC["Recompute zones, Load and Zone for the last 90 days in the background"] --> NT(["A line on Load detail says the values were recalculated"])
  FD -- "Heart switch" --> HW["Mark heart rate scores as unreliable. Turn off Load target suggestions. Zone counts by pace"] --> E1(["Applies from today"])
  FD -- "Base sleep need" --> SN["Recompute tonight's plan"] --> E1
  FD -- "Reason, height or weight" --> E2(["Saved"])
```

### J6. Vitals notice

Purpose: flag unusual overnight signals calmly, and hold the flag back when the cause is already known (Spec 7.9 and F-04). Reads `nightly`, `baseline`, `journal_entry`, `tz_segment`, `cycle_log`. Writes `day_state`.

```mermaid
flowchart TD
  S(["The engine finishes scoring a night"]) --> OT{"Does Spec 7.9 raise a notice?"}
  OT -- No --> LD{"Long dip rule met: Spec F-04?"}
  LD -- No --> E0(["No notice"])
  LD -- Yes --> LL["Show the long dip line on Vitals and Today"] --> E1(["One notification at most, once per episode"])
  OT -- Yes --> SP{"Alcohol logged, Load 18 or more yesterday, travel, or temperature alone in a luteal phase?"}
  SP -- Yes --> HB(["Held back. Listed in Vitals as likely explained, with the reason"])
  SP -- No --> ST["Store the notice in day_state"]
  ST --> T1["Today's one becomes a recovery action: flow B8"]
  T1 --> NF{"Vitals notifications on?"}
  NF -- Yes --> PN["One notification, no number, no illness named: flow H2"] --> CL
  NF -- No --> CL["Notice card on Today with the fixed urgent-care line"]
  CL --> EN{"Signals back inside the usual range for two nights?"}
  EN -- No --> KP(["Notice stays"])
  EN -- Yes --> CR(["Notice clears quietly"])
```

### J7. Monthly challenge

Purpose: one stretch goal a month, built from the user's own record (rules 3 and 10). Writes `challenge`.

```mermaid
flowchart TD
  S(["Month recap shown: flow I19"]) --> PK["Pick the daily goal with the fewest consistent weeks in the last 90 days"]
  PK --> TG["Target: the most days that goal was met in any of the last 3 months, plus 2, at most 26"]
  TG --> U{"User choice"}
  U -- Decline --> E0(["No challenge this month"])
  U -- "Pick another goal" --> P2["User chooses the goal. Same target rule"] --> SV
  U -- Accept --> SV["Store the challenge for this month"]
  SV --> PR["Progress shows on the Seals card"]
  PR --> EN{"Month ended?"}
  EN -- No --> ON(["Counts on"])
  EN -- Yes --> MT{"Target met?"}
  MT -- Yes --> SL(["Seal evaluation: flow F1"])
  MT -- No --> NX(["Stored as not met. Never shown as a failure"])
```

### J8. Data health and charge window

Purpose: say how complete the data is, so a thin day is never judged like a full one (rule 7). Reads `hr_minute`, `steps_minute`, `sync_cursor`. Writes `day_state`.

```mermaid
flowchart TD
  S(["After each sync"]) --> CV["Compute coverage for the day and for the night"]
  CV --> LW{"Waking coverage under 60%?"}
  LW -- Yes --> PT["Mark Load and Zone as partial. The day cannot count as a missed goal"] --> CW
  LW -- No --> CW["Find the 45-minute waking window with the fewest steps over 14 days"]
  CW --> HB{"Inside the hour before bed?"}
  HB -- Yes --> NX["Take the next best window"] --> SH
  HB -- No --> SH(["Data health screen shows coverage, last sync and the charge window"])
```

### J9. Count a Zone minute

Purpose: keep the Zone goal working when heart rate cannot be trusted (R-27). Reads `hr_minute`, `steps_minute`, `profile`. Writes `day_score`.

```mermaid
flowchart TD
  S(["The engine scores one minute for Zone"]) --> TR{"Heart switch on, or waking coverage under 60% today?"}
  TR -- No --> R1{"Heart rate reserve 0.40 or more?"}
  R1 -- Yes --> CT(["Counts for Zone"])
  R1 -- No --> NC(["Does not count"])
  TR -- Yes --> R2{"Reserve 0.40 or more, or 100 steps or more?"}
  R2 -- Yes --> CP(["Counts. The pillar says: counted by pace"])
  R2 -- No --> NC
```

## K. Version 5: energy, food, strength builder, structured workouts

Twenty flows for the features in Spec Section 17. The rules at the top of this tab apply to all of them.

### K1. Log a food

Purpose: record what was eaten with as few taps as the user allows (F-34). Reads `food_item`. Writes `food_log`, `food_item`, `day_score`.

```mermaid
flowchart TD
  S(["Add button: Food, or the Food card"]) --> ON{"Is the food log on?"}
  ON -- No --> K4(["Flow K4 turns it on first"])
  ON -- Yes --> HOW{"How does the user add it?"}
  HOW -- Search --> SR["Show favourites and recent foods, then matches from stored foods"]
  HOW -- My food or recipe --> MF["Pick it, or create it with its per-100 g values"] --> AM
  HOW -- Quick add --> QA["Type energy and macros. No food is stored"] --> SV
  SR --> LK{"Lookup on, and online?"}
  LK -- Yes --> OF["Ask Open Food Facts with the search words only. Cache what returns"] --> PK
  LK -- No --> LO["Say that only stored foods are shown"] --> PK
  PK["User picks a food"] --> AM["Set the amount, the meal and the time"]
  AM --> SV["Save the entry with a copy of its nutrients. Recompute the day"]
  SV --> E(["The Food card shows the entry. Undo for 6 seconds"])
```

### K2. Scan a barcode

Purpose: log a packaged food in one step (F-34). Reads `food_item`. Writes `food_item`.

```mermaid
flowchart TD
  S(["Food search: Scan"]) --> CP{"Camera allowed?"}
  CP -- No --> CN(["Explain once, with a button to settings. Search stays usable"])
  CP -- Yes --> SC["Read the barcode on the phone"]
  SC --> ST{"Is that barcode already stored?"}
  ST -- Yes --> US(["Open the amount step of flow K1 with the stored food"])
  ST -- No --> NET{"Lookup on, and online?"}
  NET -- No --> OFL(["Say it cannot be looked up now. Offer My food with the barcode kept"])
  NET -- Yes --> RQ["Ask Open Food Facts for that barcode only"]
  RQ --> FD{"Found, with energy per 100 g?"}
  FD -- Yes --> CA["Cache it in food_item"] --> US2(["Open the amount step of flow K1"])
  FD -- No --> NF(["Say it was not found. Offer My food with the barcode kept"])
```

### K3. Set nutrition goals

Purpose: goals the user chose, inside safe limits (F-35, R-32). Reads `profile`, `day_score`. Writes `nutrition_goal`.

```mermaid
flowchart TD
  S(["Food: Goals"]) --> AG{"Under 18, or Pregnancy mode on?"}
  AG -- Yes --> NE["Hide the energy goal. Show protein, fibre and plants only"] --> ED
  AG -- No --> DF["Show each goal with the default and where it comes from"] --> ED
  ED["User edits a goal"] --> FL{"Energy goal under resting need?"}
  FL -- Yes --> RF(["Refuse. Say the lowest value allowed. Nothing is saved"])
  FL -- No --> SV["Save with tomorrow as the effective date"]
  SV --> E(["Today keeps its goals. The new ones show from tomorrow"])
```

### K4. Turn the food log on or off

Purpose: make food tracking a choice, with the lookup a second choice (R-31, R-32). Writes `settings`.

```mermaid
flowchart TD
  S(["Settings: Food log, or the first tap on Food"]) --> ST{"Is it on now?"}
  ST -- Yes --> OFF["Turn it off. Entries stay stored. Food tiles and cards leave Today"] --> EO(["Off. Turning it on again brings everything back"])
  ST -- No --> IN["One screen: what it does, that numbers are estimates, and that Ojas works fully without it"]
  IN --> CH{"Turn on?"}
  CH -- No --> NO(["Stays off. Nothing is asked again unless the user returns"])
  CH -- Yes --> LK{"Allow lookups from Open Food Facts?"}
  LK -- Yes --> L1["Store the consent. Name the service and what is sent"] --> ON
  LK -- No --> L0["Lookup off. My foods, recipes and quick add only"] --> ON
  ON(["On. Goals are set to their defaults by flow K3"])
```

### K5. Energy through the day

Purpose: one honest estimate of what is left (F-33, R-33). Reads `day_score`, `hr_minute`, `sleep_session`, `breathe_session`. Writes `energy_point`.

```mermaid
flowchart TD
  S(["A sync commits, or the user opens Energy"]) --> SL{"Is there a main sleep for today?"}
  SL -- No --> NS(["No value. The card says no sleep was recorded"])
  SL -- Yes --> ST["Start value from Readiness and sleep performance"]
  ST --> SLOT["For each 15-minute slot up to the newest data: drain and gain by the rules in F-33"]
  SLOT --> WR["Upsert energy_point for each slot"]
  WR --> QM{"Quiet mode or a Big day with numbers hidden?"}
  QM -- Yes --> HD(["The tile and card are hidden"])
  QM -- No --> SH(["Show the last point with its time and the word estimate"])
```

### K6. Open the timeline

Purpose: see the day in order without hunting through tabs (F-36). Reads many tables. Writes nothing.

```mermaid
flowchart TD
  S(["Today: Timeline"]) --> Q["Read the day's events from the store, oldest first"]
  Q --> AN{"Any events?"}
  AN -- No --> EM(["Empty state: nothing recorded for this day yet"])
  AN -- Yes --> LS["List them: time, glyph, one line, one number"]
  LS --> TP{"User taps a row?"}
  TP -- Yes --> DT(["Open that item's own screen"])
  TP -- No --> ST(["Stay on the list. Swipe changes the day as on Today"])
```

### K7. Build or edit a routine

Purpose: decide the session before the gym, once (F-37). Reads `exercise_def`. Writes `routine`, `routine_item`.

```mermaid
flowchart TD
  S(["Move: Routines, New or Edit"]) --> NM["Name it. Strength or cardio"]
  NM --> KD{"Cardio?"}
  KD -- Yes --> K11(["Flow K11 builds the steps and saves them as this routine"])
  KD -- No --> AD["Add exercises from the library by search, muscle or equipment"]
  AD --> CU{"Exercise not in the library?"}
  CU -- Yes --> CE["Create a custom exercise: name, equipment, primary and secondary groups"] --> SE
  CU -- No --> SE["For each: sets, rep range, rest, note. Drag to reorder"]
  SE --> SV{"Save?"}
  SV -- No --> DC(["Discard after one confirmation. Nothing changes"])
  SV -- Yes --> E(["Routine saved. It can be started, planned or copied"])
```

### K8. Run a strength session

Purpose: log sets at the pace of the workout, and keep every set if the app dies (F-37, F-38). Reads `routine`, `strength_set`. Writes `workout`, `strength_set`, `record`, `muscle_state`, `routine_item`.

```mermaid
flowchart TD
  S(["Start a routine, or Quick start"]) --> DR{"Is an unfinished session stored?"}
  DR -- Yes --> RS["Offer to resume it or discard it"] --> LV
  DR -- No --> NW["Create the draft from the routine, or empty"] --> LV
  LV["Live screen: one row per set, last time's values in grey. Screen stays awake"]
  LV --> SET["User ticks a set or types new values. The draft saves at once. Rest timer starts"]
  SET --> PL{"User opens the plate calculator?"}
  PL -- Yes --> PC["Show plates per side for the target, from the plates they own"] --> MORE
  PL -- No --> MORE{"More sets or exercises?"}
  MORE -- Yes --> LV
  MORE -- No --> FN["Finish. Effort 1 to 10, reflection 1 to 5, optional note"]
  FN --> RC["Store records beaten. Add strength Load by Spec 7.3"]
  RC --> MS["Update muscle_state for every group trained"]
  MS --> AU{"Update routine after each session is on?"}
  AU -- Yes --> UP["Copy the weights and reps done into the routine"] --> E
  AU -- No --> E(["Session saved. Muscle board and the day's Load update"])
```

### K9. Plan a session and link it

Purpose: a plan on the calendar that meets its result (F-39). Reads `routine`, `workout`. Writes `planned_session`.

```mermaid
flowchart TD
  S(["Move calendar: tap a day, Plan"]) --> PK["Pick a routine or a structured workout. Optional time"]
  PK --> SV["Save planned_session"]
  SV --> CL{"Add to phone calendar?"}
  CL -- No --> WT
  CL -- Yes --> CP{"Calendar permission given?"}
  CP -- No --> CN["Keep the plan in Ojas only. Say how to allow it"] --> WT
  CP -- Yes --> EV["Write one event: Ojas and the routine name. Store its id"] --> WT
  WT["The day shows a hollow mark"] --> LD{"Does a workout of that kind land on that date?"}
  LD -- Yes --> LK(["Link it to the earliest unlinked plan of that kind. The mark fills"])
  LD -- No --> ST(["The plan stays as planned. The week recap counts it"])
```

### K10. Build a plan by rules

Purpose: a sensible starting plan with no model and no guesswork (F-40). Reads `exercise_def`. Writes `routine`, `routine_item`, `planned_session`.

```mermaid
flowchart TD
  S(["Routines: Build a plan"]) --> Q["Three answers: days a week, equipment, session length"]
  Q --> BD["Pick the split and fill each session's slots by Spec 17.6"]
  BD --> SH["Show the routines as a draft: accept, edit or discard"]
  SH --> CH{"User's choice?"}
  CH -- Discard --> DC(["Nothing is saved"])
  CH -- Edit --> ED["Open each routine in flow K7's editor"] --> SH
  CH -- Accept --> SV["Save the routines with origin rules"]
  SV --> PL{"Place them on the calendar from next Monday?"}
  PL -- Yes --> PS["Create planned_session rows on the chosen weekdays for 4 weeks"] --> E
  PL -- No --> E(["Routines saved"])
```

### K11. Structured workout

Purpose: goals, intervals, pacing and alerts from the phone alone (F-41). Reads `workout_plan`. Writes `workout`, `workout_track`, `workout_plan`.

```mermaid
flowchart TD
  S(["Start workout: Structured, or start a cardio routine"]) --> BL["Build or pick: goal, intervals, pacer, alerts, voice"]
  BL --> SVP{"Save this as a routine?"}
  SVP -- Yes --> WP["Store workout_plan"] --> GO
  SVP -- No --> GO["Start. Ongoing notification with the timer"]
  GO --> GPS{"Outdoor type with location allowed?"}
  GPS -- No --> TM["Time-based steps and alerts only. Say distance is off"] --> RUN
  GPS -- Yes --> TR["Record a GPS point every 5 seconds. Auto-pause by the rule in F-41"] --> RUN
  RUN["Each step change and alert: one haptic, one spoken line if voice is on"]
  RUN --> KL{"App killed or phone restarted mid-workout?"}
  KL -- Yes --> RS["On reopen, resume the same workout from its stored start time"] --> FN
  KL -- No --> FN["Goal met or user finishes"]
  FN --> E(["Flow D2 continues from Finish: save, effort, wait for heart rate"])
```

### K12. Race a past route

Purpose: compare with yourself on the same ground (F-41, rule 1). Reads `workout`, `workout_track`. Writes `workout`, `workout_track`.

```mermaid
flowchart TD
  S(["Structured workout: Race a past route"]) --> LS{"Any earlier outdoor workout of this type with a stored track?"}
  LS -- No --> NO(["Say none exists yet. Offer an open workout"])
  LS -- Yes --> PK["Pick one. Show its distance and time"]
  PK --> GO["Start. Record this run's track"]
  GO --> GP{"GPS fix held?"}
  GP -- No --> LG["Show a dash for the gap until the fix returns. The timer keeps running"] --> FN
  GP -- Yes --> GAP["Show metres ahead or behind at the same elapsed time"] --> FN
  FN["Finish"] --> E(["Save both times on the workout. Flow D2 continues from Finish"])
```

### K13. Connect a heart rate strap

Purpose: live heart rate for those who own a strap (F-42, R-35). Writes `settings`, `hr_strap`.

```mermaid
flowchart TD
  S(["Settings: Heart rate strap"]) --> BT{"Bluetooth on and allowed?"}
  BT -- No --> BN(["Explain once, with a button to settings"])
  BT -- Yes --> SC["Scan for devices offering the Heart Rate Service"]
  SC --> FD{"Any found within 20 seconds?"}
  FD -- No --> NF(["Say none was found. Offer to scan again"])
  FD -- Yes --> PK["User picks one. Connect and show a live reading"]
  PK --> OK{"Reading received?"}
  OK -- No --> ER(["Say it did not connect. Offer to try again"])
  OK -- Yes --> SV["Remember the device"]
  SV --> E(["Workouts and strength sessions show live heart rate when it is in range"])
```

### K14. Change zone settings

Purpose: draw zones the way the user trains, without moving any score (F-43). Writes `profile`.

```mermaid
flowchart TD
  S(["Settings: Heart rate zones"]) --> MT["Pick a method: reserve, maximum, threshold or custom"]
  MT --> ND{"Does the method need a value?"}
  ND -- No --> PV
  ND -- Yes --> IN["Enter the threshold heart rate, or five rising limits"]
  IN --> VL{"Values valid: rising, between 60 and 230?"}
  VL -- No --> RJ(["Mark the field. Nothing is saved"])
  VL -- Yes --> PV["Preview the five zones in bpm"]
  PV --> SV["Save to profile"]
  SV --> E(["Zone charts and time in zone redraw. Load, the Zone goal and every score stay as they were"])
```

### K15. Add a lab value

Purpose: keep a result beside the body's other numbers, with no reading-in (F-44, R-34). Writes `lab_value`.

```mermaid
flowchart TD
  S(["Add button: Measurement, Lab value"]) --> FM["Marker, value, unit, date. The range printed on the report. Optional photo or PDF"]
  FM --> VL{"Value and unit filled, range low under high?"}
  VL -- No --> RJ(["Mark the field. Nothing is saved"])
  VL -- Yes --> SV["Save. The file, if any, is copied into app storage"]
  SV --> RG{"Was a range given?"}
  RG -- No --> E1(["Show the value on its chart with no band"])
  RG -- Yes --> E2(["Show it against the band: inside or outside your report's range"])
```

### K16. Glucose readings

Purpose: show readings beside meals and say nothing more (F-45, R-34). Reads Health Connect. Writes `glucose_reading`.

```mermaid
flowchart TD
  S(["Body: Glucose, or Add: Measurement, Glucose"]) --> SRC{"Where does the reading come from?"}
  SRC -- Typed --> TY["Value, unit, time"] --> VL
  SRC -- Health Connect --> HC{"Permission given?"}
  HC -- No --> HN(["Explain once. Typed readings still work"])
  HC -- Yes --> RD["Read new readings since the last one stored"] --> VL
  VL{"Between 20 and 600 mg/dL?"}
  VL -- No --> RJ(["Drop it. A typed value marks the field"])
  VL -- Yes --> SV["Upsert glucose_reading"]
  SV --> E(["Draw the day's line with food marks, lowest, highest and mean. Fixed doctor line"])
```

### K17. Pregnancy mode

Purpose: step back from targets while baselines shift, and give no advice (F-46). Writes `profile`.

```mermaid
flowchart TD
  S(["Profile: Pregnancy mode"]) --> ST{"Is it on now?"}
  ST -- Yes --> OFF["Turn it off"] --> RB(["Hidden features return. Baselines carried on throughout"])
  ST -- No --> IN["One screen: what is hidden, what stays, and that Ojas gives no pregnancy advice"]
  IN --> CH{"Turn on?"}
  CH -- No --> NO(["Nothing changes"])
  CH -- Yes --> ON["Store the switch. Recompute today"]
  ON --> E(["Targets, Vitality Age, checks, experiments and plans are hidden. Body screens carry the fixed line"])
```

### K18. Wake alarm hand-off

Purpose: let the plan's wake time reach the phone's own alarm (F-47). Reads `sleep_plan`. Writes nothing.

```mermaid
flowchart TD
  S(["Tonight card: Set alarm"]) --> PF{"Android, with a clock app that accepts alarms?"}
  PF -- No --> HD(["The button is not shown"])
  PF -- Yes --> OP["Open the clock app with the plan's wake time filled in"]
  OP --> CF{"User confirms in the clock app?"}
  CF -- Yes --> E(["The phone owns the alarm. Ojas stores nothing"])
  CF -- No --> NO(["No alarm is set. The card is unchanged"])
```

### K19. Day review

Purpose: close the day in ten seconds (F-48). Reads `day_score`, `sleep_plan`, `journal_entry`. Writes nothing.

```mermaid
flowchart TD
  S(["Today opens after 8 pm, or 2 hours before bedtime"]) --> AD{"Has the user added the Day review card?"}
  AD -- No --> NA(["Nothing is shown"])
  AD -- Yes --> PQ{"Paused day or quiet mode?"}
  PQ -- Yes --> HD(["The card is hidden"])
  PQ -- No --> LN["Three lines from fixed templates: goals, Load against target, bedtime and need"]
  LN --> JR{"Journal check-in still open?"}
  JR -- Yes --> BT(["Show the check-in button. Flow E2"])
  JR -- No --> DN(["Show a tick. Nothing else to do"])
```

### K20. Share a technical report

Purpose: help fix a problem without sharing health data (F-49). Reads the sync log. Writes one file.

```mermaid
flowchart TD
  S(["Data health: Share technical report"]) --> BD["Build a file: sync log, versions, table row counts, device model"]
  BD --> CK{"Does the file hold any reading or location?"}
  CK -- Yes --> ST(["Stop. Do not share. Log the fault"])
  CK -- No --> SH["Open the system share sheet"]
  SH --> DN{"Shared?"}
  DN -- Yes --> E(["Delete the temporary file"])
  DN -- No --> CN(["Delete the temporary file. Nothing left the phone"])
```
