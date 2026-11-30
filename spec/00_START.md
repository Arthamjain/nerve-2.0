# Ojas: start here

Read this file once at the start of each phase. `CLAUDE.md` is the short form that loads every session.

## 1. What is being built, and for whom

**Product.** Ojas reads a person's Google Fitbit Air data, scores it on the phone with fixed, tested rules, and turns it into one glance and one action a day. Data presentation follows Whoop's grammar. Interaction and motion follow Apple's fluid interface principles. The look is its own: the Horizon design language, true black, Khand and Hind.

**Audience.** People working to become very good at something: a student before an exam, a founder, a doctor in training, an athlete, a musician. They do not want a health hobby. They want steady energy, sound sleep and fitness that lasts, so the main work goes better.

**Promise.** One minute a day. Open, see how the body is, take one action, close. Everything else is optional depth.

**The test for every decision.** Does this help the user do their main thing better tomorrow? If not, it does not ship.

**Hard limits.** No AI coach, chat or generated text, except the optional Models screen in Settings. No server. No account. No diagnosis. No guilt.

## 2. How the user should feel

Each feeling has levers you build and a check you can run. A screen that fails its check is not done.

| ID | Moment | The user should feel | Levers | Check |
| --- | --- | --- | --- | --- |
| FT-01 | Opening the app | Oriented in two seconds | One hero. Stored data drawn first. Freshness chip. No badges or counts | Five-second test: hide the screen after 5 s. A tester names the Readiness band, Load against target and hours slept |
| FT-02 | Morning reveal | A small ritual, not a verdict | Rise and settle motion. One medium haptic as the numeral lands. Guidance line arrives last and stays | Timeline in PARAMS_MOTION M-01 matches at 0.1× speed |
| FT-03 | A low score | Looked after, not graded | Band colour on the numeral only. Action before explanation. Facts, never causes. No warning icon | COPY section 3 strings only. No fill in `ready.low` larger than the numeral |
| FT-04 | Being offered a plan | In control | Accept, swap or decline on every proposal. Nothing changes a target without a tap | Each proposal flow has all three exits (FLOWS B8, C4, I5, I9, I10) |
| FT-05 | During the day | Progress is visible, finishing is clear | Pillars. "12 minutes to go" from 70% full. One goal moment of at most 1.2 s, then quiet | Goal moment plays once per goal per day (`goal_event` unique key) |
| FT-06 | Earning something | Proud, once | Celebration plays one time. At most two per app open. No repeat on reinstall | `celebration_queue` empties. A second open shows none |
| FT-07 | Evening | Allowed to stop | No movement prompt after 8 pm. Tonight card counts down. Finished pillars rest | Notification log shows no movement kind after 20:00 local |
| FT-08 | A bad week | The app is on my side | Day five reads like day one. Pause, Hold and quiet mode are one tap away | Bad-week script in QA section 2 passes |
| FT-09 | Reading any number | I can see how this works | Explain sheet on every score. Estimates labelled. Late data labelled | Every score screen has test ID `explain-open` |
| FT-10 | Any touch | Instant | First visual change within one frame. No network wait before a response | Budgets PF-01 to PF-10 in PARAMS_MOTION |
| FT-11 | Arranging Today | This is mine | Edits save at once. Layout survives restart, update and import | FLOWS H10 test: kill, reopen, identical layout |
| FT-12 | A Big day | Ready, not judged | Scores hidden by default. One guidance line. No prompts before the event | FLOWS I23 test |
| FT-13 | Coming back after a gap | Welcome back | No recap of what was missed. Comeback plan offered once | No string contains "missed", "streak lost" or "you haven't" |
| FT-14 | Logging food | Quick and neutral | A stored food logs in three taps. No red, no count of what is "left", no word about the food | QA-13 step 3 |
| FT-15 | A strength session | Nothing in the way | One tap per set. Last time's numbers already there. A killed app loses nothing | QA-14 steps 2 and 3 |

## 3. How to work

### 3.1 Session protocol

1. `CLAUDE.md` loads by itself. Read `docs/PROGRESS.md`. It names the next task.
2. Open that task card in `spec/TASKS.md`. Read only the sections in its `Read` line. Use a subagent for any wider search, so the main context stays small.
3. If the task changes more than three files, write a five-line plan in `docs/PROGRESS.md` under the task before coding. Do not wait for approval.
4. Tests first. Then code. Then `npm run check`.
5. Record evidence in `docs/PROGRESS.md`: the commands and their last result lines. For a screen, add a screenshot path under `docs/evidence/`.
6. Commit once per task: `T-0xx: title`.
7. Set `Next:` in `docs/PROGRESS.md`. Start the next task, or stop if the context is past about 60% full. State lives in files, so a new session loses nothing.

### 3.2 Definition of done, for any task

- [ ] Every item in the card's `Done when` list is true, with evidence.
- [ ] `npm run check` passes with no skipped test.
- [ ] No TODO, placeholder or sample value outside `packages/sources/demo`.
- [ ] New strings exist in `en.json` and `hi.json`. New tokens exist in `horizon.json`.
- [ ] Each flow touched has a test named `flow.<ID>` that walks every branch, failure exits included.
- [ ] Each control added carries a `flowId` prop naming its flow.
- [ ] A screen task: six states reachable from the dev menu, screen reader order checked, reduced motion checked.

### 3.3 Reviews

At each phase gate, run `/review`. It starts the `spec-reviewer` subagent in a fresh context with the diff and the gate list. Fix only findings that break a requirement, a flow, a parameter or a test. Ignore style opinions. Do not add abstraction or defensive code a finding did not need.

### 3.4 Things only the owner can do

These never block the build. If one is missing, add it to `docs/HUMAN_TODO.md` and continue on the demo source.

| ID | Owner task | Needed by | Until then |
| --- | --- | --- | --- |
| HUMAN-01 | Create a Google Cloud project, enable the Google Health API, add the three read-only scopes, set the consent screen to In production, create an Android OAuth client for package `app.ojas.mobile` with the debug signing certificate, and put the client ID in `apps/mobile/.env` as `GOOGLE_CLIENT_ID` | T-008 | Sign-in screen shows "Not set up on this build" and Demo is the only source |
| HUMAN-02 | Wear the Air day and night, keep Google Health syncing | T-053 | Verification against Google Health is skipped and listed |
| HUMAN-03 | Install the development build on a phone and review motion on it | Phase 2, 5 gates | Emulator frame-time capture is the evidence |
| HUMAN-04 | Put the earlier research file in the repo as `spec/ANNEX.md` | T-022 | The correction rules in PARAMS_ENGINE section 3 are used |
| HUMAN-05 | Review the Hindi strings | Before release | Strings ship as written |
| HUMAN-06 | Unzip `ojas-screens.zip` so the eighteen images sit in `spec/screens/` and the fonts in `spec/screens/fonts/` | Phase 2 | `PARAMS_DESIGN.md` gives every size, so screens are built from it alone. Fonts come from D-33 |
| HUMAN-07 | Put a contact email for food lookups in `apps/mobile/.env` as `FOOD_CONTACT`. Open Food Facts asks apps to identify themselves | T-095 | The request header reads `Ojas/1.0` with no contact. If lookups are refused, the food log runs on My foods |
| HUMAN-08 | If you want home foods preloaded, import a CSV of a published food table into My foods | Any time | People add their own foods once and reuse them |

## 4. How to decide without asking

Use these in order. The first that applies wins.

1. **The spec answers it.** Search `/spec` for the term. Follow the order of authority in `CLAUDE.md`.
2. **It is tagged DECISION.** It is already decided. Implement it as written, as a named constant. Never change it.
3. **It is tagged VERIFY.** Implement it as written, behind a named constant or adapter. Add a row to `docs/VERIFY.md`. If the live API or official documentation contradicts it, the live source wins: change the adapter, record it in `docs/DEVIATIONS.md`, and continue.
4. **A package is missing, unmaintained or incompatible.** Use the fallback in section 6. Record it.
5. **A value is not given anywhere.** Take it from the nearest sibling in `horizon.json` or `PARAMS_*.md`. Stay on the 4-point grid and the existing motion tokens. Record the value you chose.
6. **Two readings are possible.** Choose the one that shows less, moves less and stores more. Record it.
7. **A flow lacks a branch you hit.** End that branch in the nearest named state from SPEC 8.3 with one user action. Add the branch to `docs/DEVIATIONS.md` under "Flow gaps". Never invent a new screen.
8. **Something needs the owner.** Section 3.4. Never stop.

## 5. Decision register

Questions a builder would ask, already answered. Each is final.

| ID | Question | Answer |
| --- | --- | --- |
| D-01 | Platforms | Android first. iPhone is Phase 6, from the same code |
| D-02 | Minimum Android | API 28 (Android 9). Target the latest stable SDK |
| D-03 | Package manager | npm workspaces. Node current LTS. Pin exact versions after first install |
| D-04 | Expo SDK | Latest stable at T-001. No upgrade inside a phase |
| D-05 | App id and name | `app.ojas.mobile`, display name Ojas. Both live in one config file |
| D-06 | Navigation | Expo Router. Tabs: `today`, `body`, `move`, `you`. The add button opens a sheet, not a route |
| D-07 | Source of truth | SQLite. Zustand holds only momentary interface state (open sheet, drag position). No number is ever read from Zustand |
| D-08 | Row IDs | ULID strings for rows Ojas creates. Google's own id where one exists |
| D-09 | Time | Store `utc_ms` (integer) and `offset_min` (integer). Civil date = date of `utc_ms + offset_min × 60000`. One module, `packages/engine/src/time.ts`, does all date work. No date library in the engine |
| D-10 | Stored units | kg, cm, km, kcal, bpm, ms, °C, minutes. Convert only at display |
| D-11 | Languages | English and Hindi. Follow the system language, else English |
| D-12 | Week | Starts Monday by default. ISO week keys, written `2026-W48` |
| D-13 | Default anchors | Wake 07:00, lunch 13:00, end of work 18:00, bedtime 23:00, until the user sets them |
| D-14 | Default work days | Monday to Friday |
| D-15 | Notifications on by default | Readiness ready, bedtime reminder, goal reached, vitals notice, sync problem. All others off until the user turns them on |
| D-16 | Haptics and sound | Haptics on. Sound off |
| D-17 | Theme | Black. Light is a setting. The sunrise and sunset switch is off |
| D-18 | Today layout | Essentials preset, dial at Compact |
| D-19 | Sex not given | Profile offers male, female, prefer not to say. For the third: TRIMP uses a = 0.75 and b = 1.795, the walk test uses 0.5, and fitness level shows no percentile |
| D-20 | Age under 18 | Ages 13 to 17: Vitality Age, the fitness percentile, fitness checks and experiments are hidden. Base sleep need is 540 minutes. Every Explain sheet adds the line `explain.adultdata`. Food energy numbers are hidden (R-32). Under 13: onboarding ends on `onb.age.min` and nothing is stored |
| D-21 | Retention | `hr_raw` 3 days plus workouts. `raw_payload` 30 days. `notification_log` 90 days. Sync log 30 days. Everything else kept |
| D-22 | Database | One file, `ojas.db`. WAL mode. Foreign keys on. Numbered migrations, each tested from every earlier version |
| D-23 | Encryption | SQLCipher if `expo-sqlite` offers it at build time. If not: app-private storage, and Settings > Privacy says "Stored on this phone, protected by the phone's lock" |
| D-24 | Seal rendering | `packages/tokens/shaders/seal.sksl`, as shipped. It draws the medallion with a scalloped rim, a relief motif, two lights, tilt and the ink strike. No second graphics engine |
| D-25 | Charts | Custom Skia. No chart library |
| D-26 | Orientation | Portrait only |
| D-27 | Demo data | Seed 42. 180 days ending today. The last day equals the sample day in SCREENS (PARAMS_ENGINE section 8) |
| D-28 | Randomness | Only through a seeded generator (mulberry32). Permutation tests seed from the date range, so results repeat |
| D-29 | Band and number | Compute the band from the rounded number on screen |
| D-30 | Goal met | Raw value ≥ target. Shown percent is rounded down, so 99.6% reads 99 |
| D-31 | Maps | A Skia polyline of the route on plain ground with start and end dots. No map tiles, so no tile provider is needed |
| D-32 | Icons | `phosphor-react-native`, regular weight. If it fails to build: draw the icons in PARAMS_DESIGN section 6 as Skia paths |
| D-33 | Fonts bundled | Khand-SemiBold, Hind-Regular, Hind-Medium, Hind-SemiBold, from the Google Fonts repository folders `ofl/khand` and `ofl/hind` |
| D-34 | Sign-in fallback | Try in this order, moving on only when the one before is refused by Google: (1) `@react-native-google-signin/google-signin` with the three scopes. (2) `react-native-app-auth` with PKCE and no client secret. (3) Health Connect as the source on Android. (4) Demo. The token broker in SPEC 5.5 step 4 is not built, because it is a server. Record which path works in `docs/VERIFY.md` |
| D-35 | Plan approval | None. Write the plan in `docs/PROGRESS.md` and proceed |
| D-36 | Branches | One branch per phase, `phase-N`. Merge to `main` when the gate passes |
| D-37 | Exercise library | Bundle the text of `yuhonas/free-exercise-db` if its licence is confirmed as public domain at T-098. No images. If not confirmed: the 48 core exercises in SPEC 17.6 plus custom exercises. The 48 are always present under the ids in 17.6 |
| D-38 | Food data | Open Food Facts for packaged foods, behind its own consent. Ojas ships no nutrient values. A cached food older than 180 days is refreshed the next time it is looked up |
| D-39 | Muscle board | Fourteen rows with bars. No body drawing, so no anatomy asset is needed |
| D-40 | Barcode formats | EAN-13, EAN-8, UPC-A, UPC-E |
| D-41 | Spoken lines | The system text-to-speech voice in the app's language. If no Hindi voice is installed, English lines are spoken |
| D-42 | Food and plate units | Grams and kcal for food. Plates follow the weight unit: the kg set in E-67, or a 45 lb bar with 45, 35, 25, 10, 5 and 2.5 lb plates |
| D-43 | Order of version 5 | Phase 5B, after Phase 5. The strap and glucose are in the optional Phase 6 |
| D-44 | Palette | Six colours in three families (`VISUAL.md` 3.2). `burn`, `zone` and `hours` share one value on purpose. Do not give them separate hues, and do not add a seventh colour |
| D-45 | Shaders | `skywash.sksl`, `arc.sksl` and `seal.sksl` are used as shipped. They were compiled and rendered before delivery. Changing one follows SH-01. The `.sksl` files are the source: a small build script writes their text into `packages/tokens/src/shaders.ts`, which the app imports |
| D-46 | Depth | One light from the upper left (`VISUAL.md` 4.1). No shadows, no blur behind panels, no glass |

## 6. Dependencies and fallbacks

Install only these. Latest stable release of each. Check that each is maintained before installing.

| Purpose | Package | If unavailable or broken |
| --- | --- | --- |
| Shell | `expo`, `expo-router`, `typescript` | None. Required |
| Graphics, motion, gestures | `@shopify/react-native-skia`, `react-native-reanimated`, `react-native-gesture-handler` | None. Required |
| Storage | `expo-sqlite`, `drizzle-orm`, `drizzle-kit` | Plain `expo-sqlite` with hand-written SQL in `packages/store` |
| Small preferences | `react-native-mmkv` | The `settings` table |
| Interface state | `zustand` | React context |
| Sign-in | `@react-native-google-signin/google-signin`, `expo-secure-store`. Second choice `react-native-app-auth` | D-34 |
| Background | `expo-background-task`, `expo-notifications` | Sync on open only. Local notifications scheduled while the app is open |
| Device | `expo-haptics`, `expo-location`, `expo-local-authentication`, `expo-speech`, `expo-sharing`, `expo-print`, `expo-file-system`, `expo-document-picker` | Hide the one feature that needs it. Record it |
| Lists | `@shopify/flash-list` for lists over 200 rows | `FlatList` |
| Icons | `phosphor-react-native` | D-32 |
| Widgets | `react-native-android-widget` | Skip widgets. Record it |
| Health Connect, Phase 6 | `react-native-health-connect` | Skip |
| On-device models, Phase 6 | `llama.rn` | Skip the Models screen |
| Engine tests | `vitest`, `fast-check` | None. Required |
| App tests | `jest`, `@testing-library/react-native`, Maestro CLI | Component tests only |
| Flow check | `mermaid`, `jsdom` (dev) | None. Required |
| Barcode | `expo-camera` | A field to type the barcode |
| Phone calendar | `expo-calendar` | Hide "Add to phone calendar". Plans stay in Ojas |
| Screen awake | `expo-keep-awake` | Skip |
| Wake alarm | `expo-intent-launcher` | Hide Set alarm |
| Workout in the background | `expo-task-manager` with `expo-location` | Track only while the app is open, and say so on the workout screen |
| Strap, Phase 6 | `react-native-ble-plx` | Skip F-42 |

Anything else needs a line in `docs/DEVIATIONS.md` saying which task needed it and why nothing above could do the job.

## 7. Repository additions

SPEC 11.2 gives the layout. Add these.

```
CLAUDE.md
.claude/settings.json
.claude/skills/{task,check,review}/SKILL.md
.claude/agents/spec-reviewer.md
.claude/rules/{engine,ui}.md
spec/                         every file from the bundle, plus spec/screens/*.png
scripts/check-flows.mjs       parse and lint every chart, write docs/flows-index.json
scripts/lint-tokens.mjs       fail on a hard-coded colour, size, duration or string in apps/mobile/src
scripts/lint-strings.mjs      fail on a banned word from COPY section 2, or a key missing in one language
scripts/check-contrast.mjs    AX-07 on both themes
scripts/check-vectors.mjs     fail if vectors.json was edited
scripts/check-clean.mjs       fail on TODO, placeholders and skipped tests
scripts/stop-gate.mjs         the Stop hook in .claude/settings.json
tools/ref_engine.py           the reference arithmetic that produced vectors.json
packages/engine/test/vectors.json
packages/tokens/horizon.json
packages/tokens/shaders/{skywash,arc,seal}.sksl
apps/mobile/src/i18n/{en,hi}.json
docs/PROGRESS.md  DEVIATIONS.md  VERIFY.md  HUMAN_TODO.md  evidence/
```

## 8. Corrections this file makes to the older parts

The older parts were written across three versions. Where they differ from this list, this list is right.

| Older text | Correct rule |
| --- | --- |
| Any older line about waiting for approval or reading all of `/spec` | Already removed from the older parts. D-35 and section 4 apply |
| Numeral drawn 22 above the line in the images | It rests on the line: baseline 2 above it (SPEC 9.5, PARAMS_DESIGN C-01) |
| "Value and target sit under each pillar" (SPEC 9.5) | Beside each pillar, as in image 01 and PARAMS_DESIGN C-06 |
| Tab bar 78 tall in the images | 64 plus the bottom inset (L-13) |
| Sleep need "stays within base and base + 120" (SPEC 11.7) | Within base − 60 and base + 120, because a nap can lower it |
| Seal engine "WebGPU or OpenGL" (SPEC 10.7) | D-24 |
| Maps "MapLibre with an open tile source" (SPEC 11.1) | D-31 |
| Card padding and button height as drawn in the images (18 and 44) | 16 and 48, from the tokens |
| Sky wash at 22% in the images | 14%, from SPEC 9.5 |
| The eight-hue palette of versions 1 to 5, in any older sentence | The six colours in `VISUAL.md` 3.2 and SPEC 9.2 |
| "The only gradient is the sky wash" | CL-17 lists the four places a gradient is allowed |
| Grey tracks under arcs and pillars | Tinted tracks, CL-15 |
| Token broker on a serverless host (SPEC 5.5 step 4) | D-34. No server is built |
| Food logging, an energy number, lab values and glucose listed as left out (SPEC 16.9, PSYCHOLOGY 5) | Reversed in version 5 with guardrails: SPEC 17.0, PANEL R-31 to R-34 |
| "No network source beyond Google unless R-14 or R-29" | R-31 adds the food lookup, under its own consent |
| The label "Share diagnostics" | "Share technical report", because the string lint rejects the stem of the first |
| Load target with no minimum width (SPEC 7.4) | The range is at least 2 wide (PARAMS_ENGINE E-21) |
| Experiment and insight tests left open on statistic and seed (SPEC 7.12, 16.3) | PARAMS_ENGINE E-42, E-43 and EN-09 |
| Sample day score 0.74 (SCREENS) | 0.75. Sleep performance is 420 / 480 after correction |
| Eight-week plan computed from unrounded weeks | Each week is computed from the rounded week before it (E-52). The numbers in SPEC F-17 already follow this |
