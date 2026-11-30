# Psychology and purpose

## 1. The daily loop

Ojas runs on one loop that repeats every day: **Check, Choose, Do, Close**. Every screen, card and notification belongs to one step of it. An element that serves no step is cut. This is the single behaviour model for the whole app, so the psychology stays the same from the first screen to the last.

| Step | When | The user's question | What Ojas shows | Behaviour technique | Time it should take |
| --- | --- | --- | --- | --- | --- |
| Check | On waking | How am I today? | The Horizon dial and the morning reveal | Feedback on body state | Under 10 seconds |
| Choose | Right after | What is the one thing to do? | Today's one, the Load target, tonight's bedtime | Goal setting, and a plan tied to a time | Under 20 seconds |
| Do | Through the day | Am I on track? | Pillars filling, the Load arc, goal-reached moments | Self-monitoring with feedback | Glances of 3 seconds |
| Close | Evening | Did it work? What about tomorrow? | Journal check-in, the day mark, bedtime reminder | Review of the goal | Under 60 seconds |

Two slower loops sit on top. **Weekly:** the Sunday recap and Monday's target proposals. **Over months:** Trends, Seals and Vitality Age, which tie daily actions to who the user is becoming.

The model joins three well-tested ideas. Self-monitoring with feedback is the most reliable family of behaviour-change techniques (Michie 2009, Harkin 2016). Goals work when they are specific and within reach (Locke and Latham 2002). Plans work when tied to a time and place (Gollwitzer and Sheeran 2006). The tone follows self-determination theory: people keep doing what they choose, feel capable at, and find meaning in (Ryan and Deci 2000, Teixeira 2012).

## 2. The ten rules

Every design decision is checked against these. Sources are in the Research library tab.

| \# | Rule | On screen it means | Why |
| --- | --- | --- | --- |
| 1 | Compare me with me | Every number sits beside the user's own baseline. No population averages, no other people by default | Resting heart rate differs by up to 70 bpm between people and stays steady within one person (Quer 2020) |
| 2 | The user chooses | Ojas proposes targets and the day's one thing. Each proposal has "not today" and "change it" | Autonomy sustains motivation (Ryan and Deci 2000) |
| 3 | Small steps | A target moves at most 10% at a time and is built from the user's own recent days | Goals shaped from recent behaviour beat a fixed 10,000-step goal (Adams 2013) |
| 4 | A plan has a time | Today's one always names when: "after lunch", "before 10:30 pm" | If-then plans had a medium-to-large effect on reaching goals (Gollwitzer and Sheeran 2006) |
| 5 | Rest is progress | On a low Readiness day the one thing is a recovery action, and doing it earns the same day mark as a workout | The loudest complaint about goal rings is that they never allow rest (User research tab) |
| 6 | Say what to do, never how bad | A low score arrives with one action and a calm word. No alarm colour fills, no warning icons | Negative sleep feedback worsened people's day even when the feedback was fake (Gavriloff 2018) |
| 7 | Admit the error bars | Estimates are labelled as estimates. Sleep stages and calories carry an accuracy grade | People come to trust tracker data over a sleep lab (Baron 2017) |
| 8 | Reward showing up | Seals and day marks reward consistency and coming back after a gap, as well as records | Fresh starts raise goal pursuit (Dai 2014). Tracker novelty fades within weeks (Kerner and Goodyear 2017) |
| 9 | No tricks | No streak-loss threats, no random rewards, no guilt copy, at most three notifications a day | Measuring an activity can make it feel like work and reduce enjoyment (Etkin 2016) |
| 10 | Fade the scaffolding | After a goal is met on most days for about ten weeks, Ojas suggests raising it or moving attention elsewhere | Habits took a median of 66 days to form (Lally 2010) |

## 3. Behaviour metrics

These four mechanics are what push the user to do a little better each day. All are plain rules in the engine. None uses a model.

### 3.1 Today's one

One specific action per day, chosen by rule:

1.  If Readiness is low, or a vitals notice is active, pick a recovery action: bed by the planned bedtime, a 20-minute easy walk, or keeping Load under the target's lower bound.

2.  Otherwise compute the gap for each of Burn, Zone, Hours, sleep performance and weekly strength minutes: (target minus 7-day average) divided by target. Take the largest gap of 10% or more.

3.  Turn it into an action sized to close at most half of today's gap, and attach one of the user's anchors from onboarding: after waking, after lunch, after work, before bed.

4.  If no gap reaches 10%, offer a hold ("repeat yesterday") or a 5% stretch.

| Focus | Template |
| --- | --- |
| Zone | Walk briskly for {n} minutes {anchor} to finish Zone |
| Burn | Add {n} active kcal {anchor}: about {m} minutes of walking |
| Hours | Stand up and take 250 steps each hour until {time} |
| Sleep | Lights out by {bedtime} tonight |
| Strength | Log {n} minutes of strength work {anchor} |
| Recovery | Keep today easy: Load under {x}, bed by {bedtime} |

The user can accept, swap for the next largest gap, or skip. Completion is detected from data. A manual tick exists for actions the band cannot sense. Stored in `daily_focus`.

### 3.2 Day mark

A day earns a mark when Today's one is done or all three daily goals are met. The mark is a small sun on the calendar cell. A paused day shows a pause glyph and counts as neither a hit nor a miss.

### 3.3 Momentum

```latex
\text{dayScore} = \tfrac{1}{4}\Big(\min(1,\tfrac{Burn}{target}) + \min(1,\tfrac{Zone}{target}) + \min(1,\tfrac{Hours}{target}) + \text{sleepPerformance}\Big)
\qquad
\text{Momentum} = 100 \cdot \text{EWMA}_{\lambda=0.25}(\text{dayScore})
```

Momentum is compared with its own 28-day average (λ = 0.069). A ratio above 1.05 reads **building**, 0.95 to 1.05 **holding**, below 0.95 **easing**. Paused days are skipped. Worked example: 21 days at 0.70, then 0.62, 0.70, 0.81, 0.75, 0.90, 0.88, 0.93 gives Momentum 83 against a base of 74, ratio 1.12, building. Today in the Screens tab scores 0.74. DECISION on all constants.

### 3.4 Adaptive targets

Each Monday Ojas proposes new targets, and the user accepts or declines each one.

| Goal | Proposal rule | Limits |
| --- | --- | --- |
| Burn, steps | The 60th percentile of the last 9 valid days, the shaping rule from Adams 2013 | Within 10% of the current target. Burn never under 200 |
| Zone | Met on 5 or more of the last 7 days: plus 2 minutes. Met on 2 or fewer: minus 2 | 15 to 45 minutes. ICMR-NIN advises 30 to 45 minutes a day for Indian adults |
| Hours | Same rule, step of 1 | 8 to 14 |
| Strength | Weekly minutes, step of 10 | Default 60. The Asian Indian consensus asks for daily muscle strengthening within 60 active minutes (Misra 2012) |

Worked example for Burn: the last nine days 380, 420, 455, 390, 510, 470, 430, 495, 520 have a 60th percentile of 467, so the proposal is 470 against a current 450.

### 3.5 Consistency

A goal is consistent for a week when met on 5 of 7 days. Streaks count consistent weeks first and unbroken days second. Seals are awarded on weeks, so one bad day never erases a month.

## 4. Purpose map

Every element is listed with the loop step it serves, the need behind it, and the behaviour it should change. If an element cannot fill this row, it does not ship.

| Element | Step | Why it exists | Technique | What it should change |
| --- | --- | --- | --- | --- |
| Horizon dial | Check | One look answers readiness, sleep and load | Feedback on body state | The user adjusts the day's effort to the body's state |
| Morning reveal | Check | Makes the daily check a small ritual worth opening | Habit cue with a consistent reward | Opens on most mornings |
| Freshness chip | Check | Stops stale data being read as today's truth | Credible source | Trust, and syncing the band when stale |
| Day strip | Check | Shows the week's pattern without leaving home | Self-monitoring | Notices runs of low days |
| Today's one | Choose | Turns five numbers into one action | Goal setting, action planning | One specific behaviour per day |
| Load target bracket | Choose | Shows how much is enough, and how much is too much | Graded task | Fewer all-out days on low Readiness |
| Tonight card | Choose, Close | Converts sleep need into a clock time | Action planning | Earlier, steadier bedtimes |
| Pillars | Do | Progress on the three daily goals at a glance | Self-monitoring, goal gradient | More movement late in the day when close to a target |
| Goal-reached moment | Do | Marks the finish clearly, then goes quiet | Reward on completion | Repeat tomorrow |
| Pause day | Do | Lets rest and illness exist without penalty | Autonomy | Keeps people from quitting after a broken streak |
| Journal check-in | Close | Captures what the band cannot sense | Self-monitoring of behaviour | Awareness of alcohol, late meals, caffeine |
| Journal insights | Close | Shows which habits move the user's own Readiness | Feedback on outcomes | Dropping or keeping a habit on evidence |
| Day mark | Close | One honest verdict on the day | Review of goal | A reason to finish Today's one |
| Explain sheet | Any | Shows how a score was built | Credible source | Trust without over-trust |
| Contributor rows | Check | Shows which input pulled the score | Feedback | Targets the weakest input |
| Baseline chart | Check | Shows today against normal | Self-comparison | Stops comparison with other people |
| Vitals notice | Check | Flags unusual overnight signals | Feedback on body state | Rest early when the body is fighting something |
| Stress timeline and Breathe | Do | Shows strain outside workouts and offers one response | Self-monitoring, relaxation | A two-minute pause on high days |
| Calendar | Weekly | A month readable in one look | Self-monitoring | Sees weekday patterns |
| Week recap | Weekly | Closes the week and sets the next | Review and revise goals | Targets that track reality |
| Trends | Monthly | Direction over months | Feedback on outcomes | Long-run behaviours: fitness, regularity |
| Seals | Monthly | Lasting record of consistency | Non-material reward, identity | Coming back after gaps |
| Vitality Age | Monthly | Links habits to long-term health | Information on consequences | Sleep regularity, fitness, strength |
| Share card | Any | Lets the user show an achievement | Social reward, by choice | Nothing required. It is optional |
| Widgets | Do | Progress without opening the app | Prompt | Fewer app opens for the same awareness |
| Notifications | Varies | Reach the user at the three moments that matter | Prompt | Morning check, bedtime, goal finish |
| Models screen | None | Lets a curious user run an on-device model on their own data | None | Nothing. Core features never depend on it |

**Added with the editable Today.** Edit Today exists because people differ in which numbers they want in front of them, and a person who chose their own screen keeps using it. Its technique is autonomy (rule 2). It should mean the user finds what they open the app for without leaving the first screen. The dial stays pinned so the Check step survives any layout, and quiet mode still hides numbers in every block. The app remembering the layout matters as much as the editing: a choice that resets tells the user it was never theirs.

## 5. Guardrails

Tracking can harm as well as help. Each known risk has a rule that Claude Code must implement and test.

| Risk | Evidence | Guardrail |
| --- | --- | --- |
| Sleep anxiety | People chasing perfect tracker sleep slept worse (Baron 2017) | Stages never feed a score. Sleep numbers carry "estimate". No notification ever reports a poor night. A quiet mode hides sleep and Readiness numbers for 14 days and shows guidance only |
| Low scores becoming self-fulfilling | Sham negative feedback impaired alertness and raised fatigue (Gavriloff 2018) | Rule 6. The morning notification says "Readiness is ready" and never carries the number unless the user opts in |
| Compulsive goal chasing | Users report pacing at night to finish goals and quitting their watch over it (Fortune 2025) | Pause days. Weekly consistency. No movement prompts after 8 pm. After all three goals are met the pillars rest in a finished state and stop inviting more |
| Overreaching | Load spikes relative to habit | When Training balance exceeds 1.5, Today's one becomes recovery and the Load target drops |
| Disordered eating | Calorie numbers can feed restriction | Calories are labelled estimates. No weight targets, no deficit advice |
| Dependence on the device | People stop moving when the tracker is off (Attig and Franke 2019) | A day without the band is neutral. The week recap asks how the week felt, in the user's own words |
| Novelty wearing off | Adding a tracker did not improve weight loss over two years (Jakicic 2016) | Rule 10, monthly challenges built from the user's own data, and seals kept rare |
| Reading health into noise | Wrist data is imprecise | No illness names. The doctor prompt in Spec 14.2 |

## 6. Version 3: purpose and guardrails for the added features

Each feature in Spec Section 16 passed the same test as everything above: it serves one step of the loop, uses a named technique and aims at one behaviour. Two serve no step, and the table says so.

### 6.1 Today's one, with the version 3 rules

The rule in 3.1 keeps its order. Version 3 adds six conditions around it.

1.  A vitals notice or a logged symptom makes the day a recovery day, the same as low Readiness.

2.  During Hold, only sleep and Hours actions are offered.

3.  A focus multiplies its own gap by 1.5 before the largest gap is picked.

4.  During a comeback plan, the action is sized against the scaled targets.

5.  On a day with poor air or high heat, an outdoor action is swapped for an indoor one.

6.  On a short-sleep day, before 3 pm, a 20-minute nap may be the action, if the user allowed nap suggestions.

Worked example for rule 3: gaps of 18% for Zone and 14% for sleep, with a Sleep focus. Sleep becomes 14% × 1.5 = 21%, so the action is a bedtime, not a walk. Without the focus it would have been the walk.

### 6.2 Purpose map, version 3

| Element | Step | Why it exists | Technique | What it should change |
| --- | --- | --- | --- | --- |
| Night heart and pre-bed heart rate | Check, Close | Shows how the evening shaped the night | Feedback on behaviour | Calmer, earlier evenings |
| Morning feel | Check | Tests the score against the user's own sense | Self-monitoring of outcomes | Trust at the right level. The feeling outranks the number |
| What was different | Check to Choose | Turns a low score into facts | Feedback on behaviour | The next choice aims at a real difference |
| Day notes | Close | Puts context beside the numbers | Self-monitoring | Charts read with their context |
| Compare two periods | Weekly | Before and after in one look | Self-comparison | Keeping what worked |
| Social jet lag | Check | Shows the gap between work nights and free nights | Feedback on behaviour | Steadier wake times |
| Longest sit | Do | Makes long sitting visible | Self-monitoring | Breaking up desk time |
| Wear coverage | Check | Says how complete the data is | Credible source | Thin days are not over-read |
| Focus period | Choose | One direction for four weeks | Goal setting, commitment | Sustained effort on one thing |
| Hold | Choose | Permission to keep the habit small | Autonomy, graded task | Staying in through a hard stretch instead of quitting |
| Backup time | Choose | A plan for when the first plan slips | Coping planning | More actions finished on busy days |
| Experiments | Weekly | The user finds out what works for them | Behavioural experiment | Habits kept or dropped on evidence |
| Tonight lines | Close | Earlier clock times that protect sleep | Action planning | Caffeine and meals moved earlier |
| Nap | Do | A recovery action on a short-sleep day | Graded task | Rest counted as progress |
| Comeback plan | Choose | An easy first week back | Graded tasks, fresh start | Returning after a gap |
| Build for a date | Weekly | A steady ramp to an event | Goal setting with a deadline | A gradual build with no spikes |
| Breathe effect | Do | Shows what two minutes did | Feedback right after the behaviour | Using Breathe again |
| Fitness checks | Monthly | Fitness the user can feel changing | Feedback on outcomes | Regular training with a reason |
| Week minutes | Weekly | The week against the WHO range | Information on consequences | Reaching 150 minutes |
| Brisk minutes and Zone by pace | Do | Keeps Zone working when heart rate cannot be trusted | Self-monitoring | Brisk walking that counts |
| Strength helper | Do | Paces the session and suggests the next step | Graded tasks | Progressive strength work |
| Body log | Monthly | Long-run body measures as trends | Self-monitoring of outcomes | Awareness without a target |
| Cycle-aware baselines | Check | Explains an expected shift | Credible source | No false alarm |
| Travel mode | Check | Keeps the picture sensible away from home | Credible source | Adjusting to a new time zone in steps |
| Air and heat | Choose | Protects the user outdoors | Changing the setting of the behaviour | Training indoors on bad-air days |
| Doctor report | Monthly | Carries the data to a professional | Practical support | Better conversations with a doctor |
| Month recap and Year ribbon | Monthly | Shows the long line of days | Review of goals, identity | Seeing oneself as someone who shows up |
| Read aloud | Check | Guidance without reading | Prompt | The same check on a rushed morning |
| Your reason | Weekly | Keeps the user's own reason in view | Commitment | Persistence through flat weeks |
| Drive backup and Data health | None | Protect and explain the data | None | Nothing. They remove a reason to give up |

### 6.3 Guardrails, version 3

| Risk | Guardrail |
| --- | --- |
| An experiment becoming restriction | Changes come from a fixed list. Nothing about eating less, weight, medicine or supplements. One experiment at a time |
| Reading a cause into a comparison | Fixed verdict words, and the line that a before-and-after test cannot rule out other causes (R-30) |
| Weight becoming a target | Trend only, as a 7-day mean. No goal. Never in Today's one, seals or notifications. One switch hides it everywhere (R-24) |
| A fitness check pushed too hard | A stop line before every check, a doctor line when the heart switch is on, and walking as the only timed test (R-25) |
| Too much at once | One focus, one experiment, one event plan, one Today's one. A new block never appears by itself |
| Morning feel becoming a chore | One tap, optional, gone at noon, never asked twice in a day |
| Air quality numbers causing alarm | A category word with one action. No alarm colour. Shown only to users who turned it on |
| Cycle data exposed | Opt-in, kept on the phone, left out of backup and export unless ticked, and no predictions (R-26) |
| Hold becoming permanent | It lasts four weeks, and the review asks what comes next (rule 10) |
| A symptom buried under scores | Red-flag symptoms show the urgent line at once, before any number, with the network off |

### 6.4 Big day

Big day (Spec F-32, Flows I23) serves the Choose and Close steps. Its technique is action planning, plus removing a likely source of worry on the morning itself. It should mean the user sleeps more in the three nights before the day, and walks in without a number in their head.

Two guardrails apply. At most four big days can be planned, so that not every day becomes one. The user can always tap Show my numbers, because hiding a score is a default and never a lock (rule 2).

## 7. Version 5: purpose and guardrails for the Bevel features

### 7.1 Purpose map

| Feature | Step | What it changes in behaviour |
| --- | --- | --- |
| F-33 Energy | Check | A second glance later in the day: is there room for more, or is it time to stop |
| F-34 Food log, F-35 Nutrition | Close | Seeing protein, fibre and plants against one's own goals, once a day |
| F-36 Timeline | Check | One place to see how the day went, in order |
| F-37 Strength builder, F-40 Plan by rules | Do | The session is decided before the gym, so starting takes no thought |
| F-38 Muscle board | Choose | Picking what to train from what has rested |
| F-39 Training calendar | Choose | A plan with a day and a time is kept more often than an intention |
| F-41 Structured workouts | Do | A clear task for each minute of a session |
| F-42 Strap, F-43 Zones | Do | Training at the intended effort |
| F-44 Lab values, F-45 Glucose | Check | Keeping results where the other numbers are, for the doctor's visit |
| F-46 Pregnancy mode | Choose | Stepping back from targets when they no longer fit |
| F-47 Wake alarm, F-48 Day review | Close | Ending the day with the next morning set |

### 7.2 Guardrails

The row "Disordered eating" in Section 5 is replaced by Panel R-32. In full:

1. The food log is a choice, made on a screen that says Ojas works without it.
2. The lowest energy goal is the user's resting need. The field refuses anything lower.
3. No weight goal exists. Weight stays in the Body log and nowhere else.
4. Food screens show what was eaten against a goal. They never show what is "left".
5. Passing a goal or a limit changes no colour. No word judges a food.
6. Eating earns no seal, no celebration and no notification.
7. A week with three logged days under resting need shows one calm line with a way to get help. Nothing praises it.
8. Under 18 and in Pregnancy mode, energy numbers are hidden.
9. "Log without numbers" keeps the habit of noticing meals without the arithmetic.

Energy carries its own risk: a low number at 3 pm can become a reason to give up on the day. So it is always an estimate, it starts from last night and cannot be "failed", it sends no notification, and quiet mode hides it.
