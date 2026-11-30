# Fitness App Build Spec: Whoop and Apple Fitness feature parity on Fitbit Air

Nov 28, 2026 · @Artham Jain

## 0. How to use this document

This is the single build spec for a personal fitness app, working name **Ojas**, that reads Google Fitbit Air data and gives it the feature depth of the Whoop app and the Apple Fitness app. Hand the whole document to Claude Code and tell it to start at Section 12, Phase 0. Rename the app whenever you like; the name appears in one config file.

### Version 2 pack

This document has eight tabs. Version 3 (28 Nov 2026) rechecked every tab, ran every flowchart through a parser, and added Section 16 with 32 new features. Export each one as Markdown into `/spec` under the file name shown. Your earlier Fitbit Air file goes in as `ANNEX.md`.

| Tab | File | Holds |
| --- | --- | --- |
| Spec | `SPEC.md` | Product, data route, formulas, screens, design language, motion, architecture, build plan |
| Psychology and purpose | `PSYCHOLOGY.md` | The daily loop, the ten rules, behaviour metrics, the purpose map, guardrails |
| Panel review | `PANEL.md` | Twenty-three lenses and requirements R-01 to R-30 |
| User research | `USER_RESEARCH.md` | What people love and hate, how Whoop presents data, Apple's fluid interface rules, the shot list |
| Flows | `FLOWS.md` | 94 actions as flowcharts, each parsed and linted, with the tables each reads and writes |
| Screens | `SCREENS.md` and `/spec/screens/*.png` | Original images of the key screens |
| Research library | `RESEARCH.md` | Google research, health bodies, behaviour and interface science |
| Prompts | `PROMPTS.md` | `CLAUDE.md`, build prompts, review prompts, the craft bar, the glossary |

### 0.1 Where the working rules are

`CLAUDE.md` at the repository root and `spec/00_START.md` hold the working rules. `spec/TASKS.md` holds the order of work. Anything tagged VERIFY is handled by `00_START.md` section 4: build it as written behind a named constant, log it, and let the live API win where it differs.

### 0.2 What "clone" means in this spec

| Layer | Rule |
| --- | --- |
| Features and behaviour | Match both reference apps one for one wherever Fitbit Air data supports it. Section 6 lists every feature and its status. |
| Scores | Same idea and same scale as the reference: a 0 to 21 load scale, a 0 to 100 percent recovery score, three daily goals. Whoop and Apple do not publish their formulas, so Section 7 builds each score from published sports science. |
| Interaction and motion | Same grammar: dials on the home screen, swipe between days, arcs that fill on open, numbers that count up, a haptic when a goal closes. |
| Name, logo, icon, colour, artwork, wording | Original. No Whoop or Apple names, logos, ring artwork, award medal designs, screenshots or copied help text anywhere in the product. |

The last row is deliberate. Both stores reject look-alike apps and both companies protect their marks and artwork (Section 14). An original skin costs nothing in function, and it lets you publish or sell the app later.

### 0.3 Ground rules for the build

1. Real data only. Every number on screen traces to a stored sample or a Section 7 formula. Seeded demo data sits behind a `DEMO_MODE` flag and shows a visible Demo badge.
2. Missing data shows as missing. A score with too little input shows a dash and the reason. It never shows a guess.
3. Every score has a "How this is calculated" sheet listing its inputs, today's values and the personal baseline.
4. Metric engine first, tests first. No screen for a score ships before its unit tests pass against the worked examples in Section 7.
5. Wellness, not medicine. No diagnosis wording. Section 14 has the copy rules and the thresholds that tell the user to see a doctor.
6. Motion follows Section 10 and respects the system reduced-motion setting.
7. Secrets stay out of the repo. OAuth tokens are encrypted at rest.
8. One commit per finished task, tests green.

### 0.4 Tags used below

- **VERIFY**: a fact that can change. Check the live documentation at build time.
- **GAP**: a reference feature that Fitbit Air data cannot support. Section 6 gives the substitute.
- **DECISION**: a choice this spec made for you. Each one says how to reverse it.

## 1. Product definition

Ojas is a local-first phone app. It pulls Fitbit Air data from the Google Health API, scores it on the phone, and shows it through two lenses: **Body** (readiness, sleep, load, stress, vitals: the Whoop side) and **Day** (three daily goals, workouts, trends, awards: the Apple Fitness side).

### 1.1 How this relates to the earlier file

Your earlier file, `Fitbit_Air_Body_Intelligence_Spec.md`, is the science annex: the metric encyclopedia, the sensor accuracy grades and the correction layer (ADJ-01 onward). This document is the product and build spec. Give Claude Code both files. Where they disagree, this file wins on product and screens, and the annex wins on device accuracy and corrections.

### 1.2 Decisions made for you

| DECISION | Choice | Why | How to reverse |
| --- | --- | --- | --- |
| App framework | React Native on Expo, TypeScript, Android first, iOS from the same code | One language for engine, app and tests. Skia and Reanimated draw on the GPU off the JavaScript thread, which the motion in Section 10 needs | The metric engine is a pure TypeScript package with no UI imports. Any other shell (web, Flutter through a bridge, native) can reuse it |
| Data path | Google Health API called from the phone, cached in SQLite. Health Connect as a second source on Android | The API carries the most Fitbit Air data types and works on both phone platforms (Section 5) | Sources sit behind one `HealthSource` interface. Swap or add adapters |
| Server | None. Data and scoring stay on the phone | Privacy, zero running cost, and it sets up your Stage 2 on-device model | Phase 6 adds an optional sync server for friends and backup |
| Accounts | One user, no sign-up | It is a personal app | Phase 6 |
| Scores | Built from published science, with every coefficient that is my own choice marked DECISION in Section 7 | Whoop and Apple formulas are private | Each score has a version number, so a formula change recomputes history |
| Coach | No AI coach, chat or assistant. Guidance comes from fixed rules. One optional Models screen runs an on-device model | Fitbit Air owners are pushing back on AI-first health apps (User research tab). Rules are testable and never invent numbers | Flows H8 |
| Brand | Ojas, with the original identity in Sections 9 and 10 | Section 14 | Change tokens and the name in one config file |

### 1.3 Product principles

1. **One glance, one decision.** The home screen answers three questions in under two seconds: how ready am I, how did I sleep, how much should I do today.
2. **Every number explains itself.** Tap any score to see its inputs, your baseline and the formula in plain words.
3. **Honest about the hardware.** The Air syncs through Google in batches, so Ojas is never live. Each card shows when its data last arrived.
4. **Motion carries meaning.** An animation plays only when data changed. Nothing moves for decoration.
5. **Calm by default.** No streak guilt, no red badges for a rest day. Alerts are for goals reached and for body signals that need attention.

### 1.4 Out of scope

- Medical features: ECG, AFib confirmation, blood pressure and insulin resistance trends. The Air has no ECG sensor, and Google's Health Guardian outputs are not in the API (Section 5).
- Live heart rate during a workout. Third-party apps cannot read the Air over Bluetooth.
- Controlling the Air: alarms, vibration, firmware.
- A video workout library, lab tests and clinician access.

Version 2 also rules out any AI coach, chat or assistant. The single exception is the Models screen in Settings (Flows H8).

## 2. Reference teardown: Whoop

Whoop turns a screenless band's data into three daily scores and builds coaching around them. This section lists what the app does, so Section 6 can map each item to Fitbit Air data. Facts come from Whoop's own pages, read on 28 Nov 2026.

### 2.1 The three core scores

| Score | Scale | What Whoop says goes in | Bands |
| --- | --- | --- | --- |
| Recovery | 1 to 99%, each morning ([App Store listing](https://apps.apple.com/app/id933944389)) | HRV, resting heart rate, sleep and respiratory rate ([Recovery 101](https://www.whoop.com/ch/pt/thelocker/how-does-whoop-recovery-work-101/)) | Green 67 to 99, yellow 34 to 66, red 1 to 33 |
| Strain | 0 to 21, for the day and for each workout | Cardiovascular load and muscular load. The scale is modelled on Borg's exertion rating and gets harder to raise as it climbs ([Strain 101](https://www.whoop.com/au/en/thelocker/how-does-whoop-strain-work-101)) | Light 0 to 9, moderate 10 to 13, high 14 to 17, all out 18 to 21 ([Whoop developer docs](https://developer.whoop.com/docs/whoop-101)) |
| Sleep | 0 to 100% | Since 2025: sufficiency against need, consistency, efficiency and sleep stress ([2025 launches](https://www.whoop.com/us/en/thelocker/everything-whoop-launched-in-2025/)) | None published |

### 2.2 Feature inventory

| Feature | What it does |
| --- | --- |
| Strain Target | A recommended strain range for today, set from the morning's Recovery |
| Sleep Planner | Works out the sleep needed tonight from habits, schedule and goals, and recommends a bedtime. A haptic alarm wakes you at a set time or when rested |
| Stress Monitor | A 0 to 3 score. The current reading is compared with a 14-day baseline, and motion separates exercise from other stress ([How it works](https://www.whoop.in/pages/how-it-works)). Breathwork sessions sit beside it |
| Health Monitor | Nightly vitals (respiratory rate, blood oxygen, resting heart rate, HRV, skin temperature) against your own typical range |
| Health tab | One place for cardiovascular fitness and long-term metrics |
| Healthspan | "Whoop Age" and "Pace of Aging" from nine inputs: sleep consistency, sleep duration, time in zones 1 to 3, time in zones 4 to 5, strength activity time, steps, VO2 max, resting heart rate and lean body mass. It uses six months of data and updates weekly ([Healthspan](https://www.whoop.com/us/en/thelocker/healthspan/)) |
| VO2 max and heart rate zones | A fitness estimate and time in five zones |
| Journal | A daily log of behaviours such as caffeine, alcohol and late meals. Voice or text entry since April 2026 |
| Behaviour insights | After a behaviour has at least 5 "yes" and 5 "no" entries inside 90 days, the app shows how it relates to Recovery. Calendar views show the habit over time ([2026 updates](https://www.whoop.com/us/en/thelocker/2026-whats-new/)) |
| Weekly Plan | Weekly goals for strain, sleep and strength activity time, with a weekly recap |
| Strength Trainer | Logs sets, reps and weights, estimates muscular load, keeps exercise history and personal records, and can generate a workout |
| Workout auto-detect | Detects workouts of 10 minutes or more and names the activity type |
| Activity share card | A shareable graphic of distance, duration and pace for GPS activities |
| AI coach | Answers questions from your own data, keeps an editable memory of goals and routines, and gives jet lag guidance after a time-zone change |
| Cycle tracking | Cycle phase insights, symptom logging and predictions |
| Integrations | Strava import and export |
| Widgets | Lock-screen and home-screen widgets for sleep, recovery and strain |
| Community | Teams and leaderboards. VERIFY the current form |
| ECG, blood pressure, lab panels | Medical-tier features. Out of scope for Ojas (Section 1.4) |

### 2.3 Interaction grammar to match

1. Home opens on today with the three scores in one view. Tapping a score opens its detail.
2. A day strip or a swipe moves through past days, and every card follows the selected day.
3. Each detail screen has the same order: score, contributors with today's value against baseline, then trend charts for week, month and six months.
4. One add button logs an activity, a journal entry or a manual sleep.
5. A list of key metrics on home that the user can reorder and edit.
6. A morning check-in prompts the journal once Recovery is ready.

These are behaviour patterns. Layout and artwork in Ojas come from Section 9. VERIFY the current Whoop flow on a real install before Phase 3 (Section 13).

## 3. Reference teardown: Apple Fitness with an Apple Watch

Once a watch is paired, Apple Fitness becomes a daily goals app: three goals to close, a workout history, long-run trends, awards and friends. Facts come from Apple's own pages, read on 28 Nov 2026. Items I could not open a source for are tagged VERIFY.

### 3.1 The three daily goals

| Goal | What it counts | Default |
| --- | --- | --- |
| Move | Active calories burned | Personal, set at setup. VERIFY |
| Exercise | Minutes at or above a brisk walk | 30 minutes. VERIFY |
| Stand | Hours in which you stood and moved for at least a minute | 12 hours. VERIFY |

With a watch paired, the iPhone shows all three goals. Without one it shows Move only, estimated from steps and workouts ([Apple design guidelines](https://developer.apple.com/design/human-interface-guidelines/activity-rings)). Goals can be changed per weekday and paused for a rest or sick day. VERIFY.

### 3.2 Feature inventory

| Feature | What it does |
| --- | --- |
| Summary tab | A stack of cards the user chooses and reorders: activity, workouts, mindfulness sessions, trends, awards, training load ([App Store listing](https://apps.apple.com/app/id1208224953)) |
| Activity history | A month calendar with one small goal graphic per day. Tapping a day opens hourly bars for each goal |
| Workouts | History of every workout with pace, distance, heart rate, calories, splits, zones and route map. iOS 27 lets you sort finished workouts by type ([Macwelt](https://www.macwelt.de/article/3165388/ios-27-das-ist-neu-in-health-und-fitness.html)) |
| Live workout view | Watch metrics mirrored on the phone during a workout. Goal-based and custom interval workouts |
| Trends | The last 90 days compared with the last 365, per metric, with an arrow up or down. Needs 180 days of activity to start ([iPhone User Guide](https://support.apple.com/en-lamr/guide/iphone/iph4c34a8a95/16.0/ios)) |
| Training load | Each workout gets an effort rating you can edit. The last 7 days are compared with the previous 28 and classed from well below to well above ([Apple Watch User Guide](https://support.apple.com/guide/watch/apde4c07a6cf)). Load is effort times duration, and it needs 28 days to settle ([DC Rainmaker](https://dcrainmaker.com/2024/06/apples-new-watchos-11-trainining-load-turn-by-turn-trail-routes-and-more.html)) |
| Vitals | Overnight heart rate, breathing rate, wrist temperature, blood oxygen and sleep duration against a typical range. Outliers are flagged |
| Sleep score | 0 to 100: duration 50 points, bedtime consistency 30 (against the last 13 nights), interruptions 20. Levels: very low 0 to 40, low 41 to 60, OK 61 to 80, high 81 to 95, very high 96 and up ([Apple Watch User Guide](https://support.apple.com/guide/watch/apded441a669)) |
| Cardio fitness | A VO2 max estimate with a level for your age and sex, and heart rate recovery after workouts. VERIFY |
| Awards | Collectable badges for goal streaks, personal bests, monthly challenges and limited events, shown as 3D objects |
| Sharing | Friends see each other's daily progress and workouts. Seven-day competitions score points from goal progress. VERIFY the scoring rule |
| Workout Buddy | Spoken encouragement during a workout, built from the current session and your history. watchOS 27 adds progress insights for pace, distance and duration ([MacRumors](https://www.macrumors.com/2026/06/08/watchos-27-workout-buddy-upgrades-better-sleep-tracking/)) |
| Steps and distance | Daily totals. iOS 27 and watchOS 27 sync the step count between Health and Fitness ([Apple](https://support.apple.com/149077)) |
| Widgets and lock screen | Daily goal progress on the home screen, lock screen and watch face |
| Fitness+ | Video workouts and meditations. Out of scope |

### 3.3 Interaction grammar to match

1. The day's goals live in one compound graphic that fills through the day. It is the first thing on screen.
2. Closing a goal plays a short celebration with a haptic. Closing all three plays a bigger one.
3. Summary is cards, and the user decides which cards exist and in what order.
4. Trends show direction first (arrow), number second, then one line on what would turn the arrow.
5. Awards are objects you can turn and inspect, and earning one is an event with its own animation.
6. Workout detail reads top to bottom: headline stats, splits, heart rate with zones, map.
7. The calendar makes a month readable at a glance: one tiny graphic per day.

Ojas matches each behaviour with its own graphics. Apple's guidelines bar apps from copying or adapting its ring design, so the Ojas daily goals use a different form (Sections 9 and 14).

## 4. Reference teardown: the pulse repo

[adityaongit/pulse](https://github.com/adityaongit/pulse) already does the Whoop half of this project for Fitbit Air, as a self-hosted web app. I cloned it on 28 Nov 2026 (last commit 21 Oct 2026) and read its code and docs. Its biggest value to Ojas is its record of how the Google Health API behaves in practice.

### 4.1 What it is

| Item | Detail |
| --- | --- |
| Form | A Next.js 16 web app with a sync worker, backed by Postgres, run in Docker behind HTTPS. A Capacitor shell in `mobile/` opens your server in a WebView. A separate Android app, Pulse Mobile, scores on the phone from Health Connect with no server |
| Stack | React 19, TypeScript, Drizzle, better-auth, Tailwind 4, Radix and shadcn components, Recharts, Vitest, Playwright |
| Data | Google Health API v4 through Google OAuth, 13 scopes, raw payloads archived, a demo mode with 180 days of seeded data |
| Features | Sleep, Recovery and Strain with a Strain Target. Pulse Age, Stress Monitor, Energy Bank, Health Monitor, Journal with behaviour insights, Trends, Reports, a customisable dashboard, and an optional AI coach that uses your own API key |
| Scoring | A TypeScript port of [noop](https://github.com/ryanbr/noop)'s Kotlin engine. Strain is heart rate reserve scored by Edwards zones or Banister TRIMP, mapped by a log curve to 0 to 21. Recovery is a weighted sum of z-scores (HRV 0.55, resting heart rate 0.20, sleep 0.15, respiratory rate 0.05, skin temperature 0.05) passed through a logistic, with bands at 34 and 67 |
| Look | Its README says the interface is inspired by the Whoop app's look and flow |
| Licence | PolyForm Noncommercial 1.0.0, for pulse and for noop. Use, change and share for noncommercial purposes. No selling and no use inside a commercial product |

### 4.2 What Ojas takes from it

- **The API field notes** in `docs/data-notes.md` and `docs/research/google-health-coverage.md`. Section 5 folds them in. The repo marks most of them "unconfirmed on the Fitbit Air", so Ojas runs its own probe first (Phase 0).
- **The probe idea.** A script that pulls seven days of every data type, prints field paths and counts, and never prints a reading.
- **Demo mode.** Seeded data behind a flag, so every screen can be built and tested before your Google access works.
- **Raw payload archive plus a scoring version.** Keep what Google sent, and stamp every stored score with the formula version that produced it.
- **"Google's value first."** Where the API already gives a number (resting heart rate, nightly HRV, VO2 max, skin temperature baseline), use it. Compute only what Google does not expose.
- **One finding worth knowing early:** Google's daily heart rate zone record carried the same 30 and 220 bpm end points for every account they checked, so it cannot stand in for a personal maximum heart rate.

### 4.3 What Ojas does differently

| Area | pulse | Ojas |
| --- | --- | --- |
| Where it runs | Your server plus a browser or WebView | On the phone. No server |
| Graphics | Web charts in a WebView | GPU-drawn Skia canvases with Reanimated, for the motion in Section 10 |
| Scope | Whoop-style scores | Those, plus the Apple Fitness half: daily goals, calendar, trend arrows, awards, share cards, widgets |
| Look | Close to Whoop | Its own identity (Section 9) |
| Engine | Ported from noop | Written fresh from the papers in Section 7, with the Fitbit correction layer from your annex |
| Licence position | Noncommercial only | Yours. No inherited limits, so long as no pulse or noop code is copied in |

If Ojas stays personal and noncommercial, reading pulse for ideas is fine and its licence allows reuse with its notices kept. If you may ever sell Ojas, keep Claude Code away from copying pulse or noop source. I am not a lawyer, so read the licence text before relying on either path.

## 5. Fitbit Air and the data pipeline

The Air cannot talk to a third-party app. Its data reaches Ojas only after it syncs to the Google Health app, and the Google Health API is the main door. Google turned the old Fitbit Web API off at the start of November 2026, and its endpoints now answer "410 Gone" ([About the Google Health API](https://developers.google.com/health/about)). Ignore every tutorial written for the Fitbit Web API.

### 5.1 Device facts that shape the app

- Screenless band with optical heart rate, accelerometer, gyroscope, red and infrared sensors for blood oxygen, and a skin temperature sensor. No ECG, no EDA stress sensor, no altimeter, no GPS. Details and sources are in your annex, Section 1.
- It syncs through the Google Health app in batches, roughly every 15 minutes when the phone is in range. Ojas therefore always shows data with a delay.
- The October 2026 update raised automatic workout detection to more than 100 activity types and added Health Guardian trends for Premium subscribers ([Google](https://blog.google/products-and-platforms/products/google-health/fitbit-google-health-updates/)).

### 5.2 Access paths

| Path | What it gives | Limits | Role in Ojas |
| --- | --- | --- | --- |
| Google Health API v4 (cloud, REST) | About 44 data types, intraday data and webhooks ([data types](https://developers.google.com/health/data-types)) | Every scope is classed Restricted. An unverified app shows a warning at consent | Primary source |
| Health Connect (Android, on the phone) | Steps, distance, exercise, sleep sessions and stages, heart rate, HRV, resting heart rate, respiratory rate, skin temperature, VO2 max, weight (annex Section 3.2) | No blood oxygen and no Active Zone Minutes | Second source and offline top-up |
| Apple Health (iPhone) | Unknown. VERIFY whether the Google Health app writes Air data into it |  | Not used until verified |
| Google Takeout | Full history as files | Manual export | One-time history import, Phase 6 |

### 5.3 Data types Ojas reads

| Data type | Kind | Feeds |
| --- | --- | --- |
| `heart-rate` | Samples, stored at 1 second | Load, zones, stress, workout charts |
| `daily-resting-heart-rate` | Daily | Readiness, heart rate reserve |
| `daily-heart-rate-variability` | Daily (nightly RMSSD average, plus a deep-sleep RMSSD) | Readiness, Vitals |
| `daily-respiratory-rate` | Daily | Readiness, Vitals |
| `daily-oxygen-saturation` | Daily | Vitals |
| `daily-sleep-temperature-derivations` | Daily (nightly value, 30-night baseline and spread) | Readiness, Vitals |
| `sleep` | Session with stages and a summary | Sleep, Readiness |
| `steps`, `distance` | Intervals, 1 minute | Steps, Hours goal |
| `active-energy-burned`, `total-calories` | Intervals and daily roll-up | Burn goal |
| `active-zone-minutes`, `time-in-heart-rate-zone` | Intervals | Shown beside the Zone goal |
| `exercise` | Session | Workouts |
| `daily-vo2-max`, `run-vo2-max` | Daily and sample | Cardio fitness |
| `weight`, `body-fat`, `height` | Samples | Profile, Vitality Age |

Three read-only scopes cover all of it: `googlehealth.activity_and_fitness.readonly`, `googlehealth.health_metrics_and_measurements.readonly` and `googlehealth.sleep.readonly`.

**Not in the API:** Google's Cardio Load, Daily Readiness, Sleep Score, any stress score, and the Health Guardian blood pressure and insulin resistance trends. Ojas computes its own versions of the first four and leaves the last out.

### 5.4 How the API behaves

These notes come from the pulse repo and the Hælan project it credits. Both mark them unconfirmed on the Air, so each one is VERIFY in Phase 0.

- **Calls.** `GET /v4/users/me/dataTypes/{type}/dataPoints` with `filter`, `pageSize` and `pageToken`. Daily totals come from `POST …/dataPoints:dailyRollUp` with a date range whose end is exclusive.
- **Three spellings of one type.** Kebab case in the URL, snake case in the filter, camel case in the response body.
- **Filters.** `<type>.<member> >= "X" AND <type>.<member> < "Y"`. A wrong member name returns 400. Sleep filters on the interval end time, exercise on the civil start time.
- **Values.** 64-bit integers arrive as strings. Zero and empty fields are left out of the response.
- **Paging and windows.** Dense types cap at 5,000 points per page. One request spans at most 14 days of heart rate, and about 90 days of daily types.
- **Rate limit.** 300 requests per minute per user. Space calls 250 ms apart, honour `Retry-After` on 429, and back off 1, 2, 4, 8 seconds on 5xx.
- **Volume.** Heart rate arrives about every 2 seconds, near 37,000 rows and 25 MB of raw JSON a day. Ojas stores one row per minute (min, mean, max) for every day, and keeps raw samples only inside workouts and for the last 3 days.
- **Late edits.** Google revises sleep sessions after the first sync. Re-pull the last 72 hours on every sync and upsert by session id (annex ADJ-07).
- **Sources.** Each point names its platform. Only points from the band feed heart rate scores, so a phone or another watch never inflates Load.

### 5.5 Sign-in plan

1. Create a Google Cloud project, enable the Google Health API, set up the consent screen and add the three scopes.
2. Set the publishing status to **In production**. In Testing, Google expires the grant every 7 days. An unverified app in production works for a personal user, who clicks through a warning screen once. The pulse notes put the unverified cap near 100 users.
3. Android uses an Android-type OAuth client (package name plus signing certificate) through Google's sign-in library. iPhone uses an iOS-type client. Library: `@react-native-google-signin/google-signin`. VERIFY that the restricted Health scopes are granted to a native client for an unverified app.
4. Fallback if step 3 is refused: a web OAuth client and a two-route token broker on a free serverless host, handing tokens to the app through an app link.
5. Tokens live in the platform keystore. Nothing else is stored off the phone.
6. Google's verification and security assessment matter only if you publish Ojas for other people (Section 14).

### 5.6 Sync design

- **Foreground.** On open and on pull-to-refresh: fetch each type from its last cursor, then re-pull the last 72 hours.
- **Background.** A periodic task about every 1 to 2 hours. The phone's OS decides the exact timing.
- **Morning.** The first sync after the main sleep ends, once nightly HRV and the sleep session are both present, computes Readiness and posts one notification.
- **First run.** Backfill 180 days of daily types, sleep and workouts first, since they are small. Then 28 days of heart rate in the background with visible progress, about 225 requests. Offer a full 180-day heart rate backfill as an option, about 1,300 requests and 6 minutes.
- **Freshness.** Every card shows the time its newest data point was recorded.

## 6. Feature parity matrix

Of 39 reference features, Fitbit Air data supports 24 fully and 9 partly. Six are not built: five cannot be matched, and the AI coach is left out on purpose. W is Whoop, A is Apple Fitness. Phase numbers refer to Section 12.

| # | Reference feature | App | Air support | In Ojas | Phase |
| --- | --- | --- | --- | --- | --- |
| 1 | Recovery | W | Full | **Readiness**, Section 7.2 | 2 |
| 2 | Strain, cardiovascular | W | Full | **Load**, Section 7.3 | 2 |
| 3 | Strain, muscular | W | GAP: no raw motion data in the API | Manual strength log with an effort rating adds to Load, Section 7.3 | 4 |
| 4 | Strain Target | W | Full | **Load target**, Section 7.4 | 2 |
| 5 | Sleep performance, stages, need, debt | W | Full. Time to fall asleep is not reported (annex ADJ-05) | **Sleep**, Section 7.6 | 2 |
| 6 | Sleep score in points | A | Full | **Sleep score**, Section 7.6 | 2 |
| 7 | Sleep Planner bedtime | W | Full | **Tonight** card and bedtime reminder | 3 |
| 8 | Haptic wake alarm on the band | W | GAP: apps cannot drive the Air's motor | Phone alarm inside a smart window is not possible without live data, so Ojas offers a plain bedtime and wake reminder | 3 |
| 9 | Stress Monitor | W | Partial: heart rate only, no daytime HRV | **Stress estimate**, Section 7.8, labelled as an estimate | 4 |
| 10 | Breathwork sessions | W | Full, no sensor needed | **Breathe**: paced breathing with a visual guide | 4 |
| 11 | Health Monitor and Vitals | W, A | Full | **Vitals**, Section 7.9 | 2 |
| 12 | Healthspan age and pace | W | Partial: lean mass and strength time are manual | **Vitality Age**, Section 7.11 | 5 |
| 13 | VO2 max and fitness level | W, A | Full if Google fills it for the Air. VERIFY which type | **Cardio fitness**, Section 7.10 | 3 |
| 14 | Heart rate recovery | A | Partial: computed from raw samples after a workout ends | Cardio fitness, Section 7.10 | 4 |
| 15 | Heart rate zones | W, A | Full | Zones on heart rate reserve, Section 7.1 | 2 |
| 16 | Journal and behaviour insights | W | Full, no sensor needed | **Journal**, Section 7.12 | 4 |
| 17 | Weekly Plan and recap | W | Full | **Week** plan and Sunday recap | 4 |
| 18 | Strength Trainer | W | Partial: no automatic rep or lift detection | **Strength log**: sets, reps, weight, personal records | 4 |
| 19 | Workout auto-detect | W | Full: Google's detected sessions arrive as `exercise` | **Workouts** list | 3 |
| 20 | Workout history and detail | A | Partial: splits and route appear only when Google supplies them. VERIFY | Workout detail with zones, heart rate chart, splits, map | 3 |
| 21 | Live workout with heart rate | A | GAP: no live reading from the Air | **Start workout**: phone timer and GPS now, heart rate and Load fill in after sync | 5 |
| 22 | Move goal | A | Full. Fitbit calorie error applies (annex Section 4.16) | **Burn** goal, Section 7.7 | 3 |
| 23 | Exercise goal | A | Full | **Zone** goal, Section 7.7 | 3 |
| 24 | Stand goal | A | Partial: steps per hour replace posture sensing | **Hours** goal, Section 7.7 | 3 |
| 25 | Goal schedule by weekday, pause days | A | Full | Goals settings | 3 |
| 26 | Activity calendar | A | Full | **Calendar** with a mini graphic per day | 3 |
| 27 | Trends, 90 days against 365 | A | Full after 180 days of history | **Trends**, Section 7.13. Uses 28 against 90 days until then | 4 |
| 28 | Training load | A | Full | **Training balance**, Section 7.5 | 3 |
| 29 | Awards | A | Full | **Seals**, Section 8 | 5 |
| 30 | Steps and distance | A | Full | Day cards | 3 |
| 31 | Share cards | W | Full | Share a workout, a day or a week as an image | 5 |
| 32 | Widgets and lock screen | W, A | Full | Home and lock-screen widgets | 5 |
| 33 | AI coach | W | Left out by choice | Rule-based **Insights** and Today's one give the guidance. No coach. The optional Models screen is separate: Flows H8 | 4 |
| 34 | Workout Buddy voice | A | Partial: no live heart rate | Spoken time, distance and pace cues from fixed templates during Start workout | 6 |
| 35 | Cycle tracking | W | Partial: the API accepts cycle entries but does not return them | Ojas keeps its own cycle log | 6 |
| 36 | Strava and other imports | W | Full through their APIs | Strava import and export | 6 |
| 37 | Friends, competitions, teams | W, A | Partial: needs a server | Optional sync server | 6 |
| 38 | ECG, blood pressure, lab panels, clinician access | W | GAP | Not built |  |
| 39 | Video workouts | A | GAP | Not built |  |

Ojas also adds four things neither reference app gives a Fitbit Air owner: the correction layer from your annex, a "how this is calculated" sheet on every score, data freshness on every card, and full local export of all data.

## 7. Metric engine

Every score below is a pure function with fixed inputs, a version number and unit tests. The building blocks come from published papers (listed in Section 15). The weights and cut-offs that tie them into one score are my choices, each marked DECISION, because Whoop and Apple keep theirs private. I ran the arithmetic for every worked example in code.

### 7.0 Engine rules

- Package `@ojas/engine`: TypeScript, no UI or network imports, 100% unit-tested.
- Inputs are corrected values from the annex correction layer (for example ADJ-01 takes 10 minutes off total sleep time). Raw values are kept beside them.
- Each result is an object: `value`, `band`, `confidence` (`calibrating` under 7 baseline nights, `provisional` for 7 to 13, `trusted` from 14), `inputs[]` with today's value and baseline, and `version`.
- A missing required input returns `null` with a reason code. The UI shows a dash and the reason.

### 7.1 Shared building blocks

| Block | Definition | Source |
| --- | --- | --- |
| Maximum heart rate | User-entered value, else the highest 1-minute mean in the last 180 days if it exceeds the formula, else 208 minus 0.7 times age | Tanaka 2001 |
| Resting heart rate | Google's daily value. Fallback: lowest 30-minute mean during the main sleep |  |
| Heart rate reserve fraction `r` | (HR minus resting) divided by (maximum minus resting), clamped to 0..1 | Karvonen 1957 |
| Intensity classes | Light 0.30 to 0.39, moderate 0.40 to 0.59, vigorous 0.60 to 0.89, near-maximal 0.90 and up | ACSM position stand, Garber 2011 |
| Chart zones | Z1 50 to 59%, Z2 60 to 69%, Z3 70 to 79%, Z4 80 to 89%, Z5 90 to 100% of reserve | DECISION |
| Nightly baseline | Median, and spread = 1.4826 times the median absolute deviation, over the last 30 valid nights before today | DECISION, robust to sick nights |
| Spread floors | ln RMSSD 0.10, resting HR 2.0 bpm, respiratory rate 0.5 per minute, skin temperature 0.2 °C | DECISION |
| z-score | (today minus median) divided by max(spread, floor), clipped to ±3 |  |

### 7.2 Readiness (0 to 100)

Readiness answers "how recovered is my body this morning". It needs nightly HRV and resting heart rate, and at least 7 baseline nights.

```latex
Z = 0.50\,z_{hrv} + 0.20\,z_{rhr} + 0.15\,z_{sleep} + 0.10\,z_{rr} + 0.05\,z_{temp}
\qquad
\text{Readiness} = \operatorname{clamp}\big(100\cdot\Phi(0.2 + 0.9\,Z),\ 1,\ 99\big)
```

| Term | Formula | Direction |
| --- | --- | --- |
| `z_hrv` | z-score of ln(nightly RMSSD) | Higher is better |
| `z_rhr` | minus the z-score of resting heart rate | Lower heart rate is better |
| `z_sleep` | (sleep performance minus 0.85) divided by 0.12, clipped to −3..1.25 |  |
| `z_rr` | minus max(0, z-score of respiratory rate) | Only a rise counts against you |
| `z_temp` | minus max(0, (absolute skin temperature deviation minus 0.3) divided by 0.3), clipped at −3 | Only a deviation beyond 0.3 °C counts |

Φ is the standard normal distribution function. A missing optional term drops out and the remaining weights are rescaled to sum to 1. Bands: 67 and up is **high**, 34 to 66 is **steady**, 33 and under is **low**. The weights and the 0.2 and 0.9 constants are DECISIONS. They put a day with every input at baseline on 58.

| Worked example | Inputs | Z | Readiness |
| --- | --- | --- | --- |
| Baseline day | All inputs at baseline | 0.00 | 58 |
| Rough night | RMSSD 38 against a 48 baseline (spread 0.18 in ln units), resting HR 60 against 56 (spread 2.5), sleep performance 78%, respiratory rate 15.1 against 14.8 (spread 0.6) | −1.11 | 21 |
| Good night | RMSSD 55 against 48, resting HR 54 against 56, sleep performance 97% | 0.69 | 79 |

Evidence: nightly RMSSD and its rolling trend track training stress and adaptation (Plews 2013, Buchheit 2014). Resting heart rate, respiratory rate and skin temperature shift before and during illness (Mishra 2020, Quer 2021, Natarajan 2020).

### 7.3 Load (0 to 21)

Load answers "how much cardiovascular work did I do". Each awake minute with `r` of 0.30 or more earns training impulse by Banister's formula, and the day's total is squeezed onto 0 to 21 so that each extra point is harder to earn.

```latex
\text{TRIMP}_{min} = r \cdot a \cdot e^{\,b\,r}
\quad (a,b) = (0.64,\,1.92)\ \text{men},\ (0.86,\,1.67)\ \text{women}
\qquad
\text{Load} = 21\,\big(1 - e^{-\text{TRIMP}_{day}/110}\big)
```

The 0.30 floor and the 110 constant are DECISIONS. I set 110 so that an hour at 70% of reserve lands near 13. Bands: light under 10, moderate 10 to under 14, high 14 to under 18, max from 18. The same function scores a single workout over its own minutes.

| Worked example (male coefficients) | TRIMP | Load |
| --- | --- | --- |
| 90 minutes of walking about at 35% of reserve | 39.5 | 6.3 |
| 60 minutes at 70% | 103.1 | 12.8 |
| The walking above plus a 45-minute run at 75% | 130.6 | 14.6 |
| 120 minutes at 80% | 285.4 | 19.4 |
| 210 minutes at 85% | 584.2 | 20.9 |

**Strength sessions.** Heart rate under-reads lifting. For a logged strength workout the user rates effort 1 to 10. Session load is that rating times minutes (Foster 2001). Ojas adds max(0, 0.17 times session load minus the session's heart rate TRIMP) to the day. The 0.17 is a DECISION that puts a hard 60-minute session near Load 10.

### 7.4 Load target

1. Base = median Load of the last 28 days, or 10 if fewer than 10 days exist.
2. Range by Readiness band. High: base + 1 to base + 4. Steady: base − 2 to base + 1. Low: base − 6 to base − 2.
3. Clamp the range to 3..19. If Training balance (7.5) is above 1.5, lower both ends by 2.

All DECISIONS. The home dial draws this range as a bracket on the Load arc.

### 7.5 Training balance

Daily TRIMP feeds two exponentially weighted averages, a 7-day one (λ = 0.25) and a 28-day one (λ = 0.069), following Williams 2017. Their ratio is classed as: under 0.6 well below, 0.6 to 0.8 below, 0.8 to 1.3 steady, 1.3 to 1.5 above, over 1.5 well above. It needs 28 days of history. The 0.8 to 1.3 window comes from Gabbett 2016. Impellizzeri 2020 argues the ratio is a weak injury predictor, so Ojas presents it as context and never as a warning of injury.

### 7.6 Sleep

**Sleep need tonight (minutes).**

```latex
\text{need} = \text{base} + \min(0.25\cdot\text{debt}_{7},\ 90) + \text{loadAdd} - \min(\text{naps},\ 60)
```

- `base`: user-set, default 465 (7 h 45 min) for ages 18 to 64 and 450 for 65 and over. The recommended range for adults is 7 to 9 hours (Hirshkowitz 2015).
- `debt7`: the sum over the last 7 nights of max(0, that night's need minus corrected time asleep).
- `loadAdd`: 0 below Load 10, 10 minutes for 10 to 13.9, 20 for 14 to 17.9, 30 from 18.
- Cap need at base + 120. All coefficients are DECISIONS. The direction rests on Van Dongen 2003 (deficits accumulate) and Walsh 2021 (athletes need more).
- Worked example: base 465, last seven nights 400, 430, 465, 380, 450, 470, 420 give a debt of 245, so 61 minutes are added. Load 14.6 adds 20. Need = 546 minutes, or 9 h 06 min.

**Sleep performance** = corrected time asleep divided by need, capped at 100%.

**Sleep score (0 to 100)** uses the same 50, 30, 20 split as the Apple reference, with my own curves:

| Part | Points | Rule |
| --- | --- | --- |
| Duration | 50 | 50 × clamp((performance − 0.5) / 0.5, 0, 1) |
| Consistency | 30 | Full points when sleep onset is within 30 minutes of the median onset of the last 13 nights, falling in a straight line to 0 at 150 minutes |
| Continuity | 20 | 20 × clamp((efficiency − 0.75) / 0.15, 0, 1), where efficiency is time asleep over time in bed. 85% is the published mark of good sleep (Ohayon 2017) |

Worked example: 420 minutes asleep against a 480 need, onset 45 minutes off, efficiency 87% gives 37.5 + 26.25 + 16 = 80. Labels: under 50 poor, 50 to 69 fair, 70 to 84 good, 85 and up great.

**Sleep regularity index.** The share of minutes in the same state (asleep or awake) at the same clock time on consecutive days, scaled so 100 is a perfectly regular week and 0 is random (Phillips 2017). Computed over the last 7 days. In the UK Biobank, more regular sleepers had 20 to 48% lower all-cause mortality than the least regular fifth (Windred 2024).

**Stages.** Show minutes and share for awake, light, deep and REM. Wrist devices misclassify stages often (Haghayegh 2019), so stages never drive a score. Compare them only as 7-night averages.

### 7.7 The daily three

| Goal | Counts | Default target | Basis |
| --- | --- | --- | --- |
| **Burn** | Active kilocalories today | Median of your last 30 days, rounded to the nearest 10, minimum 200 | Wrist calorie estimates carry large error (O'Driscoll 2020), so the label reads "active kcal (estimate)" |
| **Zone** | Minutes with `r` of 0.40 or more | 30 a day | WHO asks for 150 to 300 moderate minutes a week (Bull 2020). Google's Active Zone Minutes show beside it |
| **Hours** | Clock hours with 250 steps or more | 12 a day | Breaking up sitting improves glucose and insulin response (Dunstan 2012). The 250-step rule is a DECISION |

Each goal can differ by weekday. A paused day is excluded from streaks and averages. Progress above 100% keeps counting.

### 7.8 Stress estimate (0 to 3)

For each 5-minute window that is awake, outside a workout, and has fewer than 30 steps in it and in the window before: take the median heart rate, find its percentile `p` among your still, awake windows from the last 14 days in the same 4-hour part of the day, and score 3 × clamp((p − 0.5) / 0.45, 0, 1). Under 1 is low, 1 to 2 medium, 2 and up high. This is a DECISION built on one signal. Stress lowers HRV and raises heart rate (Kim 2018), but caffeine, heat, posture and digestion raise heart rate too. The screen says so in one line.

### 7.9 Vitals

For resting heart rate, HRV, respiratory rate, skin temperature deviation and blood oxygen: the typical range is the baseline median ± 2 spreads. A night outside the range is an outlier. Two or more outliers on one night raise a notice. Resting heart rate high together with respiratory rate or temperature high on two nights running raises the "your body may be fighting something" notice. It names no illness.

### 7.10 Cardio fitness

- VO2 max: Google's daily value. Fallback estimate 15.3 × maximum HR / resting HR (Uth 2004), tagged as an estimate.
- Level: percentile for age and sex from the FRIEND registry tables (Kaminsky 2015). Phase 1 transcribes the tables from the paper. Do not type them from memory.
- Heart rate recovery: heart rate at workout end minus heart rate 60 seconds later, from raw samples. A drop of 12 bpm or less after exercise was linked to higher mortality in a clinic cohort (Cole 1999). Ojas shows the number and its trend, with no risk label.

### 7.11 Vitality Age (Phase 5)

Each input is compared with a reference value, converted to a hazard ratio from a published cohort, then to years with the Gompertz rule that adult mortality doubles about every 8 years:

```latex
\Delta\text{years}_i = \frac{\ln(HR_i)}{\ln 2 / 8} = \frac{\ln(HR_i)}{0.0866}
\qquad
\text{Vitality Age} = \text{age} + 0.5\sum_i \Delta\text{years}_i
```

| Input (6-month average) | Published effect | Years |
| --- | --- | --- |
| VO2 max | 13% lower mortality per 1 MET higher (Kodama 2009) | −1.6 per MET above reference |
| Resting heart rate | 9% higher mortality per 10 bpm (Zhang 2016) | +1.0 per 10 bpm above reference |
| Sleep duration | Short sleep 12% higher, long sleep 30% higher (Cappuccio 2010) | +1.3 or +3.0 |
| Sleep regularity | 20 to 48% lower for the more regular (Windred 2024) | Fit in Phase 5 |
| Steps | Risk falls up to about 8,000 to 10,000 a day under 60 (Paluch 2022) | Fit in Phase 5 |
| Moderate and vigorous minutes | 31% lower at 1 to 2 times the guideline (Arem 2015) | Fit in Phase 5 |
| Strength minutes | 10 to 20% lower at 30 to 60 minutes a week (Momma 2022) | Fit in Phase 5 |

The 0.5 factor is a DECISION that allows for overlap between inputs. Cap the total at ±12 years. Pace is the change in Vitality Age over the last 30 days. The screen states that these are population averages turned into a motivational number, and that it does not predict any one person's lifespan.

### 7.12 Journal insights

For each logged behaviour with at least 5 "yes" and 5 "no" days in the last 90: compare mean next-morning Readiness between the two groups with a 10,000-shuffle permutation test. Show the result only when the gap is 3 points or more and p is under 0.10. Word it as "on days after X, your Readiness averaged N points lower". Never say "X causes". DECISION.

### 7.13 Trends

For each metric, compare the mean of the last 90 days with the mean of the last 365. Under 180 days of history, compare 28 with 90. A change within ±3% is steady, otherwise up or down. For a down arrow, compute the daily average needed over the next 30 days to turn it, and show that as one line. DECISION on the 3%.

### 7.14 Behaviour metrics

Today's one, the day mark, Momentum, adaptive targets and consistency weeks are defined in the Psychology tab, Section 3. They are engine functions under the same rules as this section: pure, versioned and tested against their worked examples. The bedtime plan's 15-minute cap is in Flows E1.

## 8. Information architecture and screens

Ojas has four tabs and one add button. **Today** answers the daily questions, **Body** holds recovery and health, **Move** holds activity and training, and **You** holds long-run views and settings.

### 8.1 Screen tree

- **Today**
  - Horizon dial: Readiness, Load with target, Sleep
  - Daily three: Burn, Zone, Hours
  - Tonight: sleep need and bedtime
  - Today's one
  - Today's workouts
  - My metrics: tiles the user picks and reorders (Section 8.6)
- **Body**
  - Readiness detail
  - Sleep detail
  - Vitals
  - Stress and Breathe
  - Cardio fitness
  - Vitality Age
- **Move**
  - Calendar
  - Workouts list and workout detail
  - Start workout
  - Training balance
  - Strength log
- **You**
  - Trends
  - Seals
  - Journal and insights
  - Week plan and recap
  - Settings
- **Add button**: start workout, add workout, strength session, journal, Breathe, nap, body log, day note

Every action on these screens has a flowchart in the Flows tab. Every element has a row in the purpose map in the Psychology tab. The Screens tab shows the key screens drawn.

### 8.2 Screen specs

| Screen | Shows, top to bottom | Actions |
| --- | --- | --- |
| Onboarding | Welcome. Profile: birth date, sex, height, weight, optional maximum heart rate. Connect Google, with a plain note about the "unverified app" warning. Notification permission. Backfill progress with first numbers appearing as they land. Daily three targets | Skip to demo mode from the first step |
| Today | Date and freshness chip. Horizon dial. Daily three. Today's one. Tonight card. Workouts. My metrics | Swipe left and right between days. Pull down to sync. Tap any element for its detail. Long-press any card, or tap Edit beside My metrics, to arrange Today |
| Readiness detail | Score and band. Five contributors, each with today's value, baseline and a bar showing push up or down. One-line guidance. 7, 30 and 180-day chart against baseline | "How this is calculated" sheet |
| Load detail | Load and target bracket. Heart rate through the day, shaded by zone, with workouts marked. Minutes per zone. Strength add-on if logged. Training balance summary | Tap a workout. Edit effort rating |
| Sleep detail | Sleep score with its three parts. Time asleep against need. Hypnogram. Stage minutes as 7-night averages. Heart rate through the night. Regularity index. Debt | Edit bed and wake time. Mark a nap |
| Day goals detail | Three goals with value, target and percent. Hourly bars for each. Steps and distance. Google's Active Zone Minutes beside Zone | Change targets. Pause today |
| Calendar | Month grid. Each day cell carries a mini graphic of the daily three and an underline in the Readiness band colour | Tap a day to open Today on that date |
| Workouts and detail | List grouped by week, filter by type. Detail: headline stats, Load, heart rate chart with zones, splits and map when present, recovery heart rate | Edit type and effort. Share. Delete from Ojas only |
| Start workout | Type picker, timer, distance and pace from phone GPS. A note that heart rate arrives after the band syncs | Pause, lap, finish. On finish the session waits for heart rate and then scores itself |
| Strength log | Exercises with sets, reps, weight. Volume per muscle group this week. Personal records | Repeat last session. Rate effort |
| Vitals | Five overnight signals, each as a dot on its typical range. Outliers listed first. 30-night strips | Tap a signal for history |
| Stress and Breathe | Today's timeline in three levels, minutes in each, the estimate caveat. Breathe: paced breathing for 1, 3 or 5 minutes | Start a session |
| Cardio fitness | VO2 max, level for age and sex, 12-month trend, recovery heart rate trend |  |
| Vitality Age | Age, pace, and each input with the years it adds or removes | See the sources for each input |
| Trends | One row per metric: arrow, 90-day mean, 365-day mean, the line on what turns the arrow | Tap for the full chart |
| Seals | Earned seals first, then locked ones with progress | Tap to inspect and share |
| Journal | Today's check-in as a short list of toggles. Insights with enough data. Behaviour calendar | Choose which behaviours to track |
| Week | Goals for Load days, sleep hours and strength minutes. Sunday recap: the week against plan in five numbers | Adjust next week |
| Settings | Profile, targets, units, theme, notifications, data source and sync log, export, delete all data, app lock, quiet mode, models, how scores work |  |

### 8.3 States every screen handles

| State | Rule |
| --- | --- |
| Loading | Skeletons in the shape of the final content. No spinners on content |
| Calibrating | "3 of 7 nights" with what unlocks at 7 and at 14 |
| Stale | Newest data older than 6 hours: the freshness chip turns neutral and says "Open Google Health to sync your Air" |
| Band not worn | No heart rate for the period: say so, and score nothing for it |
| Offline | Show stored data with a small offline mark. Queue journal entries |
| Error | Say what failed and the one thing to do. No error codes on screen, full detail in the sync log |

### 8.4 Seals

First sync. Baseline built (14 nights). For each daily goal: 30, 100 and 365 days met in total, counted cumulatively so a missed day never resets the count, and 4, 12 and 52 consistent weeks (Psychology tab, 3.5). All three goals for a full week and for a full month. Monthly challenge set from your own last 90 days. Personal bests: most steps, highest Load, longest workout, most regular sleep week. Year in review.

Where a seal is stored at each stage, and the rule that an earned seal is never taken back, are in the Flows tab, group F.

### 8.5 Widgets and notifications

- **Widgets.** Small: Readiness number and band. Medium: the Horizon dial. Lock screen: the daily three.
- **Notifications.** Readiness ready. Bedtime reminder. Goal reached. All three reached. Vitals notice. Sunday recap. Sync problem after 24 hours without data. At most three a day apart from reminders the user set.

### 8.6 A Today the user arranges

Today is built from blocks the user chooses, so the numbers they care about are all on the first screen. The Horizon dial is always first. Everything under it can be added, removed, reordered and sized, and the app remembers every choice (Flows B9, H10, H11). Screens images 9 and 10 show the default layout and the edit mode.

**Dial sizes**

| Size | Shows |
| --- | --- |
| Full | The dial across the screen, as in Screens image 1 |
| Compact | The dial at half size with Readiness, Load and Sleep written out beside it. The default |
| Bar | The horizon bar only: the three numbers on one line |

**Cards, full width**

| Card | Shows | Tap opens |
| --- | --- | --- |
| Daily three | Burn, Zone and Hours with targets | Today's goals |
| Today's one | The day's single action | Accept, swap or skip |
| My metrics | A grid of metric tiles | Each tile's trend view |
| Tonight | Sleep need and bedtime | Sleep plan |
| Workouts today | Each workout with its Load | Workout detail |
| Heart rate today | The day's chart, small | Load detail |
| Sleep last night | The night strip, small | Sleep detail |
| Stress today | The three-level timeline, small | Stress |
| Training balance | 7 days against 28 | Training balance |
| Vitals | Five dots on their usual ranges | Vitals |
| Week | Consistency so far this week | Week |
| Journal | Tonight's check-in and the week's ticks | Journal |
| Calendar | The current month, small | Calendar |
| Seals | Progress to the nearest seal | Seals |
| Notes | Text from an installed on-device model | Nothing. Shown only when a model is installed |

**Metric tiles, half width**

A tile shows a label, the value with its unit, the user's usual value, a 7-day sparkline and an arrow for the 7-day direction. Available tiles: heart rate variability, resting heart rate, latest heart rate, respiratory rate, blood oxygen, skin temperature, sleep duration, sleep score, sleep debt, sleep need tonight, regularity, steps, distance, active kilocalories, total kilocalories, zone minutes, Google's Active Zone Minutes, active hours, Load, Training balance, stress now, VO2 max, recovery heart rate, Momentum, weight, strength minutes this week, Vitality Age.

**Presets**

| Preset | Layout |
| --- | --- |
| Essentials, the default | Compact dial, Daily three, Today's one, six tiles (HRV, resting heart rate, steps, stress now, Momentum, sleep debt), Tonight, Workouts today |
| Athlete | Compact dial, Workouts today, Training balance, Heart rate today, tiles for Load, HRV, resting heart rate, recovery heart rate, VO2 max, strength minutes |
| Sleep first | Compact dial, Sleep last night, Tonight, tiles for sleep score, debt, regularity, need tonight, HRV, respiratory rate |
| Everything | Full dial and every card. A long page for people who want it all |

**Rules**

1. The dial can be resized and never removed. It carries the Check step of the daily loop.
2. Every change saves at once. There is no save button. Undo covers the last change, and Restore previous layout steps back through the last ten.
3. A tile shows the same stored number as its detail screen, because one engine computes each number once.
4. A tile without data shows a dash and the reason.
5. Quiet mode hides the numbers in every block, whatever the layout.
6. A block added in an app update never appears by itself. It shows as New in the Add list.

**What the app remembers**

| Thing | Stored in | Survives |
| --- | --- | --- |
| Today's layout: block order, dial size, tiles and their order | `home_layout` | Restart, update, reboot |
| The last ten layouts | `layout_history` | Restart, update, reboot |
| The range chosen on each trend view, collapsed sections, dismissed tips | `ui_state` | Restart, update, reboot |
| The last screen and scroll position | `ui_state`, cleared after 24 hours | The system closing the app |
| Units, time format, week start, theme, haptics, sound, notification kinds, anchors | `settings` | Restart, update, reboot |
| Targets and tracked journal behaviours | `goal`, `behaviour` | Restart, update, reboot |

A reinstall or a new phone keeps all of this through Export and Import (Flows H6 and H11). Preferences can also ride the phone's own app backup, with health data left out unless the user turns that on. DECISION. VERIFY each platform's backup rules.

## 9. Design language: Horizon

Horizon is the Ojas design language. Its one idea is a day and a night drawn around a single line. What you do awake rises above the line in warm colours. What your body does asleep sits below it in cool colours. The line itself is your own usual.

### 9.1 Principles

1. **The line is your usual.** Every chart is drawn against your own baseline. Above the line means more than usual for you, below means less.
2. **Warm is day, cool is night.** Load and the daily goals use the sun family. Sleep and overnight vitals use the moon family.
3. **Colour belongs to data.** Text, icons, surfaces and controls stay neutral. If something is coloured, it is a measurement.
4. **One loud thing per screen.** The hero figure or one chart carries the screen. Everything else is quiet type on flat ground.
5. **Black by default.** The default theme is true black. A light theme exists, and a setting can switch between the two at sunrise and sunset.

### 9.2 Colour tokens

| Token | Dark theme | Light theme | Use |
| --- | --- | --- | --- |
| `ground` | `#000000` Black | `#EEF0F7` Mist | Screen background |
| `surface.1` | `#121217` | `#FFFFFF` | Cards and sheets |
| `surface.2` | `#1E1E27` | `#E3E6F0` | Tracks, pressed states |
| `line` | `#2B2B38` | `#CDD1E0` | Hairlines, the horizon |
| `text.high` | `#F5F5FA` | `#14132B` | Numbers and headings |
| `text.mid` | `#B5B5C7` | `#4A4868` | Body and units |
| `text.low` | `#8A8AA0` | `#66648A` | Captions and axes |
| `load` | `#F6A821` Marigold | `#A86300` | Load arc, sun |
| `sleep` | `#A7A1FF` Moon | `#5B50D6` | Sleep arc, night charts |
| `ready.high` | `#52DB9C` Tulsi | `#048E5C` | Readiness 67 and up |
| `ready.steady` | `#F5F5FA` Chandni, the same as `text.high` | `#14132B` | Readiness 34 to 66. A steady day carries no colour |
| `ready.low` | `#E75E70` Gulab | `#900D30` | Readiness 33 and under |
| `burn` | `#F1DDA5` Diya | `#694E00` | Burn goal |
| `zone` | `#F1DDA5` Diya | `#694E00` | Zone goal. The three goals share one colour on purpose (`VISUAL.md` section 3) |
| `hours` | `#F1DDA5` Diya | `#694E00` | Hours goal |

I computed the contrast ratios. Every data colour reaches at least 4.1 to 1 on its ground, above the 3 to 1 needed for graphics and large numerals. Small text uses the three text tokens only: at least 15 to 1, 7.6 to 1 and 4.9 to 1 on the ground and on surface.1 in either theme. On surface.2 in the light theme the three fall to 14.5, 7.0 and 4.5, so text.low never sits on surface.2 there. A state colour always appears with a word, so nothing depends on colour alone.

DECISION by the owner: the dark theme is true black. Black pixels are switched off on OLED screens, which saves power. Surfaces step up from black in two greys with a slight cool tint, hairlines stay faint, and the eight data colours carry all the colour. On black, every data colour reaches at least 7 to 1.

### 9.3 Type

Two families, both from Indian Type Foundry and both under the SIL Open Font License: **Khand** for numerals and titles, and **Hind** for all other text. Each covers Latin and Devanagari, so English and Hindi are drawn by the same hands and need no third font. Khand is tall and narrow. It gives a score the look of an instrument and lets a number be set large in little width. Hind was drawn for interfaces and stays readable at 11 points. The files are in the Google Fonts repository under [ofl/khand](https://github.com/google/fonts/tree/main/ofl/khand) and [ofl/hind](https://github.com/google/fonts/tree/main/ofl/hind).

DECISION by the owner: the first typeface, Anek Latin, read as machine-made, so it was replaced on 28 Nov 2026. To change it again, swap the two family names in the tokens. Nothing else depends on them.

I checked the font files. Both are static, with weights from 300 to 700, and neither has tabular figures. So every changing number is drawn in fixed digit slots, 0.47 em wide in Khand and 0.56 em wide in Hind. No animation in Section 10 touches a font axis.

| Role | Face | Size / line | Weight | Use |
| --- | --- | --- | --- | --- |
| Hero | Khand | 120 / 108 | 600 | The score at the head of a detail screen |
| Score | Khand | 96 / 88 | 600 | The Readiness numeral on the Full dial |
| Display | Khand | 36 / 38 | 600 | Load and Sleep beside the Full dial, and an experiment's verdict |
| Stat | Khand | 28 / 30 | 600 | Values on tiles, in stat rows and beside the Compact dial |
| Title | Khand | 28 / 32 | 600 | Screen titles and the date on Today |
| Heading | Hind | 18 / 24 | 600 | Card headings |
| Body | Hind | 16 / 24 | 400 | Sentences |
| Label | Hind | 13 / 18 | 500 | Labels, chips, table cells |
| Micro | Hind | 11 / 14 | 500 | Chart axes |

- Sentence case everywhere. No all-caps labels.
- A unit follows its number at 60% of the numeral size in `text.mid`.
- Numerals must not jitter while counting. Khand and Hind have no tabular figures, so the Odometer component gives each digit a fixed slot.

### 9.4 Space, shape and depth

- **Spacing** on a 4-point grid: 4, 8, 12, 16, 20, 24, 32, 48. Screen margin 20.
- **Radius by role.** 20 for cards the user can reorder or dismiss. 12 for controls. Fully round for chips and pillars. Charts sit on the ground with no container.
- **Depth** comes from surface steps and from one light: arcs are lit tubes, seals are struck metal, the sun and moon glow (`VISUAL.md` section 4). No drop shadows anywhere.
- **Strokes.** Arcs are 14 wide with round caps at hero size. Hairlines are 1.
- **Touch targets** are at least 48 by 48.

### 9.5 Signature components

**Horizon dial.** The home hero. It shows the three body scores as one figure.

```
   Load 12.4   target 11 to 14
            .-"""""""""-.
         .-'             '-.          day arc: Load, fills left to right
       .'                   'O        O = sun at the current Load
      /                       \
     |           72            |      Readiness numeral stands on the line
  ---+-------------------------+---   the horizon
      \        steady         /
       '.                 _.o'        night arc: Sleep, o = moon
         '-.._________..-'
   Sleep 7 h 12 min   84%
```

| Part | Spec |
| --- | --- |
| Canvas | Square, screen width minus 40, at most 420 |
| Horizon | Full-width hairline at 56% of the height, in `line` |
| Day arc | Half circle above the line, radius 42% of width, stroke 14. Track in `surface.2`, progress in `load`, sweep = Load / 21 × 180° from the left end. The sun is an 18-point disc at the tip |
| Target bracket | A 4-point arc just outside the day arc, spanning the Load target range, in `text.mid` |
| Night arc | Half circle below the line, radius 30% of width, stroke 10, in `sleep`. Sweep = sleep performance × 180°. The moon is a 12-point disc at the tip |
| Numeral | Score style, centred, its baseline resting on the horizon, in the Readiness band colour. The band word sits under the line in Label style |
| Sky wash | A soft radial glow above the line only, in the band colour at 14% opacity, gone by the arc. Drawn by `skywash.sksl` |

**Pillars.** The daily three. Three upright capsules, each 28 wide and 96 tall with a 20 gap. The track is `surface.2`, and the fill rises from the bottom in the goal colour. Value and target sit under each pillar. Past 100% the pillar stays full and a lighter second fill starts again from the bottom, with a small "2×" mark. A compact form, 6 by 20, serves widgets and calendar cells.

**Baseline chart.** The standard chart. A horizontal line marks your baseline with its value at the right edge. Values rise above it or hang below it. The area above takes the metric colour at 24%, the area below takes `text.low` at 24%, and a faint band marks your typical range. Where lower is better, as with resting heart rate, the chart is flipped so better always points up, and the axis label says so.

| Component | What it is |
| --- | --- |
| Night strip | The hypnogram: one horizontal band per stage, drawn below a horizon line, in four tints of `sleep` |
| Contributor row | Name, today's value, baseline, and a short bar pushing left or right from centre |
| Odometer | Rolling digits for every number that changes |
| Freshness chip | A clock glyph and the time of the newest data point |
| Day strip | Seven day cells under the header. Each has the compact pillars and a band-colour underline |
| Seal | An award made as a thin 3D medallion with an ink-stamp face: one colour, a raised motif, a date. Sections 10.3 and 10.7 have its animation and 3D rules |
| Explain sheet | The "how this is calculated" bottom sheet: inputs, baseline, formula in words, source list |

**Horizon bar.** When Today scrolls, the dial collapses into a pinned bar 56 points tall: the horizon line with the three numbers standing on it in their colours. It expands again in step with the finger.

**Metric tile.** A half-width card, 84 points tall, radius 20, on `surface.1`. Label in Label style at top left. Value in Stat style with its unit beside it in `text.mid`. The usual value below in Micro style. A 7-day sparkline at the right in the metric's colour, ending in a dot for today. A direction arrow in `text.mid` at the top right.

**Edit mode.** Entered by long-pressing any card or tapping Edit beside My metrics. The tab bar hides. Each block becomes a row with a remove button at the left and a drag handle at the right. The dial's row shows a lock in place of the remove button. Tiles appear as chips inside the My metrics row. Nothing wobbles or pulses while editing.

### 9.6 Icons

Phosphor icons, regular weight, for navigation and controls. VERIFY its licence. Six custom glyphs on a 24 grid with a 1.75 stroke for the metrics: sun (Load), moon (Sleep), horizon (Readiness), ember (Burn), pulse (Zone), hour mark (Hours).

### 9.7 Voice

Sentence case, the number first, at most one instruction, no exclamation marks.

| Moment | Copy |
| --- | --- |
| Readiness high | 72. Your body is ready. Aim for Load 12 to 15. |
| Readiness low | 28. Go easy today. Keep Load under 8. |
| Calibrating | 3 of 7 nights recorded. Readiness starts after 7. |
| Stale data | Last data 9:14 am. Open Google Health to sync your Air. |
| Goal reached | Zone done. 30 minutes. |
| Sign-in expired | Google sign-in expired. Sign in again to keep syncing. |

Never write guilt ("you missed"), diagnosis, or praise the data has not earned.

### 9.8 Accessibility

- Text scales to 200%. Layouts reflow, and the hero numeral stops growing at 130%.
- The dial reads as one sentence to a screen reader: "Readiness 72, steady. Load 12.4 of 21, target 11 to 14. Sleep 84 percent."
- Reduced motion replaces every sweep and count with a 150 ms fade.
- Haptics and sound each have their own switch.

### 9.9 What Horizon must never drift into

Claude Code will reach for familiar fitness-app patterns unless told otherwise. Reject any build that shows closed concentric rings, three round dials in a row, one neon accent as the only colour on screen, identical shadowed cards in a grid, all-caps labels, or a gradient used as decoration. All tokens live in one file, `packages/tokens/horizon.json`, and no component may hard-code a colour, size or duration.

## 10. Motion: rise and settle

Horizon motion has two verbs. Things rise from the line when data arrives, and settle onto it when they come to rest. One orchestrated sequence plays once a day, the morning reveal. Every other animation answers a touch or a change in data.

### 10.1 Motion tokens

| Token | Value | Use |
| --- | --- | --- |
| `dur.instant` | 90 ms | Press feedback |
| `dur.quick` | 180 ms | Fades, chips, toggles |
| `dur.base` | 320 ms | Sheets, screen transitions |
| `dur.slow` | 640 ms | Arc sweeps, pillar fills, chart draws |
| `ease.rise` | cubic-bezier(0.16, 1, 0.3, 1) | Entrances and fills |
| `ease.set` | cubic-bezier(0.7, 0, 0.84, 0) | Exits and the seal press |
| `ease.glide` | cubic-bezier(0.65, 0, 0.35, 1) | Moves between two on-screen positions |
| `spring.settle` | mass 1, stiffness 180, damping 22 | Anything that lands |
| `spring.pop` | mass 1, stiffness 260, damping 14 | A goal reached |
| `stagger` | 60 ms, at most 5 items | Lists and the pillars |

### 10.2 The morning reveal

It plays on the first open after the day's Readiness is ready, and only then. It runs 2.3 seconds, and a tap anywhere jumps to the end state.

| Start (ms) | Element | Motion |
| --- | --- | --- |
| 0 | Horizon line | Draws outward from the centre, 320 ms, `ease.rise` |
| 150 | Night arc and moon | Sweeps left to right to last night's sleep performance, 640 ms, `ease.rise` |
| 450 | Readiness numeral | Counts up from 0 over 800 ms while it scales from 90% to 100% and its opacity rises from 0.6 to 1. It rises 12 points onto the line with `spring.settle` |
| 450 | Sky wash | Fades in with the band colour, 640 ms |
| 1100 | Day arc, sun and bracket | Arc sweeps to the current Load, 640 ms. The bracket fades in over 180 ms |
| 1250 | Haptic | One medium tap as the numeral lands |
| 1500 | Pillars | Fill from the bottom, staggered 60 ms, 640 ms each |
| 2100 | Band word and guidance line | Fade in, 180 ms |

On later opens the same day, everything appears in its final state with a 180 ms fade. Values that changed since the last view glide from old to new.

### 10.3 Animation catalogue

| Trigger | What happens | Haptic |
| --- | --- | --- |
| New data after a sync | Arcs and pillars glide from the old value to the new one, 640 ms. The Odometer rolls only the digits that changed | None |
| Swipe between days | The horizon line stays still. Arcs and pillars morph between the two days' values in step with the finger, and the sky wash cross-fades. Release settles with `spring.settle` | Selection tick on change |
| Pull to sync | The horizon line sags with the pull, up to 48 points. On release it springs back and a band of light travels along it until the sync ends | Light tap at the threshold, tick on finish |
| A goal reached | The pillar scales 1 to 1.08 and back with `spring.pop`. Twelve small sparks in the goal colour rise from its top and fade over 640 ms. The numeral scales to 1.06 and back once | Success |
| All three reached | The pillars pulse in turn, then one wave runs along the horizon line from left to right: amplitude 6 points, 900 ms | Three rising taps |
| Load enters the target range | The bracket brightens for 320 ms and the sun gains a soft halo for 640 ms | Light tap |
| Open a detail screen | The tapped numeral travels to the detail header as a shared element, 320 ms, `ease.glide`. The rest fades up 12 points, 180 ms later | None |
| A chart appears | The baseline draws first in 180 ms. Values then grow away from it over 640 ms, left to right | None |
| Scrub a chart | A hairline follows the finger and the readout rolls | Selection tick per point |
| Night strip appears | Stage bands wipe in from the left, 640 ms | None |
| Contributor rows appear | Bars extend from the centre, 320 ms, staggered | None |
| Sheet opens | Rises with `spring.settle`. The backdrop dims to 40% in 180 ms | None |
| Tab change | Cross-fade, 180 ms. No slide | None |
| A seal is earned | Full-screen. The seal falls from 1.4× to 1× while turning from −8° to 0° in 220 ms with `ease.set`, squashes to 0.96 for 90 ms and releases. The ink then appears unevenly through a noise threshold over 320 ms, like a real print | Heavy, at the press |
| Viewing a seal | It tilts up to 6° with the phone's gyroscope and the ink catches the light | None |
| Breathe | A disc on the horizon rises on the inhale and sinks on the exhale at the chosen pace | Soft ramp on each inhale |
| Sunrise or sunset while open, with that setting on | Ground and text tokens blend to the other theme over 1.2 s | None |
| Loading | Skeleton shapes pulse between 40% and 70% opacity on a 1.2 s loop | None |
| Press | The control scales to 0.97 for 90 ms | None |

### 10.4 Build rules for motion

- Every animation runs on the UI thread. Reanimated shared values drive Skia. Nothing animates through React state.
- The dial, pillars, charts and seals are Skia canvases. Numerals are Skia text set in Khand, with each digit in a fixed slot so that counting never shifts the layout. No font axis is animated.
- Three runtime shaders: the sky wash, the horizon wave and the seal ink. Each has a static fallback image.
- Every animation is interruptible and continues from its current value.
- No idle loops. The sync band and the Breathe disc are the only animations that repeat.
- Sound is off by default. If the user turns it on, three short sounds exist: reveal, goal, seal.
- Reduced motion: every sweep, count and wave becomes a 150 ms fade. Haptics stay.
- A developer screen at `/dev/motion` plays each animation alone, with a 0.1× speed switch.

### 10.5 Performance budget

| Measure | Budget |
| --- | --- |
| Frame rate | The screen's native rate, 120 Hz where available, with no dropped frames during the reveal on a mid-range Android phone |
| Hero canvas | Under 4 ms of draw time per frame |
| Cold start to the dial in its final state | Under 2 seconds, from stored data, before any network call |
| Tap to detail screen | First frame within 100 ms |

### 10.6 Fluid interface rules

These come from Apple's fluid interface principles (User research tab, Section 3) and are requirements R-08 and R-09.

| Rule | Spec |
| --- | --- |
| One spatial model | Days move left and right. Detail screens move forward and back. Sheets rise from the bottom. No transition breaks this |
| One-to-one tracking | While a finger is down, content follows it exactly. The dial morphs by swipe position, sheets by drag distance |
| Velocity hand-off | On release, the spring starts with the finger's velocity |
| Projection | A flick lands where its momentum would carry it: the next day, or a sheet open, half open or closed |
| Rubber banding | Past an edge, movement continues at about half rate and springs back |
| Interruption | A new touch takes over any running animation from its current value. Input is never locked |
| Response | Something visible changes within one frame of touch-down |
| Collapsing hero | As Today scrolls, the Horizon dial shrinks into the Horizon bar in step with the scroll position, and expands the same way |
| Damping | Start fully damped. Add overshoot, about 80% damping, only where the gesture itself carried momentum |

### 10.7 The seal in 3D

A seal is a real object: a thin medallion the user can turn over.

| Aspect | Spec |
| --- | --- |
| Shape | A disc with a 28-point scalloped rim and a bevelled edge. Thickness is 6% of the diameter |
| Front | The motif raised from the face by a height map. Matte ink surface, roughness 0.8. The raised motif is slightly glossier, 0.35 |
| Back | Engraved text: the seal's name, the date earned and the evidence line |
| Light | One key light from the upper left and one rim light from behind. No environment map and no drop shadow |
| Touch | Drag turns it about both axes with inertia. Released under 90° it springs back to the front. Past 90° it completes the flip |
| Tilt | The gyroscope tilts it up to 6° and moves the highlight |
| Grid | Twelve or more seals at full frame rate. If true 3D cannot hold that, the grid uses a lit normal map in Skia and only the opened seal is true 3D |
| Engine | A GPU layer beside Skia: WebGPU or OpenGL through a maintained React Native binding. VERIFY which is stable at build time |

### 10.8 Alive, never busy

The app must never look like a static page, and it must never move without a reason. Liveliness comes from six sources.

1. **Arrival.** When data lands, values glide from old to new.
2. **Touch.** Every press, drag and release gets a visible and a haptic answer.
3. **Scroll.** The hero, headers and charts respond to scroll position.
4. **Time.** The Tonight card counts down to bedtime in whole minutes. The theme changes at sunrise and sunset if the user turned that setting on.
5. **Entry.** A chart draws itself once when it first appears.
6. **Events.** The morning reveal, a goal reached, a seal earned.

Nothing loops while the user is idle. No shimmer, no breathing glow, no floating particles.

## 11. Technical architecture

Ojas is one Expo app in a small monorepo: a pure TypeScript scoring engine, a source layer for Google Health and Health Connect, a SQLite store, and a Skia interface. Nothing runs on a server.

### 11.1 Stack

Use the latest stable release of each at build time. VERIFY every package name and that it is still maintained before installing.

| Layer | Choice |
| --- | --- |
| Language | TypeScript, strict mode |
| App shell | Expo with Expo Router, new architecture on |
| Graphics and motion | `@shopify/react-native-skia`, `react-native-reanimated`, `react-native-gesture-handler` |
| Storage | `expo-sqlite` with Drizzle ORM and live queries. `react-native-mmkv` for small preferences |
| UI state | Zustand |
| Google sign-in | `@react-native-google-signin/google-signin`. Tokens in `expo-secure-store` |
| Health Connect | `react-native-health-connect`, Android only |
| Background work | `expo-background-task`, `expo-notifications` |
| Device | `expo-haptics`, `expo-location` for Start workout, `expo-local-authentication` for app lock |
| Maps | MapLibre with an open tile source. VERIFY the tile provider's terms |
| Widgets | Android: `react-native-android-widget`. iPhone: a WidgetKit target in SwiftUI |
| Tests | Vitest for the engine with fast-check for property tests. Jest and React Native Testing Library for components. Maestro for end-to-end flows |
| Builds | A local Gradle build for the Android APK. EAS Build when iPhone is added |

### 11.2 Repository layout

```
ojas/
  SPEC.md                     this document
  ANNEX.md                    Fitbit_Air_Body_Intelligence_Spec.md
  apps/mobile/
    app/                      routes: (tabs)/today, body, move, you, plus modals
    src/components/           Horizon components
    src/features/             one folder per screen group
    src/dev/                  /dev/kit, /dev/motion, /dev/probe
  packages/engine/            pure scoring functions and their tests
  packages/sources/           HealthSource interface: google/, healthconnect/, demo/
  packages/store/             Drizzle schema, migrations, repositories
  packages/tokens/            horizon.json and the generated TypeScript
  docs/                       DEVIATIONS.md, PROBE.md, decisions/
```

### 11.3 Data flow

1. Sync asks each source for points newer than its cursor, then re-pulls the last 72 hours.
2. Raw responses are archived, compressed and hashed, and kept for 30 days.
3. Mappers turn them into typed rows.
4. The correction layer writes adjusted values beside the raw ones.
5. The engine recomputes each affected day and stores scores with a version stamp.
6. Live queries push new values to the screens, which animate from old to new.
7. Notifications fire from the results of step 5.

### 11.4 Source interface

```ts
interface HealthSource {
  id: 'google' | 'healthconnect' | 'demo';
  connect(): Promise<ConnectResult>;
  status(): Promise<SourceStatus>;
  pull(type: DataType, from: Instant, to: Instant): AsyncIterable<RawPage>;
}
```

Google wins when two sources hold the same point. Health Connect fills types or hours Google has not delivered yet. Every row records where it came from.

### 11.5 Tables

| Table | Holds |
| --- | --- |
| `sync_cursor` | Per data type: last point time, last run, status, last error |
| `raw_payload` | Archived responses: type, fetched time, hash, compressed body |
| `hr_minute` | One row per minute: min, mean, max, sample count, source |
| `hr_raw` | Raw samples, kept only inside workouts and for the last 3 days |
| `steps_minute`, `energy_minute` | Per-minute steps and active kilocalories |
| `sleep_session`, `sleep_stage` | Sessions with raw and adjusted minutes, and their stage intervals |
| `nightly` | One row per night: resting HR, HRV, respiratory rate, blood oxygen, skin temperature with Google's baseline and spread, VO2 max |
| `workout`, `strength_set` | Sessions from Google or logged in Ojas, effort rating, TRIMP, Load, and logged sets |
| `baseline` | Per day and metric: median, spread, night count |
| `day_score` | Per day and score: value, band, confidence, inputs as JSON, engine version |
| `goal`, `goal_pause` | Targets by weekday and paused dates |
| `behaviour`, `journal_entry` | Tracked behaviours and daily answers |
| `seal` | Replaced in version 2 by seal\_award (Flows tab, group F). Do not create this table |
| `profile`, `settings` | Birth date, sex, height, weight, maximum heart rate, base sleep need, preferences |

**Tables added in version 2**

| Table | Holds |
| --- | --- |
| `daily_focus` | Per date: the proposed action, its parameters, anchor, state and completion time |
| `goal_event` | Per date and goal: when it was reached and when it was celebrated. Unique on date plus goal |
| `target_proposal` | Monday's proposals and the user's answer to each |
| `sleep_plan` | Per night: the need, its parts, the planned bedtime and wake time |
| `seal_award`, `celebration_queue`, `seal_progress`, `record` | Seals and records. See the Flows tab, group F |
| `week_plan`, `week_note` | Next week's goals, and the user's own words about the week |
| `breathe_session` | Start time and length |
| `notification_log` | What was sent, when, and of what kind |
| `day_state` | Per date: fresh, stale, band not worn or paused |
| `widget_snapshot` | The last values handed to widgets, with their time |
| `model_install` | Installed on-device models: name, file, checksum, size, install time |

**Tables for the layout and its memory**

| Table | Holds |
| --- | --- |
| `home_layout` | One row: the layout as JSON (ordered blocks, each with type, size and options), its schema version, when it changed, and whether it came from a preset or the user |
| `layout_history` | The ten most recent earlier layouts, newest first |
| `ui_state` | Key and value pairs for remembered interface choices, each with an optional expiry |

**Days.** Body scores belong to the day you woke into, so a night's sleep and its HRV count for the morning after. The daily three run midnight to midnight in local time. Store every timestamp in UTC with its offset, and assign days from the offset on the point, so travel does not shift history.

### 11.6 Privacy and security

- Tokens in the platform keystore. Database encrypted at rest. VERIFY the SQLCipher option in `expo-sqlite`.
- Optional app lock with fingerprint or face.
- No analytics kit and no crash reporter by default. Health values never leave the phone except through the user's own export, doctor report or encrypted Drive backup (Section 16).
- Export: one zip of JSON and CSV. Delete all data: wipes the database and tokens and revokes the Google grant.

### 11.7 Tests

| Layer | What is tested |
| --- | --- |
| Engine | Every formula against the worked examples in Section 7. Property tests: Load stays in 0..21 and never falls as TRIMP rises. Readiness stays in 1..99 and never falls as any z-term rises. Sleep need stays within base and base + 120 |
| Mappers | Fixtures recorded by the probe, with real values replaced |
| Golden dataset | The 180-day demo data has a stored snapshot of every score. A formula change must raise the version and update the snapshot on purpose |
| Components | Each state in Section 8.3. Image snapshots of the Horizon dial at five values in both themes |
| End to end | Onboarding in demo mode, swiping days, opening each detail screen, changing a target, earning a seal |
| Motion | Manual review on `/dev/motion` against Section 10, plus a frame-time capture of the reveal |

### 11.8 On-device models

The engine exposes `daySummary(date)`, a small JSON object with each score, its contributors and its change from baseline. It is the only input the optional on-device models in Settings receive (Flows H8). A model writes Notes about that object. It never sees raw samples, and any output containing a number that is not in the object is discarded.

**Runtime and catalogue.** Models run through a maintained on-device runtime, such as `llama.rn` for GGUF files or Google's LiteRT runtime. VERIFY both at build time. The catalogue is a JSON file in the repo: name, size, licence, download address, SHA-256 and minimum memory for each model. Start with two models of 1 to 4 billion parameters. The interface never uses the words AI, assistant or coach. A model's output is called Notes.

## 12. Build plan for Claude Code

Build in seven phases, each with a gate that must pass before the next begins. Phase 0 proves the data route before any screen exists, because every later phase depends on it.

### 12.1 Working rules for every session

1. One phase per branch. Each session starts from `docs/PROGRESS.md` and reads only what its task card lists.
2. The tasks, their files and their tests are in `spec/TASKS.md`. No approval step exists.
3. Engine code is test-first. UI tests use the demo source and never mock the engine.
4. One commit per finished task, tests green.
5. Dependencies come from `00_START.md` section 6. A DECISION is never changed. Google Cloud settings are the owner's (HUMAN-01) and are never touched by the build.
6. End each phase with `/review phase-N`. Its report goes to `docs/reviews/phase-N.md`, with the gate checklist, test output, screenshots, and frame-time captures where the gate asks for them.

### 12.2 Things only you can do

- Create the Google Cloud project, enable the Google Health API, set up the consent screen and set it to In production.
- Wear the Air day and night, and keep the Google Health app syncing.
- Install the development build on your phone and sign in.
- Put both spec files in the repo root.
- Review motion on the real device. A simulator cannot judge it.

### 12.3 Phases

**Phase 0: access and probe**

Scaffold the monorepo and tokens. Build Google sign-in. Write the probe at `/dev/probe`: pull 7 days of every data type in Section 5.3 and print field paths, types, counts and sampling gaps. It must never print a reading.

- [ ] Sign-in works on your phone and the grant survives 8 days
- [ ] `docs/PROBE.md` lists the observed shape and cadence of every type
- [ ] Every VERIFY in Sections 5.3 to 5.5 is marked confirmed or logged in DEVIATIONS.md
- [ ] The A-list in Section 13 is answered

**Phase 1: engine and demo data**

Implement Sections 7.1 to 7.10 and 7.13 in `packages/engine`. Port the correction layer from the annex. Build the store schema and the demo source with 180 days of plausible data. Transcribe the FRIEND tables from the paper.

- [ ] Every worked example in Section 7 passes as a unit test
- [ ] Property tests pass
- [ ] The golden snapshot of 180 demo days is stored
- [ ] `docs/REFERENCES_CHECK.md` traces each coefficient to its paper, with the page or table

**Phase 2: the Horizon kit and the Body lens**

Build every component in Section 9.5 on `/dev/kit`. Build Today with the Horizon dial, the Readiness, Load, Sleep and Vitals detail screens, the Explain sheet, the states in Section 8.3, the morning reveal and day swiping. All on demo data.

- [ ] Image snapshots match in both themes
- [ ] The reveal follows the timeline in Section 10.2 and meets the budget in Section 10.5
- [ ] Reduced motion works on every screen
- [ ] Nothing listed in Section 9.9 appears

**Phase 3: real data and the Day lens**

Build the Google source: incremental sync, 72-hour re-pull, backfill, background task, freshness. Then onboarding, the daily three, day goals detail, targets by weekday, pause days, the calendar, workouts, training balance, cardio fitness, the Tonight card and notifications.

- [ ] Seven days of your own data agree with the Google Health app: steps within 1%, time asleep equal before correction, resting heart rate equal
- [ ] Sync recovers from airplane mode, an expired token and a 429
- [ ] The morning notification arrives within one sync of waking

**Phase 4: habits and depth**

Journal and insights, Week plan and recap, Strength log with the Load add-on, Stress and Breathe, Trends, recovery heart rate, Today's one, the day mark, Momentum and adaptive targets.

- [ ] Tests cover Sections 7.8, 7.12 and 7.13
- [ ] No insight appears below its data threshold

**Phase 5: delight**

Seals in 3D with their animation, share cards, widgets, Start workout, Vitality Age, optional sounds, and the optional sunrise and sunset theme switch.

- [ ] Motion review passes on the device at normal and 0.1× speed
- [ ] Widgets refresh after a background sync
- [ ] Vitality Age shows its sources and its caveat

**Phase 6: optional**

In any order: iPhone build, Health Connect source, Takeout history import, Strava, the Models screen with on-device models reading `daySummary`, a sync server for friends and competitions, and a cycle log. Section 16.8 places each version 3 feature in a phase.

### 12.4 Prompts

None are needed. `/task next` builds the next card in `spec/TASKS.md`, `/check` runs the checks, and `/review phase-N` closes a phase. When a screen looks generic, compare it with Sections 9 and 10 token by token, list every place it departs from Horizon or matches a pattern banned in Section 9.9, and fix those.

## 13. Research backlog

This is the research still open after this document, grouped by when it has to be done. The A-list blocks the build. The rest improve accuracy and polish.

### A. Data questions, answered by the Phase 0 probe

- [ ] Does Google grant the restricted Health scopes to a native Android or iPhone client of an unverified app? If not, build the token broker.
- [ ] Does the grant survive past 7 days with the project In production?
- [ ] Heart rate on the Air: real cadence, rows per day, page cap.
- [ ] Which VO2 max type does the Air fill: `daily-vo2-max`, `run-vo2-max` or `vo2-max`?
- [ ] Which HRV field matches the number in the Google Health app: the nightly average or the deep-sleep RMSSD?
- [ ] Which date does Google give a night's HRV, resting heart rate, respiratory rate and temperature: the bedtime day or the wake day?
- [ ] Do naps arrive as separate sessions marked as not the main sleep?
- [ ] Which exercise types appear for strength, cycling and yoga? Do splits and routes arrive?
- [ ] Are blood oxygen and skin temperature present every night? After how many nights does temperature begin?
- [ ] How long does a reading take to travel from band to API on a normal day? Measure 20 cases.
- [ ] Does a 429 carry `Retry-After`? Are the 14-day and 90-day windows enforced?
- [ ] Android: does the Google Health app write Air data into Health Connect on your phone, and how late?
- [ ] iPhone: does the Google Health app write Air data into Apple Health?

### B. Reference-app study, before Phase 2

- [ ] Walk through every screen of the current Whoop app and of Apple Fitness with a watch, from a friend's device or recent review videos. Record flow, order and wording patterns in `docs/research/reference-walkthrough.md`. Record behaviour, never artwork.
- [ ] Settle each VERIFY in Sections 2 and 3: Apple's goal defaults, weekday targets and pause days, competition scoring, cardio fitness levels, Whoop's community features.
- [ ] Time the reference apps' main animations from screen recordings, to calibrate how long a fill or a count should feel. Use the timings as a sanity check on Section 10.

### C. Science checks, Phase 1 and after

- [ ] Open every paper in Section 15 and confirm each coefficient with its page or table. I took the figures from the published abstracts and my earlier research for your annex, and did not reopen the full texts today.
- [ ] Transcribe the FRIEND VO2 max percentile tables.
- [ ] Fit the dose-response curves for Vitality Age from the steps, activity, strength and regularity papers.
- [ ] After 30 days of your data, tune the DECISION constants. Load: compare day ranks with Google's Cardio Load in the app and adjust the 110 if they disagree. Readiness: aim for roughly one day in three high, half steady, one in six low, and adjust the 0.2 and 0.9.
- [ ] Log Ojas Readiness beside Google's Daily Readiness for 30 days and check that they move in the same direction.
- [ ] Find your real maximum heart rate from a hard effort, and enter it.
- [ ] If you can borrow a chest strap, record five workouts with both and check the heart rate clean-up rules in the annex.

### D. Design research, before and during Phase 2

- [ ] Test Khand and Hind on the phone at Hero and Micro sizes: numeral shapes, digit slots while counting, and Hindi strings beside English ones.
- [ ] Check the eight data colours on your screen in daylight and through a colour-blindness simulator.
- [ ] Show a paper sketch of the Horizon dial to five people. Can each read Readiness, Load and Sleep within five seconds without help? If not, strengthen the labels before building.
- [ ] Draw the seal motifs as original artwork, starting with twelve.
- [ ] Record or commission the three sounds.

### E. Only if you publish Ojas for others

- [ ] Google OAuth verification for restricted scopes, and the security assessment Google may ask for.
- [ ] Google Play's health apps declaration and Health Connect policy.
- [ ] A privacy policy and consent flow that meet India's Digital Personal Data Protection Act.
- [ ] A trademark search for the final name.
- [ ] Legal advice on where wellness ends and regulated medical software begins.

### F. Real people, to replace the panel

- [ ] Talk to five Fitbit Air owners about the Google Health app: what they open it for, what annoys them, what they miss from the old Fitbit app.
- [ ] Run the bad-week read-aloud test on every string with three people.
- [ ] Use Today's one yourself for 14 days and record how often you did it. Under half means the actions are too big.
- [ ] Show the Screens tab images to five people for five seconds each, then ask what each number means.
- [ ] Ask one doctor or physiotherapist to read the Vitals notices and the doctor prompt.

## 14. Legal, privacy and health-safety rules

Ojas does what the reference apps do and looks like neither of them. That boundary keeps the app publishable, and the health rules below keep it safe to use. This section is information, and I am not a lawyer.

### 14.1 Brand and design boundaries

| Rule | Why |
| --- | --- |
| No Whoop, Apple, Fitbit or Google names in the app name, icon or store listing, beyond a factual line such as "reads Fitbit Air data through Google Health" | Trademarks. Google also publishes brand guidelines for apps that use the Health API. VERIFY them before any public listing |
| No copied logos, icons, screenshots, award artwork, sounds or help text | Copyright |
| No ring graphic for the daily goals | Apple's developer guidelines say its ring element is only for Move, Exercise and Stand, must not be replicated or modified for other purposes, must not be imitated by another ring-like element, and must not appear in an app icon or marketing ([Apple](https://developer.apple.com/design/human-interface-guidelines/activity-rings)). Ojas uses pillars |
| Own names for every feature: Readiness, Load, Burn, Zone, Hours, Seals, Vitality Age | Avoids confusion with the reference products |
| No code copied from pulse or noop if Ojas may ever earn money | Both use the PolyForm Noncommercial licence (Section 4) |
| Read both app stores' current rules on copycat and impersonating apps before submitting | I did not open those policy pages today |

### 14.2 Health-safety rules

1. **Wellness wording.** Every score's Explain sheet ends with: "Ojas is a wellness tool. It does not diagnose, treat or prevent any condition."
2. **No illness names.** A vitals notice says your signals are outside your usual range and suggests rest. It never names a disease.
3. **Doctor prompts.** Use the safety alert rules in your annex unchanged. Beside them, one fixed line: "How you feel outranks any number here. Chest pain, fainting or breathlessness at rest need urgent care."
4. **Adults only.** The formulas assume an adult. Vitality Age is hidden for anyone under 18.
5. **Medication and conditions.** A profile switch for "heart medication or a heart rhythm condition" adds a notice that heart rate based scores may mislead, and turns off Load target suggestions.
6. **No diet coaching.** Calories are shown as estimates. Ojas sets no weight-loss target and suggests no calorie deficit.
7. **Rest is never punished.** A paused or low-Readiness day breaks no streak and triggers no nagging.
8. **Show the accuracy.** Each metric's Explain sheet carries its accuracy grade from the annex.

### 14.3 Privacy

- Health data stays on the phone. The only network calls are to Google for sign-in, data and the optional Drive backup, to a model host during a download the user started, and to one weather source if the user turns on Air and heat (R-14, R-29).
- Google's API Services User Data Policy, including its Limited Use terms, governs Google Health data: no selling, no advertising use, no transfer beyond the user-facing feature. It binds you fully once other people use the app.
- If a cloud language model is ever added, send only the `daySummary` object, ask first, and name the provider on the consent screen.
- India's data protection law exempts personal and domestic use, as I understand it. It applies once you handle other people's data. Confirm with a lawyer before a public release.
- The user can export everything and delete everything at any time (Section 11.6).

## 15. Sources

Web pages were read on 28 Nov 2026. Paper figures come from the published abstracts and from the research behind your annex. I did not reopen the full texts today, so Phase 1 confirms each coefficient and each DOI (Section 13 C).

Sources added in version 2, for user sentiment, Google research, health bodies and behaviour science, are listed in the User research and Research library tabs.

### 15.1 Product and platform pages

| Topic | Source |
| --- | --- |
| Google Health API: overview and Fitbit Web API shutdown | [About the Google Health API](https://developers.google.com/health/about) |
| Google Health API: data types and scopes | [Data types](https://developers.google.com/health/data-types) |
| Google Health API: moving off the Fitbit Web API | [Migration guide](https://developers.google.com/health/migration) |
| Fitbit Air October 2026 update | [Google blog](https://blog.google/products-and-platforms/products/google-health/fitbit-google-health-updates/), [9to5Google](https://9to5google.com/2026/10/23/google-health-5-11-release-notes/) |
| Whoop scores and scales | [App Store listing](https://apps.apple.com/app/id933944389), [developer docs](https://developer.whoop.com/docs/whoop-101), [Strain 101](https://www.whoop.com/au/en/thelocker/how-does-whoop-strain-work-101), [Recovery 101](https://www.whoop.com/ch/pt/thelocker/how-does-whoop-recovery-work-101/) |
| Whoop features | [2025 launches](https://www.whoop.com/us/en/thelocker/everything-whoop-launched-in-2025/), [2026 updates](https://www.whoop.com/us/en/thelocker/2026-whats-new/), [Healthspan](https://www.whoop.com/us/en/thelocker/healthspan/), [How it works](https://www.whoop.in/pages/how-it-works) |
| Apple Fitness features | [App Store listing](https://apps.apple.com/app/id1208224953), [iPhone User Guide: trends](https://support.apple.com/en-lamr/guide/iphone/iph4c34a8a95/16.0/ios) |
| Apple training load | [Apple Watch User Guide](https://support.apple.com/guide/watch/apde4c07a6cf), [DC Rainmaker](https://dcrainmaker.com/2024/06/apples-new-watchos-11-trainining-load-turn-by-turn-trail-routes-and-more.html) |
| Apple sleep score | [Apple Watch User Guide](https://support.apple.com/guide/watch/apded441a669), [MacRumors](https://www.macrumors.com/2025/11/04/watchos-26-2-updates-sleep-score-ranges/) |
| watchOS 27 and iOS 27 | [Apple](https://support.apple.com/149077), [MacRumors](https://www.macrumors.com/2026/06/08/watchos-27-workout-buddy-upgrades-better-sleep-tracking/), [Macwelt](https://www.macwelt.de/article/3165388/ios-27-das-ist-neu-in-health-und-fitness.html) |
| Apple's rules on its ring element | [Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/activity-rings) |

### 15.2 Code read

| Repo | What I used |
| --- | --- |
| [adityaongit/pulse](https://github.com/adityaongit/pulse) | README, NOTICE, `docs/data-notes.md`, `docs/technical-details.md`, `docs/google-verification.md`, `docs/research/google-health-coverage.md`, `docs/research/google-vs-pulse-metrics.md`, `docs/mobile.md`, and the constants in `src/core/scoring/` |
| [ryanbr/noop](https://github.com/ryanbr/noop) | Named by pulse as the origin of its scoring. I did not read it |

### 15.3 Papers

| Used for | Paper | Link |
| --- | --- | --- |
| Maximum heart rate formula | Tanaka, Monahan, Seals. Age-predicted maximal heart rate revisited. J Am Coll Cardiol 2001 | [doi](<https://doi.org/10.1016/S0735-1097(00)01054-8>) |
| Heart rate reserve | Karvonen, Kentala, Mustala. The effects of training on heart rate. Ann Med Exp Biol Fenn 1957 | No DOI |
| Intensity classes | Garber et al. ACSM position stand on exercise quantity and quality. Med Sci Sports Exerc 2011 | [doi](https://doi.org/10.1249/MSS.0b013e318213fefb) |
| TRIMP | Banister. Modeling elite athletic performance. In: Physiological Testing of the High-Performance Athlete, 1991 | Book chapter |
| Session effort load | Foster et al. A new approach to monitoring exercise training. J Strength Cond Res 2001 | No DOI on file |
| Weighted load ratio | Williams et al. Better way to determine the acute:chronic workload ratio? Br J Sports Med 2017 | [doi](https://doi.org/10.1136/bjsports-2016-096589) |
| Load ratio window | Gabbett. The training-injury prevention paradox. Br J Sports Med 2016 | [doi](https://doi.org/10.1136/bjsports-2015-095788) |
| Limits of the load ratio | Impellizzeri et al. Acute:chronic workload ratio: conceptual issues and fundamental pitfalls. Int J Sports Physiol Perform 2020 | [doi](https://doi.org/10.1123/ijspp.2019-0864) |
| HRV and training status | Plews et al. Training adaptation and heart rate variability in elite endurance athletes. Sports Med 2013 | [doi](https://doi.org/10.1007/s40279-013-0071-8) |
| HRV and training status | Buchheit. Monitoring training status with HR measures. Front Physiol 2014 | [doi](https://doi.org/10.3389/fphys.2014.00073) |
| Wearable signals before illness | Mishra et al. Pre-symptomatic detection of COVID-19 from smartwatch data. Nat Biomed Eng 2020 | [doi](https://doi.org/10.1038/s41551-020-00640-6) |
| Wearable signals before illness | Quer et al. Wearable sensor data and self-reported symptoms for COVID-19 detection. Nat Med 2021 | [doi](https://doi.org/10.1038/s41591-020-1123-x) |
| Wearable signals before illness | Natarajan, Su, Heneghan. Assessment of physiological signs associated with COVID-19 measured using wearable devices. npj Digit Med 2020 | [doi](https://doi.org/10.1038/s41746-020-00363-7) |
| Sleep duration range | Hirshkowitz et al. National Sleep Foundation's sleep time duration recommendations. Sleep Health 2015 | [doi](https://doi.org/10.1016/j.sleh.2014.12.010) |
| Sleep debt accumulates | Van Dongen et al. The cumulative cost of additional wakefulness. Sleep 2003 | [doi](https://doi.org/10.1093/sleep/26.2.117) |
| Sleep need in athletes | Walsh et al. Sleep and the athlete: narrative review and 2021 expert consensus. Br J Sports Med 2021 | [doi](https://doi.org/10.1136/bjsports-2020-102025) |
| Sleep quality marks | Ohayon et al. National Sleep Foundation's sleep quality recommendations. Sleep Health 2017 | [doi](https://doi.org/10.1016/j.sleh.2016.11.006) |
| Sleep regularity index | Phillips et al. Irregular sleep/wake patterns are associated with poorer academic performance. Sci Rep 2017 | [doi](https://doi.org/10.1038/s41598-017-03171-4) |
| Regularity and mortality | Windred et al. Sleep regularity is a stronger predictor of mortality risk than sleep duration. Sleep 2024 | [doi](https://doi.org/10.1093/sleep/zsad253) |
| Fitbit sleep accuracy | Haghayegh et al. Accuracy of wristband Fitbit models in assessing sleep. J Med Internet Res 2019 | [doi](https://doi.org/10.2196/16273) |
| Calorie estimate error | O'Driscoll et al. How well do activity monitors estimate energy expenditure? Br J Sports Med 2020 | [doi](https://doi.org/10.1136/bjsports-2018-099643) |
| Activity guidelines | Bull et al. WHO 2020 guidelines on physical activity and sedentary behaviour. Br J Sports Med 2020 | [doi](https://doi.org/10.1136/bjsports-2020-102955) |
| Breaking up sitting | Dunstan et al. Breaking up prolonged sitting reduces postprandial glucose and insulin responses. Diabetes Care 2012 | [doi](https://doi.org/10.2337/dc11-1931) |
| Stress and HRV | Kim et al. Stress and heart rate variability: a meta-analysis and review. Psychiatry Investig 2018 | [doi](https://doi.org/10.30773/pi.2017.08.17) |
| VO2 max fallback | Uth et al. Estimation of VO2max from the ratio between HRmax and HRrest. Eur J Appl Physiol 2004 | [doi](https://doi.org/10.1007/s00421-003-0988-y) |
| Fitness percentiles | Kaminsky et al. Reference standards for cardiorespiratory fitness: the FRIEND registry. Mayo Clin Proc 2015 | [doi](https://doi.org/10.1016/j.mayocp.2015.07.026) |
| Heart rate recovery | Cole et al. Heart-rate recovery immediately after exercise as a predictor of mortality. N Engl J Med 1999 | [doi](https://doi.org/10.1056/NEJM199910283411804) |
| Fitness and mortality | Kodama et al. Cardiorespiratory fitness as a quantitative predictor of all-cause mortality. JAMA 2009 | [doi](https://doi.org/10.1001/jama.2009.681) |
| Resting heart rate and mortality | Zhang, Shen, Qi. Resting heart rate and all-cause and cardiovascular mortality. CMAJ 2016 | [doi](https://doi.org/10.1503/cmaj.150535) |
| Sleep duration and mortality | Cappuccio et al. Sleep duration and all-cause mortality. Sleep 2010 | [doi](https://doi.org/10.1093/sleep/33.5.585) |
| Steps and mortality | Paluch et al. Daily steps and all-cause mortality: a meta-analysis of 15 international cohorts. Lancet Public Health 2022 | [doi](<https://doi.org/10.1016/S2468-2667(21)00302-9>) |
| Activity dose and mortality | Arem et al. Leisure time physical activity and mortality. JAMA Intern Med 2015 | [doi](https://doi.org/10.1001/jamainternmed.2015.0533) |
| Strength training and mortality | Momma et al. Muscle-strengthening activities and risk of mortality and major diseases. Br J Sports Med 2022 | [doi](https://doi.org/10.1136/bjsports-2021-105061) |

### 15.4 Your earlier file

`Fitbit_Air_Body_Intelligence_Spec.md` holds the device specification, the accuracy evidence, the correction layer and a longer reference list. Section 5.1, the Health Connect column in Section 5.2 and every ADJ reference above rely on it.

## 16. Version 3: recheck results and 32 added features

Version 3 does two things. It corrects what a full recheck of the pack found, and it adds 32 features. Each feature has a rule, a table, a flowchart and a place in the daily loop. None adds an AI element: every new number comes from a fixed rule in the engine.

### 16.0 What the recheck found

| Check | Result | Fix |
| --- | --- | --- |
| All 42 flowcharts run through the Mermaid 12.4.0 parser | All 42 parse | None needed |
| Structure lint on each chart: dead ends, decisions with one exit, steps nothing leads to | One fault. H8 had a decision with only a Yes exit | No exit added |
| Every table named in a flow exists in 11.5 | All exist. 11.5 still listed the old `seal` table beside `seal_award` | Old table marked as replaced |
| Every action in 8.1 and 8.2 has a flowchart | Eight did not: edit a workout, tracked behaviours, quiet mode, settings, profile, vitals notice, monthly challenge, nap | Flows group J, and I22 for naps |
| Seals against the ten rules | 8.4 awarded unbroken day streaks, which rule 9 and Psychology 3.5 rule out | Cumulative days and consistent weeks |
| Add button list in 8.1 against the flows | The two lists differed | Aligned |
| Privacy lines in 11.6 and 14.3 against R-14 | The model download host was missing | Aligned |
| Contrast figures in 9.2 | Correct on the ground and on surface.1. On surface.2 in the light theme, text.low reaches only 4.5 to 1 | 9.2 now says so and bars that pairing |
| Feature matrix count | 39 rows: 24 full, 9 partial, 6 not built. Correct | None |
| Worked examples in Section 7 | Recomputed: Readiness 58, 21 and 79, sleep need 546 minutes, sleep score 80. All match | None |
| Words against the glossary | Section 9 said "normal" where the glossary says "usual" | Reworded |

**The chat you asked me to draw on.** I searched your past chats for a "nerve" or "Nova" fitness app and found no chat by either name. Your one earlier fitness chat is "Fitbit Air health research". It produced `Fitbit_Air_Body_Intelligence_Spec.md`, which is already the annex here. Section 16.1 puts its features on screen. If you meant a different chat, send me its title and I will add what is in it.

### 16.1 From your earlier Fitbit Air research

The annex defined these as metrics. Version 3 gives each one a place on screen, a rule and a flow.

**F-01 Night heart.** Three numbers from the night's heart rate, shown as rows on Sleep detail and as tiles.

- Sleeping heart rate: the mean over minutes asleep in the main sleep.
- Lowest point: the minimum of the 10-minute rolling mean, with its clock time and how far through the night it fell. Popular advice reads a lot into this timing and studies support little of it, so the Explain sheet labels it exploratory (annex 5.2).
- Day-night dip: still-awake mean between 10:00 and 20:00, minus sleeping heart rate, divided by the awake mean. Example: 72 awake and 55 asleep give 23.6%. A dip of 10% or more is the usual cut-off in ambulatory monitoring (annex 5.2). Ojas shows the user's own trend and no label.
- Stored in `day_score`. Step: Check. Flows B6 and G1.

**F-02 Pre-bed heart rate.** The median heart rate over the last 60 minutes before sleep onset, counting only 5-minute windows with fewer than 30 steps and no workout (annex 5.3).

- Shown beside its usual value on Sleep detail and as a tile. It needs 30 valid minutes in that hour, else a dash.
- A value above the usual range can appear in What was different (F-05). Experiments (F-13) can use it as an outcome.
- Stored in `day_score`. Step: Close.

**F-03 Morning feel and Readiness agreement.** After the morning reveal, one optional tap answers "How do you feel?" with one of five words: drained, low, okay, good, great.

- Agreement: over the last 60 days, the share of answered mornings where the Readiness band and the answer agree. Low agrees with drained or low, steady with okay, high with good or great.
- Shown on the Readiness Explain sheet once 30 mornings are answered: "Readiness matched how you felt on 7 of 10 mornings". This is rule 7 at work. The user sees how far to trust the score for their own body.
- Personal weights, off by default. After 60 answered mornings the engine can fit the five Readiness weights to the answers by least squares, clip each to 0.05..0.60, rescale them to sum to 1 and show old and new side by side. The user accepts or declines. The fit is plain arithmetic, tested like every other formula. DECISION. Source: annex 8.1.
- Stored in `morning_feel`. Step: Check. Flow I1.

**F-04 Vitals notice: suppressions, the long dip and the symptom check.** Section 7.9 stays the rule for raising a notice. Version 3 adds three things from annex Sections 8.2 and 9.

- Suppressions. A notice is held back, and listed in Vitals as "likely explained", when last night's journal has alcohol, yesterday's Load was 18 or more, Travel mode is on (F-25), or the only signal is skin temperature during a logged luteal phase (F-24).
- Long dip. When the 7-day mean of ln RMSSD sits under the baseline median by more than half a spread for 14 days, and resting heart rate rises over the same days, one calm line appears: "Your recovery signals have been low for two weeks. Ease training. See a doctor if you also feel unwell."
- Symptom check. The journal gains optional symptom switches: fever, sore throat, cough, unusual tiredness, dizziness, chest pain, fainting, palpitations, breathless at rest. The last four show the urgent-care line from 14.2 at once, with no score and no delay. Any symptom offers to pause the day. Resting heart rate under 40 together with dizziness or fainting shows "Please get medical advice".
- Ojas still names no illness (14.2). Stored in `symptom_entry` and `day_state`. Flows J6 and I13.

### 16.2 Understand

**F-05 What was different.** On a morning when Readiness is low, or 15 points under yesterday, the Readiness screen lists up to three stored facts that differ from the user's usual. The engine checks them in this fixed order:

1. Sleep under 85% of need
2. Sleep onset more than 60 minutes later than usual
3. Yesterday's Load above the top of its target range
4. Last night's journal: alcohol, a late meal or late caffeine
5. Pre-bed heart rate above its usual range
6. A time zone change in the last two days
7. A vitals notice
8. Sleep debt over 5 hours

Each line states the fact with its number: "Slept 6 h 10 min. Your need was 7 h 45 min." No line says "because". If nothing matches, the screen says: "Nothing in your data stands out. One low day is common." Step: Check, leading to Choose. Reads `day_score` and `journal_entry`. Writes nothing. Flow I2.

**F-06 Day notes.** One line of up to 80 characters on any day, with an optional tag: travel, exam, unwell, festival, late night, other. A noted day carries a small dot on every chart, and a tap shows the note. Trends can filter by tag. Stored in `day_note`. Step: Close. Flow I3.

**F-07 Compare two periods.** Pick two periods of 7 days or more: this week and last, this month and last, days with a tag and days without, or custom dates. Ojas shows the median of each chosen metric side by side, with the difference. A difference smaller than one baseline spread is marked "within your usual variation". No cause is stated (R-30). The last choice is kept in `ui_state`. Step: weekly loop. Flow I4.

**F-08 Social jet lag.** The gap in hours between mid-sleep on work nights and on free nights over the last 28 days (Wittmann 2006). Example: mid-sleep at 03:10 on work nights and 04:40 on free nights is 1.5 hours.

- Needs four nights of each kind. The user marks their work days in Settings, default Monday to Friday.
- Shown on Sleep detail and as a tile. When it is over 1 hour, Today's one may propose a free-day wake time within 60 minutes of the work-day one.
- Stored in `day_score`. Step: Check.

**F-09 Longest sit.** The longest waking stretch of the day in which every 10-minute window has fewer than 50 steps. Minutes inside a workout, or with heart rate reserve of 0.40 or more, are not sitting, so a bike ride does not count. Shown on Day goals beside Hours, and as a tile. The 50-step rule is a DECISION. Stored in `day_score`. Step: Do.

**F-10 Wear coverage, data health and charge window.**

- Coverage: minutes with a heart rate reading divided by 1,440, and the same for the night. A waking day under 60% shows Load and Zone as partial and never counts as a missed goal.
- Data health screen in Settings: last sync, a 14-day coverage strip, nights without data, engine version and the sync log.
- Charge window: the 45-minute waking window with the fewest steps across the last 14 days, never in the hour before bed. Shown as "A good time to charge: around 7:15 pm". Battery level appears only if the API exposes it. VERIFY in the Phase 0 probe.
- Stored in `day_state` and `day_score`. Flow J8.

### 16.3 Act

**F-11 Focus period, with Hold.** The user may pick one focus for four weeks: Sleep, Move more, Fitness, Strength, Calm or Hold.

- A focus multiplies its own gap by 1.5 in the Today's one rule (Psychology 3.1). The daily action leans that way without ignoring a larger problem elsewhere.
- A Focus card shows the week, 1 to 4, and one metric's trend. At the end, a review compares the median of the four weeks with the four weeks before, then offers keep, change or none.
- Hold is for exam weeks, travel and heavy work. Burn and Zone targets drop to 80%, Today's one offers only sleep and Hours actions, and seals and consistent weeks are untouched.
- One focus at a time. Stored in `focus_period`. Step: Choose. Flow I5.

**F-12 Backup time.** When accepting Today's one, the user can add a second anchor: "If lunch slips, after work". If the action is not done 30 minutes after the first anchor, one reminder goes out at the backup anchor. It stays inside the three-a-day limit and never fires after 8 pm for movement. Planning for the obstacle in advance is a tested technique (Sniehotta 2005, VERIFY). Stored in `daily_focus`. Step: Choose. Flow I6.

**F-13 Experiments.** A 14-day test of one change against one outcome, using the user's own data.

- Change, from a fixed list: no caffeine after 2 pm, no alcohol, lights out by the planned bedtime, a 10-minute walk after dinner, screens off 45 minutes before bed, Breathe before bed, a morning walk.
- Outcome, one of: sleep score, Readiness, resting heart rate, HRV, pre-bed heart rate, time asleep.
- Method: the 14 days before the start are the baseline. Each evening the journal asks whether the change was kept. At the end Ojas shows both medians, the difference, the share of days kept, and a permutation test with 10,000 shuffles, the same method as 7.12.
- Verdict, in fixed words. "Clear change": a difference of one baseline spread or more, p under 0.10, and the change kept on 70% of days. "No clear change" otherwise. "Not enough days" with under 10 valid days in either half.
- Worked example: sleep score medians of 70.5 before and 76 during, with all 14 days kept, give a difference of 5.5 and p under 0.01.
- The result screen says a before-and-after test cannot rule out other causes, and offers Repeat to confirm.
- Not offered: any experiment about eating less, weight, medicine or supplements.
- One experiment at a time. Stored in `experiment` and `experiment_day`. Step: weekly loop. Flow I7. Source: annex Section 11.

**F-14 Tonight lines.** Up to three optional lines under the bedtime on the Tonight card. Each is a clock time worked back from tonight's planned bedtime.

- Last caffeine: bedtime minus 8 hours. Caffeine taken 6 hours before bed still cut sleep by more than an hour in a trial (Drake 2013), so 6 hours is the floor and 8 is a DECISION.
- Last large meal: bedtime minus 3 hours. VERIFY.
- Wind down: bedtime minus 45 minutes. DECISION.
- No new notifications. The one bedtime reminder stays. Choices are stored in `settings`. Step: Close. Flow I8.

**F-15 Naps.** A sleep session under 3 hours that starts between 10:00 and 19:00, at least 60 minutes away from the main sleep, is a nap. The user can also mark one by hand.

- A nap lowers tonight's need by up to 60 minutes (7.6) and shows on the night strip as a short separate block.
- On a day with sleep performance under 70%, before 3 pm, Today's one may offer "A 20-minute nap before 3 pm" if the user allowed nap suggestions. Never later, so a nap cannot push bedtime. VERIFY the timing guidance.
- Stored in `sleep_session`. Flow I22.

**F-16 Comeback plan.** After four or more of the last seven days were paused, unworn or marked unwell, the first normal day offers an easier way back.

- Burn and Zone targets run at 70% for three days, then 85% for four, then return. Example: a Burn target of 450 becomes 320, then 380, then 450.
- The top of the Load target drops by 2 for the week.
- The user can decline. Finishing the plan earns the Return seal.
- The percentages are DECISIONS. Stored in `comeback_plan`. Step: Choose. Flow I9.

**F-17 Build for a date.** The user names an event and a date 4 to 24 weeks away. Ojas plans how much effort each week should hold. It does not prescribe sessions.

- Week effort is the sum of daily TRIMP. The start value is the median of the last four weeks.
- Each build week is 8% above the last build week. Every fourth week is 80% of the build week before it. The final two weeks are 70% and 50% of the peak.
- Worked example from a start of 400, over eight weeks: 432, 467, 504, 403, 544, 588, 412, 294.
- Any week that would lift Training balance above 1.3 is cut back to that limit (7.5). The daily Load target in 7.4 still rules each day.
- Shown as one line on the Week card: "This week: 310 of 467". Stored in `event_plan`. Step: weekly loop. Flow I10.
- The 8% step and the taper are DECISIONS. A trial found that a graded 10% programme did not prevent running injuries (Buist 2008, VERIFY). So the Training balance limit is the hard stop, and the percentage is only the pace.

**F-18 Breathe effect.** After a Breathe session, once heart rate has synced: the mean of the 3 minutes before against the final minute, shown on the session row as "Heart rate 78 to 71". The week recap counts calm minutes. Stored in `breathe_session`. Step: Do. Flow E3, then the sync hook in H1.

### 16.4 Fitness and strength

**F-19 Fitness checks.** Four short self-tests, done about once a month, each with its own trend. Heart rate recovery from 7.10 sits on the same screen.

- One-mile walk. Walk 1.6 km as fast as is comfortable. Ojas times it by GPS, or the user confirms a measured track. Heart rate at the finish comes from the band after the next sync. The estimate uses the published equation (Kline 1987): VO2 max in litres a minute = 6.9652 + 0.0091 × weight in pounds − 0.0257 × age + 0.5955 × sex (1 male, 0 female) − 0.2240 × minutes − 0.0115 × finishing heart rate. Multiply by 1,000 and divide by weight in kg.
- Worked examples: a man of 20 and 70 kg, 14.5 minutes, heart rate 140, gives 3.59 litres a minute, or 51.3 mL/kg/min. A woman of 30 and 60 kg, 15.5 minutes, heart rate 150, gives 2.20 litres a minute, or 36.7. VERIFY the age range the equation was built on.
- One-leg stand. Eyes open, hands on hips, up to 60 seconds a side. The user taps when the foot comes down. Being unable to hold 10 seconds was linked to higher mortality in adults aged 51 to 75 (Araujo 2022, VERIFY).
- Sit to stand. Stands from a chair in 30 seconds, arms crossed. Published norms cover ages 60 and over (CDC STEADI, VERIFY). Under 60, Ojas shows the user's own trend only.
- Push-ups. As many as possible without stopping. One study of male firefighters linked more push-ups with fewer heart events (Yang 2019, VERIFY). Own trend only.
- Before each check the screen says: stop if you feel pain, dizziness or chest discomfort. With the heart switch on in the profile, it adds: check with your doctor first (R-25).
- If Google supplies no VO2 max, the walk estimate feeds Cardio fitness ahead of the Uth fallback, tagged as an estimate.
- Stored in `fitness_check`. Records update. Step: monthly loop. Flow I11.

**F-20 Week minutes and intensity mix.**

- Week minutes = minutes with heart rate reserve from 0.40 to under 0.60, plus twice the minutes at 0.60 or more. This follows the WHO rule that vigorous minutes count double towards the weekly range of 150 to 300 (Bull 2020). Example: 96 moderate and 34 vigorous minutes give 164.
- Intensity mix: the week's training minutes split into easy (zones 1 and 2), moderate (zone 3) and hard (zones 4 and 5), as three shares. There is no target. The Explain sheet notes that many endurance plans keep most time easy (Seiler 2010, VERIFY).
- Shown on the Week screen and as a tile. Stored in `day_score` under a weekly key. Step: weekly loop.

**F-21 Brisk minutes, and Zone by pace.**

- A brisk minute has 100 steps or more. A fast minute has 130 or more. Those thresholds matched moderate and vigorous walking in adults aged 21 to 60 (Tudor-Locke 2019 and 2020).
- Brisk minutes show beside Zone on Day goals and as a tile.
- Zone by pace: when the heart switch is on in the profile, or the day's waking coverage is under 60%, a minute counts towards Zone if heart rate reserve is 0.40 or more, or steps are 100 or more. The Zone pillar then carries the words "counted by pace" (R-27).
- Stored in `day_score`. Step: Do. Flow J9.

**F-22 Strength helper.**

- Rest timer: starts when a set is logged. Default 90 seconds, with 60, 120 and 180 as choices. One haptic at the end.
- Progression hint: each exercise has a rep range, default 8 to 12. When every set reaches the top of the range at one weight in two sessions running, the next session shows "Try 2.5 kg more". It is a hint. Nothing changes until the user edits the weight. DECISION.
- Estimated one-rep maximum, for sets of 10 reps or fewer: weight × (1 + reps / 30), the Epley formula (VERIFY). Example: 60 kg for 8 reps gives 76 kg. It is kept as a record per exercise.
- Stored in `strength_set` and `record`. Step: Do. Flow I21.

### 16.5 Body and life

**F-23 Body log.** Weight, waist and blood pressure, entered by hand or read from Google where it exists.

- Weight shows as a 7-day mean line, because single weigh-ins swing with water and food.
- Waist shows with waist divided by height. Example: 84 cm and 172 cm give 0.49. The Explain sheet quotes the public guidance to keep it under 0.5 (NICE 2022, VERIFY).
- Blood pressure shows as a list with a weekly mean. A reading of 180 or more systolic, or 120 or more diastolic, shows one fixed line: "A reading this high needs medical attention today" (AHA, VERIFY).
- No targets. No labels such as healthy or unhealthy. No weight in Today's one, seals or notifications. One switch hides weight everywhere (R-24).
- Stored in `body_log`. Step: monthly loop. Flow I12.

**F-24 Cycle-aware baselines.** Opt-in, for users who keep the cycle log from matrix row 35.

- Charts for skin temperature, resting heart rate and HRV shade the logged luteal phase, so an expected rise reads as expected. Wrist temperature runs about 0.3 to 0.6 °C higher after ovulation, and resting heart rate and breathing rate rise too (Shilaih 2018, Goodale 2019).
- In that phase the temperature term drops out of Readiness, and a temperature-only vitals notice is suppressed (F-04). DECISION.
- Ojas never predicts ovulation or fertility, and the screen says so. Cycle data leaves the phone in a backup or export only if the user ticks it (R-26).
- Stored in `cycle_log`. Flow I14.

**F-25 Travel mode.** Starts by itself when the phone's time zone is 2 hours or more from home, or by hand.

- Days follow the offset stored on each data point (11.5), so a 26-hour day stays one day.
- Sleep consistency, the regularity index and social jet lag skip travel days. Vitals notices are suppressed for two days (F-04).
- The bedtime plan moves towards local time by up to 60 minutes a day going east and 90 going west (Eastman and Burgess 2009, VERIFY).
- It ends after one day per hour of shift, or on the return home. Stored in `tz_segment`. Flow I15.

**F-26 Air and heat.** Opt-in, for people who train outdoors in polluted or hot cities.

- Needs approximate location and one weather source, chosen in Phase 0. VERIFY its terms and its coverage of India. Ojas sends coordinates rounded to one decimal place, at most four times a day, and nothing else (R-29).
- A small card shows the air quality index in the Indian categories: good to 50, satisfactory to 100, moderate to 200, poor to 300, very poor to 400, severe above that (CPCB).
- At poor or worse, Today's one swaps an outdoor action for an indoor one, and Start workout shows one line on outdoor types. At very poor or worse the line suggests moving hard efforts indoors. Above a feels-like temperature of 38 °C the same line appears with a reminder to drink water. The 38 °C mark is a DECISION. VERIFY it against Indian heat guidance.
- Stored in `env_reading`. Step: Choose. Flow I16.

### 16.6 Keep and share

**F-27 Doctor report.** A PDF built on the phone for a 30 or 90-day period.

- Page one: wear coverage, then resting heart rate, HRV, breathing rate, blood oxygen and skin temperature as median, range and direction. Then sleep duration and regularity, week minutes against the WHO range, the body log, vitals notices with dates, and symptoms.
- Every figure carries its unit and dates. The footer says the data comes from a consumer wristband and is not a medical record, and gives each metric's accuracy grade from the annex (R-28).
- Shared through the system share sheet. Ojas keeps no copy. Flow I17.

**F-28 Drive backup.** Off by default. Each week the database is encrypted on the phone with a passphrase the user sets, then saved to the app's own hidden folder in the user's Google Drive.

- Only Google endpoints are involved, so R-14 holds. It needs one more permission, the Drive app-data scope. VERIFY how that scope affects app verification.
- Restore is offered during onboarding and in Settings. A lost passphrase cannot be recovered, and the setup screen says so.
- The body log and the cycle log go into the backup only if ticked. Stored in `backup_log`. Flow I18.

**F-29 Month recap and Year ribbon.**

- On the first of each month a card recaps the month: consistent weeks, best day, sleep average and regularity, Load days, records, seals and the focus result. It proposes the monthly challenge from 8.4. A new month is a natural restart point (Dai 2014).
- Year ribbon: every day of the year as a thin column on one horizon line. Load rises above it, sleep hangs below it, and a hairline in the Readiness band colour runs along it. Pinch to move between year, month and week.
- Stored in `month_recap`, a cache that can be rebuilt. Step: monthly loop. Flows I19 and J7.

**F-30 Read aloud and shortcuts.**

- A speaker button on Today reads the day's guidance line and Today's one in the phone's own speech voice. It never plays by itself.
- Long-pressing the app icon offers Start workout, Journal, Breathe and Add note. Android also gets a quick-settings tile for Start workout.
- The spoken text is the same rule-written string that is on screen. Flow I20.

**F-31 Your reason.** Onboarding asks what the user wants from Ojas: more energy, better sleep, getting fitter, getting stronger, less stress, staying healthy with age, doing better at work or study, or an event. They may add up to 100 characters of their own. The line appears at the head of the week recap, on the Comeback card and in the focus review. People keep doing what they find meaning in (Ryan and Deci 2000). Stored in `profile`. Flows A1 and J5.

### 16.7 What version 3 adds to the store and to Today

**Tables**

| Table | Holds | Feature |
| --- | --- | --- |
| `morning_feel` | Per date: the answer, 1 to 5, and when it was given | F-03 |
| `symptom_entry` | Per date: the symptom switches set, and whether the urgent line was shown | F-04 |
| `day_note` | Per date: text of up to 80 characters and an optional tag | F-06 |
| `focus_period` | Kind, start and end dates, state, and the review result | F-11 |
| `experiment`, `experiment_day` | The change, the outcome, dates, state and result. Per day: kept or not | F-13 |
| `comeback_plan` | Start date, the three stages, state | F-16 |
| `event_plan` | Event name, date, start value, and the target for each week | F-17 |
| `fitness_check` | Kind, date, value, and detail as JSON | F-19 |
| `body_log` | Kind (weight, waist or blood pressure), time, values, source | F-23 |
| `cycle_log` | Period start and end dates entered by the user | F-24 |
| `tz_segment` | Start, end, offset and home offset for each stretch away | F-25 |
| `env_reading` | Time, rounded place, air quality index, feels-like temperature, source | F-26 |
| `backup_log` | Each backup: time, size, result | F-28 |
| `month_recap` | Per month: the recap as JSON. A cache that can be rebuilt | F-29 |
| `challenge` | Per month: the metric, the target, the user's answer and the result | 8.4, Flow J7 |

**Columns.** `daily_focus.backup_anchor` (F-12). `breathe_session.hr_before` and `hr_end` (F-18). `profile.reason` and `profile.work_days` (F-31, F-08). `strength_set.rep_low` and `rep_high` (F-22). `sleep_session.is_nap` (F-15). `settings.quiet_until` (Flow J3).

**Keys in `day_score`.** Sleeping heart rate, lowest point and its time, day-night dip, pre-bed heart rate, social jet lag, longest sit, coverage, brisk minutes, week minutes and intensity mix. Each carries the engine version like every other score.

**Tiles.** Ten join the 27 in Section 8.6: sleeping heart rate, day-night dip, pre-bed heart rate, social jet lag, longest sit, brisk minutes, week minutes, wear coverage, weight as a 7-day mean, and latest blood pressure.

**Cards.** Eight join the 15: Focus, What was different, Experiment, Event plan, Air and heat, Fitness checks, Month recap and Year ribbon.

The four presets stay as they are. Under rule 6 of Section 8.6 a new block never appears by itself: each shows as New in the Add list. The one exception is What was different, which lives inside Readiness detail whatever the layout.

**Screens.** Body gains Fitness checks and Body log. Move gains Event plan. You gains Experiments, Compare, Month recap and Year ribbon. Settings gains Data health, work days, nap suggestions, Tonight lines, Air and heat, Drive backup, cycle-aware baselines, hide weight, Travel mode and read aloud.

**Notifications.** Three kinds are added, each off until its feature is used: the backup-time reminder, an experiment result and the month recap. The limit of three a day stands (Flows H2).

### 16.8 Phases and acceptance tests

| Phase | Features | Gate |
| --- | --- | --- |
| 1, engine | The arithmetic for F-01, F-02, F-08, F-09, F-10, F-13, F-16, F-17, F-19, F-20, F-21 and F-22 | Every worked example in Section 16 passes as a unit test: dip 23.6%, walk test 51.3 and 36.7, week minutes 164, the eight-week plan 432 to 294, the experiment verdict, comeback 320 and 380, one-rep estimate 76, social jet lag 1.5 |
| 2 | F-05 on Readiness detail | It never shows more than three lines and never the word "because" |
| 3 | F-01, F-02, F-10, F-15, F-21, F-25, F-31 | A simulated day at 40% coverage reads partial and misses no goal. A simulated 5.5-hour time shift keeps one row per day and holds vitals notices for two days. With the heart switch on, a 30-minute brisk walk fills Zone "by pace" |
| 4 | F-03, F-04, F-06, F-07, F-08, F-09, F-11, F-12, F-13, F-14, F-16, F-18, F-20, F-22, F-23 | An experiment with 9 valid days reports "Not enough days". Hold lowers targets and leaves seals alone. The chest pain switch shows the urgent line at once with the network off. Weight appears nowhere outside the Body log and its own tile |
| 5 | F-17, F-19, F-27, F-29, F-30 | A 90-day report fits two pages and opens in a standard PDF reader. The Year ribbon holds 60 frames a second while pinching on the test phone. Read aloud speaks exactly the string on screen |
| 6, optional | F-24, F-26, F-28, and personal weights in F-03 | With Air and heat off, a proxy shows Google hosts only. With it on, one more host appears and the request carries rounded coordinates and nothing else. A backup restores on a second phone with the passphrase and fails cleanly without it. Cycle data is absent from an export unless ticked |

### 16.9 Considered and left out

| Idea | Why it is out |
| --- | --- |
| Food and calorie logging | Reversed in version 5: see 17.0 and F-34, F-35. The annex's calorie calibration from food logs stays out |
| A weight goal | The same guardrail |
| Live heart rate and live zones during a workout | Other apps get no live reading from the Air (Section 1.4) |
| An energy number through the day | Reversed in version 5: see 17.0 and F-33. It is labelled an estimate and forecasts nothing |
| An AI coach, chat or generated summaries | Your rule. Notes from a model the user downloads stay the one exception (Flows H8) |
| A friends feed or leaderboard by default | Rule 1: compare me with me. It stays optional in Phase 6 |
| Hydration tracking | A journal behaviour with a glass count: F-49 |
| Blood glucose and lab values | Reversed in version 5 as plain logs with no reading-in: F-44, F-45 |
| Naming an illness | Section 14.2 |

### 16.10 Who Ojas is for, and the Big day feature

**Who it is for.** Ojas is for people working to become very good at something: a student before an exam, a founder, a doctor in training, an athlete, a musician. They do not want a health hobby. They want a body that keeps up with the work: steady energy, sound sleep and fitness that lasts. So Ojas asks for about a minute a day, gives one action, and stays out of the way of the real work. Every screen is judged by one question: does this help the user do their main thing better tomorrow?

**F-32 Big day.** The user marks a day that matters: an exam, an interview, a pitch, a performance, a match. Ojas shapes the three days before it and stays quiet on the day itself.

- Add it from the add button or the calendar: a date up to 60 days ahead, a label, and an optional start time. At most four can be planned at once.
- For the three nights before: Today's one is a sleep action, the Tonight lines are switched on, and no experiment can start. On the day before, the top of the Load target is held under 14.
- On the day, the morning shows one guidance line and no score: "Big day. You have done the work. Eat, move a little, and go." The numbers stay hidden until the user taps Show my numbers. People given false feedback that they had slept badly felt less alert and more tired that day (Gavriloff 2018), so a low score on the morning of an exam helps no one.
- No goal prompts are sent until the start time has passed, or until 6 pm if none was given.
- Afterwards the day carries a day note with its label, and the week recap names it.
- The three-day lead-in, the Load cap and the limit of four are DECISIONS. Stored in `big_day`: date, label, start time, show-numbers flag and state. Step: Choose and Close. Flow I23. Phase 4, with this gate: on a Big day the morning shows no score until Show my numbers is tapped.

## 17. Version 5: Bevel's features and a full parity check

Read on 29 November 2026: Bevel's App Store page and release notes (versions 3.1 to 3.3), Whoop's own "what's new" pages for 2025 and 2026, and Apple's Fitness app page and watchOS 26 notes. Every feature found there was checked against this spec. Seventeen were missing and are added here as F-33 to F-49. The total is now 49 added features and 94 flows.

### 17.0 What this version reverses, and what it keeps

Section 16.9 left out food logging, an energy number, lab values and glucose. You asked for everything Bevel has, so they are in. Each comes with a guardrail in place of the old exclusion.

| Was left out | Now | Guardrail that replaces the exclusion |
| --- | --- | --- |
| Food and calorie logging | F-34, F-35 | Off until switched on. The energy goal cannot go below resting need. No weight goal, no "remaining" countdown, no seal for eating. Under 18 sees no energy numbers. Panel R-32 |
| An energy number through the day | F-33 | Always labelled "estimate". Its Explain sheet says it is bookkeeping, with no study behind the constants. It enters no other score. Panel R-33 |
| Lab values | F-44 | The user types the value and the range printed on their own report. Ojas says inside or outside that range and nothing more. Panel R-34 |
| Blood glucose | F-45 | Readings and meal marks only. No target range, no score. Panel R-34 |
| Hydration | F-49 | A journal behaviour with a glass count. No target |

Still out, with the reason:

| Idea | Why it stays out |
| --- | --- |
| Bevel Intelligence, Whoop Coach and Daily Outlook, Apple's Workout Buddy | Your rule: no AI. F-40 builds a plan by fixed rules, F-41 speaks splits from fixed templates, and F-48 writes the evening review from fixed templates. A model the user downloads can still add a note (Flows H8) |
| Food logging from a photo or a typed description | It needs a model. A photo can be attached to an entry as a picture |
| Smart alarm timed to a sleep stage | The Air gives no live sleep stage to other apps. F-47 hands the planned wake time to the phone's clock |
| ECG, irregular rhythm alerts, blood pressure estimates, hypertension and sleep apnea notifications | They need sensors or regulatory clearance the Air and Ojas do not have. Blood pressure stays a typed log (F-23) |
| Biological age from blood markers | The published formula has coefficients that must be read from the paper, and it needs nine lab values. Vitality Age (7.11) stays wearable-based |
| Teams, friends, competitions, chat, clinician access | They need a server and accounts. Share cards (Flows D5) are the way out of the phone |
| Garmin, Oura, Strava and Apple Health links | Ojas is built for the Air. Other bands arrive through Health Connect in Phase 6. A workout can be shared as a file |
| Fitness+ classes, guided meditations, workout music | Content libraries, not tracking |
| Hourly stand reminders | Steps reach the phone only at a sync, so a reminder could not know whether you had moved. Today's one covers it |
| Running power, ground contact, stride length, walking steadiness, daylight time, flights climbed | The Air does not report them. If the probe finds any, the workout charts in F-49 draw them |
| Weather-driven home backgrounds | Section 9.9: one gradient, and no decoration that carries no measurement |

### 17.1 Parity check

"Has" names where the feature lives. "Added" points at this section.

**Bevel**

| Bevel feature | Ojas |
| --- | --- |
| Recovery score | Has: Readiness, 7.2 |
| Sleep score, stages, interruptions | Has: 7.6, F-01, F-02 |
| Strain score with a personal target | Has: Load and Load target, 7.3, 7.4 |
| Stress score in real time, 0 to 100 | Has in part: 0 to 3, computed at each sync (7.8). The Air gives no live reading |
| Energy Bank | Added: F-33 |
| Nutrition: search, barcode, recipes, favourites, copy a day | Added: F-34 |
| Nutrition score, calorie, macro and nutrient goals, Net Energy | Added: F-35 |
| Glucose tracking | Added: F-45, Phase 6 |
| Strength Builder: exercise library, routines, live logging, autofill, plate calculator, notes, exercise details | Added: F-37. Rest timer, one-rep estimate and records were already F-22 |
| Muscular load and muscle freshness | Added: F-38 |
| Strength progression charts and personal records | Added: F-37. Cardio records: F-49 |
| Training calendar, planned sessions, link plan to result, phone calendar | Added: F-39 |
| Plans generated for you | Added by fixed rules, with no model: F-40 |
| Cardio load and training status | Has: Training balance 7.5, intensity mix F-20 |
| Activity charts: pace, speed, elevation, cadence, heart rate, splits, intervals | Has heart rate, zones, splits, route. Added: the rest, where the data exists, F-49 |
| Heart rate zone settings, lower maximum, lactate threshold | Added: F-43 |
| Bluetooth heart rate sensor | Added: F-42, Phase 6 |
| Biology: resting heart rate, HRV, breathing, oxygen, temperature, VO2 max, blood pressure | Has: 7.9, 7.10, F-23 |
| Biological age | Has in part: Vitality Age, 7.11 |
| Health records: lab results | Added as a typed log: F-44 |
| Journal with effects on sleep and recovery, hydration, sunlight, screen time | Has: 7.12. Added behaviours: F-49 |
| Cycle tracking, contraception | Has: F-24. Added: contraception field, F-49 |
| Timeline of the day | Added: F-36 |
| Customisable home and fitness pages, pinned charts | Has: Edit Today and 44 tiles (8.6) |
| Widgets | Has: Flows H9. Added: Energy and Nutrition widgets |
| Share graphics | Has: Flows D5 |
| Cloud sync, diagnostics, send logs | Has: Drive backup F-28, Data health F-10. Added: a technical report file, F-49 |
| Bevel Intelligence, photo and described-meal logging, smart alarm, other device links, weather backgrounds | Out. See 17.0 |

**Whoop**

| Whoop feature | Ojas |
| --- | --- |
| Recovery, Strain, Sleep, sleep need and sleep planner | Has: 7.2 to 7.6, 7.14 |
| Strain target for the day | Has: 7.4 |
| Stress Monitor with breathwork | Has: 7.8, Flows E3, F-18 |
| Health Monitor with alerts | Has: 7.9, F-04 |
| Journal and habit insights | Has: 7.12 |
| Weekly Plan with Strain, Sleep and strength-time goals | Has: week plan, Focus F-11. Added: strength-time goal, F-49 |
| Weekly and monthly performance reviews | Has: Flows G2, F-29 |
| Strength Trainer, muscular load, exercise history and records, exercise details | Has and added: F-22, F-37, F-38 |
| Workout generation | Added by rules: F-40 |
| Healthspan, Whoop Age, Pace of Aging | Has: Vitality Age and pace, 7.11 |
| VO2 max, heart rate zones, steps | Has: 7.10, 7.1, 7.7. Added: zone settings, F-43 |
| Activity auto-detection and manual logging | Has: Flows D1, D3 |
| Menstrual cycle insights | Has: F-24 |
| Pregnancy insights | Added as a quiet mode with no advice: F-46 |
| Advanced Labs: upload results | Added as a typed log: F-44 |
| Day in review | Added: F-48 |
| Widgets, share, Apple Health or Strava sync | Has widgets and share. Other links are out |
| Whoop Coach and AI, ECG and Heart Screener, Blood Pressure Insights, teams and chat, clinician access, haptic alarm | Out. See 17.0 |

**Apple Fitness and the Workout app**

| Apple feature | Ojas |
| --- | --- |
| Activity rings: Move, Exercise, Stand | Has: Burn, Zone, Hours, 7.7 |
| Ring goals by weekday, pause rings | Has: Flows C2, C3 |
| Steps, distance | Has: 7.7 |
| Summary tab you can arrange | Has: Edit Today, 8.6 |
| Trends | Has: 7.13 |
| Awards and monthly challenges | Has: seals 8.4, F-29 |
| Training load with an effort rating | Has: 7.3, 7.5, effort on every workout |
| Vitals, sleep score, cardio fitness, cardio recovery | Has: 7.9, 7.6, 7.10 |
| Manual workout logging | Has: Flows D3 |
| Workout tracking with live metrics on the phone | Has: Flows D2. Added: live heart rate with a strap, F-42 |
| Goal-based workouts, custom interval workouts, alerts | Added: F-41 |
| Pacer and Race Route | Added: F-41 |
| Splits, segments, auto-pause, route map | Has splits and route. Added: auto-pause, F-41 |
| Live Activity during a workout | Added: an ongoing notification, F-41 |
| Heart rate zones you can edit | Added: F-43 |
| Mindfulness and state of mind | Has: Breathe (Flows E3), morning feel F-03 |
| Cycle tracking | Has: F-24 |
| Sharing, competitions, Fitness+, Workout Buddy, hypertension and sleep apnea notifications, stand reminders | Out. See 17.0 |

### 17.2 Energy and food

**F-33 Energy.** A 0 to 100 estimate of how much is left in the day. It starts when the main sleep ends and is recomputed at every sync.

- Start value: clamp(round(0.6 × Readiness + 40 × min(1, sleep performance)), 5, 100). With no Readiness: round(85 × min(1, sleep performance)). With no main sleep: no value, reason `no_sleep`. Readiness 76 and performance 0.875 start at 81.
- Drain: 0.035 for every awake minute, 0.25 for every unit of TRIMP, and 0.015 × the stress score (0 to 3) for every minute of a scored still window.
- Gain: 0.12 for every nap minute, counting at most 90 nap minutes a day, and 0.10 for every Breathe minute.
- Value = clamp(start − drain + gain, 5, 100), stored for each 15-minute slot up to the newest data, in `energy_point`. The screen shows the last stored point with its time. Nothing is projected forward.
- Example: start 81, 395 awake minutes, TRIMP 54.4, 40 still minutes at stress 2: 81 − 13.8 − 13.6 − 1.2 = 52.
- Every constant here is a DECISION. No study validates this number. It never feeds Readiness, targets, seals or notifications.
- Shows as a tile, a card and the Energy screen: the day's line, with workouts, naps and high-stress stretches marked under it. Step: Check. Flow K5.

**F-34 Food log.** Off until the user turns it on (Flow K4).

- An entry is a food, an amount in grams or servings, a meal (breakfast, lunch, dinner, snack) and a time. Entries can be made for past and future dates, edited, moved to another date, copied (one entry, a meal or a whole day), multi-selected and deleted with undo.
- Four ways to add: search, barcode scan, My foods (typed once, kept), and quick add (energy and macros with no food). A recipe is a named list of foods and grams that logs as one entry. Favourites and recent foods come first in search.
- Packaged foods come from Open Food Facts, an open database. Only the barcode or the search words leave the phone (Panel R-31). VERIFY at build: the product address `https://world.openfoodfacts.org/api/v2/product/{barcode}.json`, the search address, the field names under `nutriments` (per 100 g: `energy-kcal_100g`, `proteins_100g`, `carbohydrates_100g`, `fat_100g`, `saturated-fat_100g`, `fiber_100g`, `sugars_100g`, `sodium_100g`), the request limits, the required User-Agent, and the attribution its licence asks for. Every food fetched is cached in `food_item`, so it works offline afterwards.
- A country setting (default India) is sent with a search so local products rank first. VERIFY how the service takes it.
- A CSV file of foods (name and per-100 g values) can be imported into My foods, so a published table such as the Indian Food Composition Tables can be loaded by the user. Ojas ships no nutrient values of its own. Do not type any from memory.
- Nutrients kept per entry: energy, protein, carbohydrate, fat, saturated fat, fibre, sugars, sodium, and a tick for "vegetable or fruit" (set from the food's category where known, editable).
- A photo can be attached to an entry. It is a picture only.
- Offline, with no cached match: My foods, recipes and quick add still work, and the search says so.
- Stored in `food_item`, `recipe_part`, `food_log`. Step: Close. Flows K1, K2, K4.

**F-35 Nutrition goals, score and net energy.**

- Resting need (the floor): Mifflin-St Jeor, 10 × kg + 6.25 × cm − 5 × age + 5 for men, − 161 for women, − 78 when sex is not given, to the nearest 10 (VERIFY against Mifflin 1990). A 31-year-old woman of 62 kg and 166 cm: 1,340 kcal.
- Energy goal: the median of Google's total energy for the last 14 valid days, to the nearest 50, and never under the floor. With under 7 days: 1.4 × resting need, to the nearest 50. The user can change it, down to the floor and no lower. Example: 2,100.
- Other goals, all editable: protein 0.8 g per kg of body weight (1.6 when a Focus on strength is running), fibre 25 g, vegetables and fruit 400 g, saturated fat at most 10% of the energy goal (goal × 0.10 / 9 grams), sodium at most 2,000 mg. VERIFY each against its source in the Research tab, Section 6. Carbohydrate and fat goals are shown as what is left of the energy goal after protein, split 60 to 40, and are editable.
- Nutrition score, 0 to 100, for a day with at least 2 entries and logged energy of at least half the floor. Otherwise there is no score and the card says "Not enough logged".

| Part | Points | Full marks | Zero |
| --- | --- | --- | --- |
| Energy | 25 | Within 10% of the goal, either side | 40% away or more |
| Protein | 20 | At the goal | Linear from 0 |
| Fibre | 15 | At the goal | Linear from 0 |
| Vegetables and fruit | 15 | At the goal | Linear from 0 |
| Saturated fat | 12.5 | At or under the limit | 150% of the limit |
| Sodium | 12.5 | At or under the limit | 150% of the limit |

- A day that is still running is not marked down for food not yet eaten: until the Day review time (8 pm, or 2 hours before bedtime), the energy part counts in full unless intake has already passed 110% of the goal. At 1:15 pm with 1,185 kcal, 68 g of protein, 15 g of fibre and 220 g of plants logged, the score is 82.
- Examples from the test vectors: on goal gives 100. Half the protein, 10 g of fibre and 100 g of plants gives 70. Energy 38% over with both limits passed by half gives 52.
- The score has no band word. It never feeds Readiness, Load, seals, Momentum or a notification.
- Net energy = energy eaten − Google's total energy used for the day. Shown as a signed number with the word "estimate". Example: 2,080 − 2,240 = −160.
- Guardrails, all tested: no weight goal anywhere. No countdown of energy "left". Going over a goal changes no colour. Under 18 and in Pregnancy mode the energy goal and net energy are hidden, the energy part is dropped, and the other parts are scaled to 100 (their sum × 100 ÷ 75). A "log without numbers" switch shows foods, plants and protein only. If logged energy is under the floor on 3 of the last 7 logged days, the line `safety.foodlow` shows once that week and nothing praises the low days.
- Stored in `nutrition_goal`, `day_score` keys `nutrition`, `net_energy`. Step: Check. Flow K3.

### 17.3 The day and strength

**F-36 Timeline.** One list for the day, oldest first, built from the store: the main sleep, naps, workouts, strength sessions, Breathe sessions, food entries when the food log is on, the journal entry, day notes, each goal reached, a Vitals notice, a Big day, stretches of stress score 2 or more that last 20 minutes, and the longest sit. Each row has a time, a glyph, one line and one number, and opens its own detail. It adds no new data and no new score. Step: Check. Flow K6.

**F-37 Strength builder.** Extends F-22 and Flows D4.

- Exercise library in `exercise_def`: name, equipment, movement pattern, primary and secondary muscle groups, instructions, and a body-weight share for exercises without external load (default 0.6, DECISION). Source: the public-domain set `yuhonas/free-exercise-db` on GitHub. VERIFY its licence and field names before bundling, and bundle text only, no images. If it cannot be used, ship the 48 core exercises in 17.6, which the plan builder needs in any case. The user can add custom exercises.
- Muscle groups, 14: chest, shoulders, biceps, triceps, forearms, lats, upper back, lower back, abs, glutes, quads, hamstrings, adductors, calves. Map the source's names onto these: abdominals to abs, quadriceps to quads, middle back, traps and neck to upper back, abductors to glutes.
- Routine: a named, ordered list of exercises, each with sets, a rep range, a rest time and a note. Routines can be created, copied, reordered, scheduled (F-39) and started. With "Update routine after each session" on, the weights and reps just done become the routine's defaults.
- Live session: the current exercise with a row per set. Each row shows last time's weight and reps as grey values. Tapping the tick logs them as done, or the user types new ones. The draft saves after every set (already in D4). Exercises can be added, replaced or reordered during the session. Quick start opens an empty session. The screen stays awake while a session is open.
- Plate calculator: for a target weight and a bar weight, the plates for each side, largest first, from the plates the user owns. Defaults: bar 20 kg, plates 25, 20, 15, 10, 5, 2.5, 1.25 kg, two sides. It remembers the bar and the plate set per exercise and offers one-sided loading for machines. If the target cannot be made, it shows the nearest lower weight. Examples: 100 kg is 25 + 15 a side. 82.5 kg is 25 + 5 + 1.25. 61 kg cannot be made, so it shows 60.
- Exercise details sheet: instructions, the note, every past session of that exercise, its records, and "Watch how", which opens a video search in the browser. Ojas makes no request itself.
- Notes: a routine note, an exercise note that stays with the exercise, a session note, and a reflection after finishing (1 to 5, with optional words).
- Progress per exercise, as baseline charts: estimated one-rep maximum, heaviest weight, session volume (weight × reps), sets and reps.
- Records per exercise: best estimated one-rep maximum, heaviest weight, most volume in a session.
- Stored in `exercise_def`, `routine`, `routine_item`, `strength_set` (new columns), `workout` (new columns), `record`. Step: Do. Flows K7, K8.

**F-38 Muscle load and freshness.**

- Effective sets for a muscle group in a session: sets where it is primary, plus half the sets where it is secondary. Six sets as primary and four as secondary give 8.
- Fatigue per group: after a session, fatigue = min(2, old fatigue × 0.5^(hours since ÷ 24) + min(1, effective sets ÷ 10)). Between sessions it halves every 24 hours.
- Freshness = round(100 × (1 − min(1, fatigue))). Words: fresh at 80 or more, recovering from 40 to 79, worked under 40. Six sets for chest give 40 at once, 70 a day later and 85 after two days.
- Weekly load per group: effective sets this week beside the user's own 4-week mean.
- The half-life and the 10-set scale are DECISIONS. The screen calls freshness an estimate. It is a guide to what to train, with no injury claim.
- Shows as the Muscle board: 14 rows, each a name, a freshness bar and this week's sets. No body drawing (00_START D-39). Stored in `muscle_state`. Step: Choose. Flow K8 writes it.

**F-39 Training calendar and planned sessions.**

- The Move calendar shows past workouts and planned sessions together. A planned session is a routine or a structured workout (F-41) on a date, with an optional time. Filters: all, strength, cardio, planned.
- Linking: when a workout of the same kind lands on that date, it links to the earliest unlinked plan of that kind for the date. The user can unlink or link by hand.
- A plan whose day has passed stays on the calendar as "planned", with no other word. The week recap gives the count: "3 of 4 planned sessions done".
- "Add to phone calendar" writes an event named "Ojas: " plus the routine's name to the phone's own calendar through the system calendar API. It carries no health data. Removing the plan removes the event.
- A reminder 30 minutes before a timed plan is a notification kind, off by default.
- Stored in `planned_session`. Step: Choose. Flow K9.

**F-40 Plan built by rules.** No model is involved. The user answers three things: days a week (2 to 6), equipment (body weight, dumbbells, full gym) and session length (30, 45 or 60 minutes).

- Split: 2 or 3 days, full body A, B (and A again). 4 days, upper, lower, upper, lower. 5 or 6 days, push, pull, legs, repeated.
- Each session type is a fixed list of slots (17.6). For each slot the builder takes the first exercise in that slot's order that the equipment allows. 30 minutes uses the first 4 slots, 45 uses 6, 60 uses all.
- Every exercise starts at 3 sets of 8 to 12 with 90 seconds of rest. The progression hint in F-22 does the rest.
- The result is shown as routines to accept, edit or discard. Accepting saves them and offers to place them on the calendar from next Monday. Nothing is saved before Accept.
- The same answers always give the same plan. Stored as `routine` rows with `origin` = `rules`. Step: Choose. Flow K10.

### 17.4 Workouts, heart and health

**F-41 Structured workouts.** Extends Flows D2. Everything here runs on the phone's timer and GPS, because the Air sends nothing live.

- Goal: open, a time, or a distance. Progress shows as a bar, and the workout offers to finish when the goal is met. No energy goal, because active energy is not live.
- Intervals: an optional warm-up, a number of repeats of work and recover, and an optional cool-down. Each step is set by time or by distance. Total time by the rule in the vectors: warm-up + repeats × work + (repeats − 1) × recover + cool-down. Six repeats of 3 minutes with 90-second recoveries, a 10-minute warm-up and a 5-minute cool-down: 40 min 30 s. Each change of step gives the haptic H-11 and, when voice is on, the step's name and length.
- Pacer: a distance and a time give a target pace. The screen shows seconds ahead or behind and a projected finish. 5 km in 30 minutes is 6:00 per km. 2 km done in 11:40 is 20 seconds ahead, finishing in 29:10.
- Race a past route: pick an earlier outdoor workout of the same type that Ojas recorded with GPS. The screen shows metres ahead of or behind where that run was at the same elapsed time, by straight-line interpolation between its stored points.
- Alerts, each optional: every kilometre or mile split, a time interval, pace outside a range, and heart rate outside a range (strap only, F-42). An alert is one haptic and, with voice on, one spoken line from a fixed template: "Kilometre 3. 6 minutes 12."
- Auto-pause for outdoor types: pause when GPS speed stays under 0.5 m/s for 5 seconds, resume when it stays over 1.0 m/s for 3 seconds (DECISION). Off by default for walks.
- While a workout runs, an ongoing notification shows the timer and distance and returns to the workout screen. On Android this is the foreground service that keeps GPS alive.
- GPS points are kept in `workout_track` at one point every 5 seconds. They stay on the phone and leave only in a share the user ticks (11.6).
- A structured workout can be saved as a cardio routine and planned on the calendar (F-39).
- Stored in `workout_plan`, `workout_track`, `workout`. Step: Do. Flows K11, K12.

**F-42 Live heart rate from a chest strap.** Optional, Phase 6. For people who want live numbers the Air cannot give.

- Any strap or armband that speaks the standard Bluetooth Heart Rate Service (service 0x180D, measurement characteristic 0x2A37) can be paired in Settings.
- During a workout or a strength session it shows live heart rate and the current zone, and feeds the heart rate alerts in F-41.
- Samples are stored per workout in `hr_strap`. The Air stays the source for every daily score. For a minute inside the workout that the Air has no data for 24 hours later, the strap's minute mean is used for TRIMP and marked `strap`. A minute never counts twice (Panel R-35).
- Losing the connection never stops the workout. The reading shows a dash until it returns.
- Step: Do. Flow K13.

**F-43 Zone settings.** How the five chart zones are drawn. Four methods:

| Method | Zones |
| --- | --- |
| Reserve (default) | 7.1: 50, 60, 70, 80, 90% of heart rate reserve |
| Maximum | 50, 60, 70, 80, 90% of maximum heart rate |
| Threshold | The user enters a lactate threshold heart rate. Zone 1 from 70% of it, zone 2 from 85%, zone 3 from 90%, zone 4 from 95%, zone 5 from 100% (DECISION, a five-zone simplification. VERIFY against the Research tab before changing) |
| Custom | The user enters five rising lower limits in bpm |

- The user can also set a lower maximum heart rate, which was already allowed in 7.1 and is what someone on a rate-lowering medicine needs.
- This changes zone charts and time in zone only. Load, TRIMP, the Zone goal and intensity classes always use reserve, so no score moves when the method changes.
- 150 bpm with rest 56, maximum 186, threshold 168 and custom limits 112, 130, 146, 160, 172: zone 3 by reserve, 4 by maximum, 2 by threshold, 3 by custom.
- Stored in `profile.zone_method`, `profile.lthr`, `profile.zone_edges`. Step: Choose. Flow K14.

**F-44 Lab values.** A typed log inside the Body log, with the same privacy rule as weight (Panel R-24).

- An entry: marker name, value, unit, the low and high ends of the range printed on the user's own report, the date, the lab's name, and an optional photo or PDF of the report kept on the phone.
- The marker field suggests names only: HbA1c, fasting glucose, total cholesterol, LDL, HDL, triglycerides, haemoglobin, ferritin, vitamin D, vitamin B12, TSH, creatinine, ALT, AST, hs-CRP. Ojas holds no ranges of its own.
- Each marker gets a baseline chart with the report's range as the band. The only words are "inside your report's range" and "outside your report's range".
- Values can go into the doctor report (F-27) when the user ticks them.
- Stored in `lab_value`. Step: Check. Flow K15.

**F-45 Glucose.** Optional, Phase 6. Readings come from Health Connect, where a sensor's own app writes them, or are typed in.

- The screen draws the day's readings as a line with food entries marked on it, and gives the day's lowest, highest and mean. Units are mg/dL or mmol/L, where mmol/L = mg/dL ÷ 18.016. 99 mg/dL is 5.5 mmol/L.
- No target range, no score, no alert, and no claim about what a food did. One fixed line: "Your doctor can tell you what these readings mean for you."
- Stored in `glucose_reading`. Step: Check. Flow K16.

**F-46 Pregnancy mode.** A switch in Profile. Ojas gives no pregnancy advice.

- While on: the Load target, Vitality Age, fitness checks, experiments, the event plan, the comeback plan and target proposals are hidden. Vitals notices are held and listed. Cycle features pause. The energy goal and net energy are hidden.
- Readiness, sleep, the daily three and the journal stay. Every Body screen carries one line: "Baselines shift during pregnancy. Read these as a diary. Your doctor's advice comes first."
- Turning it off restores everything. Baselines keep rolling throughout, so nothing needs resetting.
- Stored in `profile.pregnancy_mode`. Step: Choose. Flow K17.

**F-47 Wake alarm hand-off.** The Tonight card gains "Set alarm". It opens the phone's clock app with the wake time the sleep plan used, already filled in, and the user confirms there. Ojas rings nothing itself and knows nothing about sleep stage at that moment. Android only. Hidden on iPhone. Step: Close. Flow K18.

**F-48 Day review.** A card that can be added to Today. It appears from 8 pm, or from 2 hours before the planned bedtime if that is earlier.

- Three lines, each chosen by fixed rules from fixed templates: goals met ("2 of 3 done. Hours reached 9 of 12."), Load against the target, and tonight's bedtime with the sleep need.
- One button: the journal check-in, if it is still open. After the check-in the card shows a tick and nothing else.
- It never appears on a paused day or in quiet mode, and it sends no notification. Step: Close. Flow K19.

**F-49 Smaller additions.**

- Weekly strength-time goal: a line in the week plan, in minutes. Default: the user's 4-week mean of strength minutes, to the nearest 10. The recap shows minutes done against it. Flow G2 already carries the plan.
- Workout charts: besides heart rate, a workout draws pace or speed, elevation and cadence when the session has them. VERIFY in the probe which series Google returns. A missing series is simply absent.
- Cardio records per workout type: longest distance, longest time, and fastest 1 km, 5 km and 10 km, from splits or the GPS track. Kept in `record` and shown with the strength records.
- Journal behaviours added to the list the user can choose from: water (a glass count), time outdoors in daylight, screens in the last hour before bed, a late meal, caffeine after 2 pm. They are off until chosen (Flows J2).
- Cycle log: a contraception field (none, pill, hormonal IUD, copper IUD, implant, injection, other). With a hormonal method the phase estimate is switched off and the chart is labelled with the method (Flows I14).
- Technical report: Data health gains "Share technical report". It writes the sync log, the app and engine versions, table row counts and device model to a file for the user to share. It holds no reading. Flow K20.
- Two more widgets: Energy, and Nutrition (score and protein). Both follow the rules in Flows H9.

### 17.5 What version 5 adds to the store and to the screens

**Tables.**

| Table | Holds | Key |
| --- | --- | --- |
| `energy_point` | Energy value per 15-minute slot | (date, slot) |
| `food_item` | A food and its per-100 g nutrients, source `off`, `user`, `csv` or `recipe`, barcode, serving size, plant tick, time fetched | id. Barcode is unique for source `off` |
| `recipe_part` | A recipe's foods and grams | (recipe_id, food_id) |
| `food_log` | An entry: date, time, meal, food, grams, a copy of the nutrients at logging time, photo path, `deleted_utc` | id |
| `nutrition_goal` | Goals from an effective date | (effective_date) |
| `exercise_def` | The exercise library and custom exercises | id |
| `routine`, `routine_item` | Routines and their ordered exercises | id, (routine_id, position) |
| `planned_session` | A routine or workout plan on a date, its linked workout, its phone calendar event id | id |
| `muscle_state` | Effective sets and fatigue per group per day | (date, muscle) |
| `workout_plan` | A structured workout: type, goal, steps, alerts | id |
| `workout_track` | GPS points of a workout | (workout_id, t_s) |
| `hr_strap` | Strap samples of a workout | (workout_id, t_s) |
| `lab_value` | Lab entries | id |
| `glucose_reading` | Readings, source `hc` or `manual` | (time_utc, source) |

**Columns.** `strength_set.exercise_id`, `strength_set.note`, `workout.note`, `workout.reflection`, `workout.plan_id`, `routine.origin`, `routine.auto_update`, `profile.zone_method`, `profile.lthr`, `profile.zone_edges`, `profile.pregnancy_mode`, `settings.food_on`, `settings.food_lookup_on`, `settings.food_country`, `settings.food_no_numbers`, `week_plan.strength_min_goal`, `cycle_log.contraception`, `hr_minute.source` gains the value `strap`.

**Tiles.** Seven join the 37: Energy, Nutrition score, Net energy, Protein, Muscle freshness (the lowest group), Next planned session, Glucose (latest reading). The food and glucose tiles exist only while their feature is on.

**Today cards.** Energy, Food today, Day review and Timeline can be added in Edit Today. None is in a preset.

**Screens.** Energy, Food day, Food search, Nutrition goals, Timeline, Routines, Routine editor, Live session, Muscle board, Workout builder, Labs, Glucose, Strap, Zone settings. Their layouts are in `PARAMS_DESIGN.md`, SC-31 to SC-44.

**Add sheet.** It grows from 9 to 12 actions: Food, Routine and Measurement (blood pressure, lab value or glucose) join it.

**Notifications.** One new kind, the planned-session reminder, off by default. Nothing is ever sent about food.

**Dependencies.** `expo-camera` for barcodes, `expo-calendar`, `expo-keep-awake`, `expo-intent-launcher`, `expo-task-manager`, and in Phase 6 `react-native-ble-plx`. Fallbacks are in `00_START.md` section 6.

### 17.6 The core exercises and the plan slots

Equipment levels nest: `bw` (body weight, with a bar to hang from) is inside `db` (dumbbells and a bench), which is inside `gym`.

| id | Name | Needs | Pattern | Primary | Secondary |
| --- | --- | --- | --- | --- | --- |
| back-squat | Barbell back squat | gym | squat | quads | glutes, hamstrings, lower back |
| goblet-squat | Goblet squat | db | squat | quads | glutes |
| bodyweight-squat | Body-weight squat | bw | squat | quads | glutes |
| leg-press | Leg press | gym | squat | quads | glutes |
| deadlift | Barbell deadlift | gym | hinge | hamstrings, glutes | lower back, upper back, forearms |
| romanian-deadlift | Romanian deadlift | gym | hinge | hamstrings | glutes, lower back |
| db-romanian-deadlift | Dumbbell Romanian deadlift | db | hinge | hamstrings | glutes, lower back |
| glute-bridge | Glute bridge | bw | hinge | glutes | hamstrings |
| hip-thrust | Barbell hip thrust | gym | hinge | glutes | hamstrings |
| walking-lunge | Walking lunge | bw | lunge | quads | glutes, hamstrings |
| db-lunge | Dumbbell lunge | db | lunge | quads | glutes, hamstrings |
| bulgarian-split-squat | Bulgarian split squat | db | lunge | quads | glutes |
| side-lunge | Side lunge | bw | lunge | adductors | quads, glutes |
| bench-press | Barbell bench press | gym | push_h | chest | triceps, shoulders |
| db-bench-press | Dumbbell bench press | db | push_h | chest | triceps, shoulders |
| push-up | Push-up | bw | push_h | chest | triceps, shoulders |
| incline-db-press | Incline dumbbell press | db | push_h | chest | shoulders, triceps |
| chest-fly-machine | Machine chest fly | gym | push_h | chest | shoulders |
| overhead-press | Barbell overhead press | gym | push_v | shoulders | triceps, upper back |
| db-shoulder-press | Dumbbell shoulder press | db | push_v | shoulders | triceps |
| pike-push-up | Pike push-up | bw | push_v | shoulders | triceps |
| barbell-row | Barbell row | gym | pull_h | upper back, lats | biceps, lower back |
| db-row | One-arm dumbbell row | db | pull_h | lats | upper back, biceps |
| seated-cable-row | Seated cable row | gym | pull_h | upper back | lats, biceps |
| inverted-row | Inverted row | bw | pull_h | upper back | lats, biceps |
| pull-up | Pull-up | bw | pull_v | lats | biceps, upper back |
| lat-pulldown | Lat pulldown | gym | pull_v | lats | biceps |
| db-pullover | Dumbbell pullover | db | pull_v | lats | chest |
| lateral-raise | Dumbbell lateral raise | db | raise | shoulders | |
| face-pull | Cable face pull | gym | raise | upper back | shoulders |
| reverse-fly | Dumbbell reverse fly | db | raise | upper back | shoulders |
| prone-y-raise | Prone Y raise | bw | raise | upper back | shoulders |
| barbell-curl | Barbell curl | gym | curl | biceps | forearms |
| db-curl | Dumbbell curl | db | curl | biceps | forearms |
| hammer-curl | Hammer curl | db | curl | biceps | forearms |
| chin-up | Chin-up | bw | curl | biceps | lats |
| triceps-pushdown | Cable triceps pushdown | gym | extension | triceps | |
| db-overhead-extension | Dumbbell overhead triceps extension | db | extension | triceps | |
| bench-dip | Bench dip | bw | extension | triceps | chest, shoulders |
| leg-curl | Leg curl | gym | knee_flex | hamstrings | |
| leg-extension | Leg extension | gym | knee_ext | quads | |
| standing-calf-raise | Standing calf raise | bw | calf | calves | |
| seated-calf-raise | Seated calf raise | gym | calf | calves | |
| plank | Plank, counted in seconds | bw | core | abs | lower back |
| hanging-knee-raise | Hanging knee raise | bw | core | abs | forearms |
| dead-bug | Dead bug | bw | core | abs | |
| back-extension | Back extension | bw | core | lower back | glutes, hamstrings |
| farmer-carry | Farmer carry, counted in seconds | db | carry | forearms | upper back, abs |

Slots for each session type, in order. Inside a slot the first exercise the equipment allows, and that the session has not used yet, is taken. A slot with no such exercise is skipped and the next slot is tried, until the session has its count or the list ends.

| Session | Slots |
| --- | --- |
| Full body A | back-squat, goblet-squat, bodyweight-squat. bench-press, db-bench-press, push-up. barbell-row, db-row, inverted-row. romanian-deadlift, db-romanian-deadlift, glute-bridge. plank. lateral-raise, prone-y-raise. barbell-curl, db-curl, chin-up |
| Full body B | deadlift, db-romanian-deadlift, glute-bridge. overhead-press, db-shoulder-press, pike-push-up. lat-pulldown, pull-up. bulgarian-split-squat, walking-lunge. dead-bug. triceps-pushdown, db-overhead-extension, bench-dip. seated-calf-raise, standing-calf-raise |
| Upper | bench-press, db-bench-press, push-up. seated-cable-row, db-row, inverted-row. overhead-press, db-shoulder-press, pike-push-up. lat-pulldown, pull-up. face-pull, reverse-fly, prone-y-raise. barbell-curl, db-curl, chin-up. triceps-pushdown, db-overhead-extension, bench-dip |
| Lower | back-squat, goblet-squat, bodyweight-squat. romanian-deadlift, db-romanian-deadlift, glute-bridge. bulgarian-split-squat, walking-lunge. leg-curl. seated-calf-raise, standing-calf-raise. plank. side-lunge |
| Push | bench-press, db-bench-press, push-up. overhead-press, db-shoulder-press, pike-push-up. chest-fly-machine, incline-db-press. lateral-raise. triceps-pushdown, db-overhead-extension, bench-dip. plank |
| Pull | lat-pulldown, pull-up. barbell-row, db-row, inverted-row. face-pull, reverse-fly, prone-y-raise. barbell-curl, db-curl, chin-up. hammer-curl. hanging-knee-raise. back-extension |
| Legs | back-squat, goblet-squat, bodyweight-squat. deadlift, db-romanian-deadlift, glute-bridge. bulgarian-split-squat, walking-lunge. leg-extension. leg-curl. seated-calf-raise, standing-calf-raise. dead-bug |

In the table a full stop ends a slot and commas separate the order inside it. Example: 3 days, dumbbells, 45 minutes gives Full body A, Full body B, Full body A, each with its first 6 available slots. Full body A becomes goblet-squat, db-bench-press, db-row, db-romanian-deadlift, plank, lateral-raise.

### 17.7 Phases and acceptance tests

Version 5 is built as Phase 5B, after Phase 5 and before the optional Phase 6. F-42 and F-45 sit in Phase 6. The task cards are T-091 to T-108 in `TASKS.md`.

| Gate | Test |
| --- | --- |
| Engine | All 56 vector cases marked `5B` pass |
| Food | With lookup off, no request leaves the phone. With it on, the request holds the barcode or search words and nothing else. The energy goal refuses a value under the floor. Under 18 sees no energy number on any food screen |
| Energy | The sample day reads 52 at 1:15 pm, labelled estimate. Changing any Energy input changes no other score |
| Strength | The plan builder returns the example above for the example answers. The plate calculator returns the three examples. A finished session updates the Muscle board and, with the switch on, the routine |
| Workouts | The interval total, pacer and route gap match their vectors. Killing the app during a workout and reopening it resumes the same workout |
| Zones | Changing the zone method leaves `day_score` byte-identical |
| Flows | K1 to K20 each have a `flow.K` test for every end state |
