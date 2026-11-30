# Panel review

## 1. The panel

Twenty-three lenses assess Ojas: sixteen expert roles and seven users. Sections 2 and 3 hold the first sixteen, and Section 5 adds seven for version 3. They are viewpoints I built from the research in this pack. They are not real interviews, and the Spec's research backlog lists the interviews that should replace them. Each lens states what the app must have, what it fears, and one test it would run. Section 4 turns the verdicts into numbered requirements that the Flows and Prompts tabs cite.

## 2. Expert lenses

| Lens | The app must have | What it fears | Its test |
| --- | --- | --- | --- |
| Exercise physiologist | Load on heart rate reserve with a user-entered maximum. Load per workout and per day. A target tied to recovery. Strength counted on its own terms | A formula maximum that is 10 bpm off and missizes every zone. Wrist heart rate trusted during intervals | Enter a known maximum, run a known interval session, check zone minutes against it |
| Sleep physician | Duration and regularity first. Stages played down. A bedtime plan a real person can follow | People lying in bed longer to chase a score | A habitual six-hour sleeper: does the plan move bedtime by 15 minutes a night, or demand nine hours tomorrow? |
| Cardiologist | Vitals as trends against a personal range. A hard line between wellness and diagnosis. A switch for heart medication | False reassurance and false alarm | A user on a beta blocker: are heart rate scores flagged as unreliable? |
| Behavioural scientist | One action a day with a time attached. Targets that adapt. Feedback right after the behaviour. A way to tell whether the nudges work | Too many goals at once. Rewards that crowd out the reason | After eight weeks, is Today's one completed on at least half of days? |
| Clinical psychologist | Neutral language. Quiet mode. Pause days. Rest valued. An easy way to step back | Compulsion, shame, anxiety | Read every string aloud to someone having a bad week. Simulate five bad days in a row and read day five |
| Interaction designer | One primary action per screen. Everything reachable by thumb. A back gesture that always works. State restored on return | Gesture conflicts, stacked modals, dead ends | Use it one-handed while looking elsewhere. Reach every daily action in two taps |
| Motion and 3D designer | Motion with a cause. Springs for anything a finger moves. Shared elements between screens. Real material on the seals | Decoration, jank on mid-range Android, linear easing | Play every animation at 0.1×. Nothing pops, flashes or teleports |
| Data visualisation specialist | Numbers beside every arc. Bars on a common baseline for precise comparison. Direct labels. One scale per metric everywhere | Arcs misread as exact values. Truncated axes | Five-second test: show a screen, hide it, ask for the values |
| Accessibility specialist | Screen reader order that follows meaning. Text to 200%. Contrast. Reduced motion. 48-point targets | Colour as the only signal | Complete Check, Choose, Do, Close with the screen reader alone |
| Mobile engineer | Offline first. Sync that can be killed at any moment. Migrations. Survival under aggressive battery managers | Silent gaps, duplicate workouts, time zone bugs | Kill the app mid-sync twenty times. Data stays consistent |
| Privacy and security engineer | Data on the phone, encrypted. Minimum scopes. No third-party kits. Checksummed model files that run offline | A dependency phoning home | Run behind a proxy: only Google endpoints appear, plus the model host during a download the user started |

## 3. User lenses

Five invented people. Each stands for a group seen in the reviews in the User research tab.

| Person | Wants | Would quit if | Design answer |
| --- | --- | --- | --- |
| Arjun, 28, training for a half marathon | Load against recovery, zones, splits | Load ignores his hard sessions, or data arrives without saying it is late | Load target, workout detail, Training balance, a "waiting for heart rate" state |
| Meera, 20, student and founder, short irregular sleep | One clear thing to do. Help with bedtime | She is nagged or shamed | Today's one, 15-minute bedtime steps, quiet mode |
| Rakesh, 46, returning to exercise on a doctor's advice | Simple goals, large text, Hindi | The app talks in jargon | The daily three, plain words, Hindi from day one, Explain sheets |
| Sana, 31, left her last tracker over anxiety | Calm | The first guilt message arrives | Rules 5, 6 and 9, pause days, quiet mode |
| Dev, 24, data enthusiast | Every number, the formula behind it, export, a dashboard he arranges | Data is hidden behind summaries | My metrics, Explain sheets, "see the data" on every metric, CSV export, the sync log |

## 4. Verdicts as requirements

| ID | Requirement | From |
| --- | --- | --- |
| R-01 | Maximum heart rate is editable and always shown with its source: entered, observed or formula | Physiologist |
| R-02 | The bedtime plan moves at most 15 minutes a night toward the target | Sleep physician |
| R-03 | A profile switch for heart medication or rhythm conditions marks heart rate scores as unreliable | Cardiologist |
| R-04 | If Today's one is completed on fewer than 30% of days over two weeks, its size halves automatically | Behavioural scientist |
| R-05 | Every user-facing string lives in one file per language and passes the bad-week read-aloud test | Psychologist |
| R-06 | The fifth low day in a row reads as calmly as the first, and offers pause or quiet mode | Psychologist |
| R-07 | Every daily action is reachable from Today in two taps, one-handed | Interaction designer |
| R-08 | One spatial model: days move sideways, detail moves forward, sheets rise from the bottom | Interaction designer |
| R-09 | Anything a finger moves is driven by a spring seeded with the finger's velocity, and can be interrupted | Motion designer |
| R-10 | A number sits beside every arc. Precise comparisons use bars on a shared baseline | Data visualisation |
| R-11 | The full daily loop works by screen reader, at 200% text, and with reduced motion | Accessibility |
| R-12 | Sync is idempotent and resumable. Killing the app at any point leaves consistent data | Engineer |
| R-13 | The engine is deterministic: the same inputs give the same outputs on any device | Engineer |
| R-14 | Network traffic goes only to Google endpoints and to a model host during a download the user started | Privacy |
| R-15 | Model files are verified by checksum, run offline, and are removed in one tap | Privacy |
| R-16 | English and Hindi from the first release. DECISION | Rakesh |
| R-17 | Quiet mode exists and is offered after three low days | Sana, Psychologist |
| R-18 | Every metric has a "see the data" view and CSV export | Dev |
| R-19 | Late data is shown as late. A workout without heart rate says so and scores itself when the data lands | Arjun |
| R-20 | Day one has value before any baseline exists: steps, sleep duration and the daily three work at once, and calibration progress is visible | All users |

Two more requirements came from your review of the first home screen:

- **R-21.** Today belongs to the user. Every block except the dial can be added, removed, reordered and sized (Spec 8.6, Flows B9).

- **R-22.** Every choice the user makes is remembered through restarts and updates, and can be carried to a new phone (Flows H10, H11).

## 5. Version 3: seven more lenses

The features added in Spec Section 16 touch medicine, statistics and women's health, which the first panel did not cover. These seven lenses reviewed them. Like the first sixteen, they are viewpoints I built, not interviews.

### 5.1 Expert lenses

| Lens | The app must have | What it fears | Its test |
| --- | --- | --- | --- |
| Sports physician | A stop rule before any self-test. Walking as the only timed test. A slower way back after illness | A sedentary 50-year-old doing an all-out effort because an app asked | Read the Fitness checks screen as someone with untreated high blood pressure. Is it clear when to stop and when to ask a doctor first? |
| General physician | A report readable in two minutes. Units, dates and ranges on every figure. The limits of a wristband stated | A patient arriving with 40 pages of charts, or reassured by a number | Hand the 90-day report to a doctor. Can they find resting heart rate, sleep and blood pressure in under 30 seconds each? |
| Women's health specialist | The cycle treated as a normal reason for a shift. Opt-in only. No fertility claims | Temperature shading read as an ovulation predictor | Log three cycles. Does any screen suggest a fertile day, or keep quiet as it should? |
| Statistician | Medians, not means, for small samples. A stated test. Verdicts that never claim a cause | "Coffee ruins your sleep" drawn from 14 noisy days | Feed the experiment 28 days of pure random data, 200 times. "Clear change" should appear in fewer than 1 run in 10 |
| QA test lead | Every control mapped to a flow. Every flow with a test. The charts machine-checked | A button that does something no chart describes | Tap every control on every screen and name its flow. Any control without one is a defect |

### 5.2 User lenses

| Person | Wants | Would quit if | Design answer |
| --- | --- | --- | --- |
| Kavya, 34, back to exercise after a baby, logs her cycle | An easy way back in, and no alarm on days her body runs warm | The app flags her as unwell every month, or shows her weight unasked | Comeback plan, cycle-aware baselines, weight hidden by one switch |
| Imran, 52, on a beta blocker, sees a cardiologist twice a year | Goals that still work on his medicine, and something to hand his doctor | Zone never fills because his heart rate stays low | Heart switch, Zone by pace, brisk minutes, the doctor report |

### 5.3 Requirements from these lenses

| ID | Requirement | From |
| --- | --- | --- |
| R-23 | Every control on every screen maps to a flow in the Flows tab. A build check lists any that do not | QA test lead |
| R-24 | The body log shows trends only: no target, no label, and one switch hides weight everywhere | Kavya, Clinical psychologist |
| R-25 | Each fitness check shows a stop rule before it starts, and a doctor line when the heart switch is on. Walking is the only timed test | Sports physician |
| R-26 | Cycle features are opt-in, predict nothing, and their data leaves the phone only if the user ticks it | Women's health specialist |
| R-27 | When heart rate cannot be trusted, Zone still fills by pace, and the screen says so | Imran, General physician |
| R-28 | The doctor report fits two pages for 90 days, with a unit and dates on every figure and the wristband's limits stated | General physician |
| R-29 | Any network source beyond Google is opt-in and named on a consent screen. It receives coordinates rounded to one decimal place and nothing else | Privacy and security engineer |
| R-30 | An experiment or a comparison never states a cause. Verdicts use the fixed words in Spec F-13 | Statistician |

## 6. Version 5: requirements for the Bevel features

Five lenses looked again at Section 17 of the Spec: the eating-disorder clinician, the privacy engineer, the general physician, the strength coach and the statistician. Their verdicts:

| ID | Requirement | From |
| --- | --- | --- |
| R-31 | Food lookup is a separate opt-in. The service is named on its consent screen. A request carries the barcode or the search words and the country setting, and nothing about the person | Privacy and security engineer |
| R-32 | The food log is off until the user turns it on. The energy goal cannot go under resting need. There is no weight goal, no count of energy "left", no red for going over, no seal and no notification for eating. Under 18 and in Pregnancy mode no energy number is shown | Eating-disorder clinician |
| R-33 | Energy is always shown with the word "estimate". Its Explain sheet says no study supports the constants. It feeds no score, target, seal or notification | Statistician |
| R-34 | A lab value is judged only against the range the user typed from their own report. Glucose has no range, score or alert. Neither is ever interpreted | General physician |
| R-35 | The Air is the source for every daily score. Strap data fills only minutes the Air has none for, inside a workout, and no minute counts twice | Sports physiologist |
| R-36 | Muscle freshness and the built plan are called estimates and starting points. Neither claims to prevent injury | Strength coach |
