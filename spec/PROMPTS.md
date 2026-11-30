# Prompts

## 1. The standing instruction file

`CLAUDE.md` is at the repository root. The older copy that stood here was removed so that two versions cannot disagree. The prompts below are kept as reference wording. The working method is the task book: `/task next`.

## 2. Build prompts

Use one prompt per unit of work. Small units give better results than one large request.

### 2.1 Start of a phase

```text
Read docs/PROGRESS.md and docs/DEVIATIONS.md.
We are starting Phase N. Its tasks are in spec/TASKS.md, in order.
Build them one at a time with /task next. Do not wait for a review.
```

### 2.2 One engine function

```text
Implement <function> from SPEC.md Section <7.x> in packages/engine.
First write the tests: every worked example in that section, the boundary values, a missing-input case for each input,
and the property tests listed in SPEC.md 11.7.
Run them and show them failing. Then implement until they pass.
Return the result object described in SPEC.md 7.0. No I/O, no dates read from the system clock, no randomness.
```

### 2.3 One flow

```text
Implement flow <ID> from FLOWS.md exactly as drawn.
List every node and edge in the chart as a checklist first, and tick each as you implement it.
Write the test flow.<ID> so that it walks every branch, including each failure exit.
Use only the tables named in the flow's storage line. If you seem to need another table, read the storage line again. Never add a table.
```

### 2.4 One screen

```text
Build the <name> screen.
Inputs: its row in SPEC.md 8.2, its image in /spec/screens, the components in SPEC.md 9.5, the flows that start or end on it.
Use tokens from packages/tokens only. Build the six states from SPEC.md 8.3 and add them to the dev menu.
Add screen reader labels that read values with their units.
Do not add anything that has no row in the purpose map in PSYCHOLOGY.md Section 4.
When finished, compare your screen with its image and list every difference and why it exists.
```

### 2.5 One animation

```text
Implement <animation> from SPEC.md 10.3 on the /dev/motion screen first.
Drive it with Reanimated shared values and Skia. No React state in the animation path.
It must be interruptible, start from the current value, and have a reduced-motion version.
Add a 0.1x speed switch. Capture frame times on the test phone and paste the summary.
```

### 2.6 The 3D seal

```text
Build the Seal component from SPEC.md 10.7.
A seal is a thin 3D medallion with an embossed motif, lit by one key light and one rim light.
Drag turns it with inertia and a spring back to front-facing. The phone's gyroscope tilts it by up to 6 degrees.
The press animation and the uneven ink reveal follow SPEC.md 10.3.
Render twelve seals in a grid at 60 fps or better on the test phone. If the 3D path cannot hold that, fall back to the
flat shaded version for the grid and keep 3D for the single-seal view. Tell me which path you took and why.
```

### 2.7 Strings in two languages

```text
Extract every user-facing string from <feature> into en.json. Follow the voice rules in SPEC.md 9.7.
Translate into hi.json in plain spoken Hindi, the way a friend would say it. Keep numbers as Latin digits.
Mark any string you are unsure of with a review flag for me. Check each layout with the longer of the two strings.
```

### 2.8 The editable Today

```text
Build Today as a list of blocks driven by the stored layout, following SPEC.md 8.6 and images 9 and 10.
Step 1: the block catalogue as data. Each block type has an id, a width, the data it needs and a render function.
Step 2: home_layout, layout_history and ui_state with their migrations, and flow H10 with its test.
  Test: change the layout, kill the app, reopen, and the layout is identical. Repeat across a simulated app update.
  Test: a stored layout containing an unknown block type still loads, skips that block on screen, and keeps it in storage.
Step 3: render Today from the layout with the Essentials preset as the fallback.
Step 4: edit mode, flow B9. Drag to reorder with the block under the finger, others making room with spring.settle.
  Every change saves at once through H10. Undo covers the last change. Restore previous layout walks back through history.
Step 5: the three dial sizes, with the dial morphing between them rather than being swapped.
Step 6: Import, flow H11.
Do not add a Save button. Do not make anything wobble in edit mode.
```

### 2.9 One version 3 feature

```text
Build feature <F-xx> from SPEC.md Section 16.
Before writing code, read its entry in 16.1 to 16.6, its tables in 16.7, its phase gate in 16.8,
its flows in FLOWS.md groups I and J, its row in PSYCHOLOGY.md 6.2 and its guardrail in 6.3.
Step 1: the engine function, tests first, using the worked example in the feature's entry.
Step 2: the migration for its tables and columns from 16.7. Nothing outside that list.
Step 3: each of its flows exactly as drawn, with a test named flow.<ID> that walks every branch.
Step 4: its tile or card as a catalogue entry (SPEC.md 8.6). It shows as New in the Add list and nowhere else.
Step 5: strings in en.json and hi.json, checked against PSYCHOLOGY.md 6.3 and the glossary.
Do not add a notification kind that 16.7 does not list. Do not add a network call that R-29 does not allow.
If RESEARCH.md Section 5 lists the feature's source under "Cited from memory", treat its value as VERIFY: keep it behind
a named constant and add a row to docs/VERIFY.md.
```

### 2.10 The chart and spec check

```text
Add scripts/check-flows.mjs and run it in CI.
It extracts every mermaid block from spec/FLOWS.md, parses each with mermaid.parse under jsdom, and fails on any error.
Then it lints each chart: a decision needs two or more exits, a box needs an exit, and every step needs
something leading to it.
Then it checks that every table named in a flow's storage line exists in the schema, and that every flow ID
named anywhere in /spec has a chart.
Then it lists every pressable control in the app and the flow ID it is tagged with. A control with no tag fails (R-23).
Print one line per failure. Any failure fails the build.
Add one property test for F-13: on 400 runs of random data, the verdict "Clear change" appears in fewer than 5 in 100.
```

## 3. Review prompts and the craft bar

An app looks like years of work when nothing in it was left to chance. These prompts make Claude Code inspect its own output from one angle at a time.

### 3.1 Review prompts

**Design language**

```text
Compare <screen> with SPEC.md Sections 9 and 10, token by token.
List every colour, size, radius, weight, width, spacing and duration in use, and the token each maps to.
Anything without a token is a defect. Anything matching SPEC.md 9.9 is a defect. Fix the defects only.
```

**Psychology**

```text
Read every string and every notification in <feature>.
Check each against the ten rules and the guardrails in PSYCHOLOGY.md.
Then run the bad-week test: imagine five low days in a row and read what the app says on day five.
Rewrite anything that blames, alarms, compares the user with other people, or gives more than one instruction.
```

**Flow conformance**

```text
For flow <ID>, trace the code path for every branch in the chart and show me file and line for each node.
Report any branch in the code that the chart does not draw, and any branch in the chart with no code.
```

**The panel**

```text
Review the current build as each of the twenty-three lenses in PANEL.md, one at a time.
For each lens: run its test from the table, say pass or fail, and give the evidence.
Then check requirements R-01 to R-30 and report the status of each.
```

**Data integrity**

```text
For each number on <screen>, show the query that produced it and the table it came from.
Kill the app at ten random points during a sync on the test phone, reopen it, and show that every table is consistent
and no workout, goal event or seal award is duplicated.
```

### 3.2 The craft bar

A build passes only when every line is true.

- [ ] **Every state is designed.** Empty, loading, calibrating, stale, offline and error each have real content. No bare spinner, no blank area.

- [ ] **Numbers never jump.** Every changing number animates from its previous value in fixed-width digits.

- [ ] **One name per thing.** The glossary below is the only vocabulary on screen.

- [ ] **Hard days work.** A day with no data. A 200% goal. A night split in two. A nap. Sleep across midnight. A 26-hour travel day. Three overlapping workouts. A night without HRV.

- [ ] **Time is right.** 12 and 24-hour formats, week start, and time zone changes all behave.

- [ ] **Long text fits.** Hindi strings and 200% text reflow without clipping.

- [ ] **Back always works.** The system back gesture leaves every screen and sheet the way it was entered.

- [ ] **The app remembers.** After the system kills it, it reopens on the same screen at the same scroll position.

- [ ] **Nothing shifts.** Cold start draws the last known data in place, and new data glides in without moving the layout.

- [ ] **Scrolling feels native.** The hero collapses and expands in step with the finger, and pull to sync works only at the top.

- [ ] **Haptics fire once.** Each has a cause and none doubles up.

- [ ] **Settings are complete.** Units, time format, week start, theme, haptics, sound, each notification kind, anchors, data and privacy.

- [ ] **Every score explains itself.** The Explain sheet exists on all of them.

- [ ] **Budgets hold.** Spec 10.5 is met on the mid-range test phone.

- [ ] **The code is clean.** Strict TypeScript, no lint warnings, no dead code, no console output in release.

- [ ] **Upgrades are safe.** Database migrations are tested from every earlier version, and an engine version bump recomputes history.

- [ ] **Nothing is fake.** No placeholder text, no sample numbers, no feature that only looks finished.

### 3.3 Glossary

| Word on screen | Meaning | Never call it |
| --- | --- | --- |
| Readiness | The morning recovery score | Recovery, score |
| Load | The 0 to 21 effort score | Strain, exertion |
| Burn, Zone, Hours | The daily three | Rings, Move, Exercise, Stand |
| Usual | The user's own baseline for a metric | Normal, average, typical |
| Today's one | The day's single action | Task, challenge, mission |
| Day mark | The sun on a day that went better | Streak, win |
| Momentum | The 7-day trend of day scores | Score, level |
| Seal | An earned award | Badge, medal, trophy |
| Record | A personal best | PR, PB |
| Pause | A day excluded on purpose | Skip, cheat day |
| Quiet mode | Guidance without numbers | Zen, focus |
| Notes | Text written by an on-device model | AI, coach, assistant, insight |

**Words added in version 3**

| Word on screen | Meaning | Never call it |
| --- | --- | --- |
| Vitals notice | Overnight signals outside the usual range | Alert, warning, illness, body notice |
| What was different | Up to three stored facts beside a low Readiness | Reasons, causes, why |
| Morning feel | The one-tap answer after the reveal | Mood score, rating |
| Focus | The one direction chosen for four weeks | Programme, challenge |
| Hold | A focus that lowers targets on purpose | Break, easy mode |
| Experiment | A 14-day test of one change | Trial, study, A/B test |
| Clear change, No clear change | The two verdicts of an experiment | Proven, works, failed |
| Comeback | The scaled first week after a gap | Recovery plan, restart |
| Event plan | Weekly effort leading to a dated event | Training plan, programme |
| Fitness check | A monthly self-test | Test, assessment, exam |
| Brisk minutes | Minutes at 100 steps or more | Cardio minutes |
| Counted by pace | Zone minutes credited from steps | Estimated, fallback |
| Longest sit | The day's longest still stretch | Sedentary time, inactivity |
| Week minutes | Moderate minutes plus twice the vigorous ones | Active minutes, points |
| Body log | Weight, waist and blood pressure entries | Weight tracker, body goals |
| Travel | The chip shown while Travel mode is on | Jet lag mode |
| Report | The PDF for a doctor | Medical report, health record |

**Words added in version 5**

| Word | Meaning |
| --- | --- |
| Energy | The 0 to 100 estimate of what is left in the day (F-33). Never "battery", never "bank" |
| Food log | The list of what was eaten. Never "diet" or "calorie counter" |
| Resting need | The energy the body uses at rest, from Mifflin-St Jeor. The floor under the energy goal |
| Net energy | Energy eaten minus energy used, an estimate |
| Plants | Vegetables and fruit, in grams |
| Routine | A saved list of exercises with sets, reps and rest |
| Planned session | A routine or structured workout on a date |
| Freshness | The 0 to 100 estimate of how rested a muscle group is |
| Structured workout | A workout with a goal, intervals, a pacer or alerts |
| Technical report | The file with logs and versions and no health data |
