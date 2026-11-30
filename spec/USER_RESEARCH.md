# User research

## 1. What people love and hate

The three apps a Fitbit Air owner will compare Ojas with each have a clear strength and a clear wound. Findings come from reviews and user reports read on 28 Nov 2026.

| App | People love | People complain about |
| --- | --- | --- |
| Whoop | A morning read on recovery and sleep that matches how they feel. The journal showing which habits move their recovery. A band with no screen that they forget they are wearing. Steady new features ([Trustpilot](https://uk.trustpilot.com/review/whoop.com?page=7), [Tom's Guide](https://www.tomsguide.com/features/ive-been-wearing-the-whoop-40-strap-for-6-months-what-i-love-and-hate)) | The subscription price. Years of use with almost no positive affirmation, and a presentation of data that grows tiresome ([Wareable](https://www.wareable.com/wearable-tech/why-im-falling-out-of-love-with-whoop-and-the-two-things-it-needs-to-change)). Low scores colouring the day. Four to six weeks before the advice feels personal ([review](https://dev.to/techsifted/whoop-review-2026-is-the-subscription-model-worth-it-n2c)) |
| Apple Fitness | Three goals anyone understands. The small celebration when one closes. Streaks, badges and the month view of closed goals ([Android Authority](https://androidauthority.com/apple-rings-ten-year-anniversary-3547546), [Macworld](https://www.macworld.com/article/3183369/ring-toss-why-the-apple-watch-activity-goals-need-an-update.html)) | Pressure. People describe pacing at home at night to close a goal, and some gave up the watch ([Fortune](https://fortune.com/well/2025/01/24/apple-watch-bullied-burn-calories-close-rings-obsession-fitness-trackers-notifications/)). For years there was no allowance for rest or illness ([iMore](https://www.imore.com/health-fitness/apple-watch-ultra/after-8-years-the-apple-watch-still-doesnt-understand-one-crucial-part-of-fitness)). Experts quoted by Macworld want sleep, strength and weekly consistency added |
| Google Health with Fitbit Air | The band itself: comfortable, accurate enough, cheap, long battery ([9to5Google](https://9to5google.com/2026/05/28/fitbit-air-review/), [Droid Life](https://www.droid-life.com/2026/05/30/review-fitbit-air-is-really-great-for-99/)) | A busy, cluttered layout that is hard to parse. Features removed at launch, including badges, challenges and the step streak. Numbers that disagreed between screens. Unwanted AI at the centre: one reviewer wrote that "the biggest button should be to add an activity" ([TechRadar](https://techradar.com/health-fitness/fitness-apps/google-health-is-getting-heat-for-being-unbelievably-bad-after-replacing-the-fitbit-app-but-google-says-fixes-are-coming), [Gizmodo](https://gizmodo.com/google-is-in-full-on-damage-control-over-its-new-health-app-2000764027), [Kotaku](https://kotaku.com/google-fitbit-app-health-new-update-ai-filled-version-and-everybody-is-mad-2000699806)). About half of surveyed users disliked the new app ([Android Authority](https://androidauthority.com/survey-reveals-50-percent-users-dont-like-new-google-health-app-3672201)) |

The third row is the opening for Ojas. Fitbit Air owners like their band and are unhappy with its app for three reasons Ojas can answer directly: clutter, missing motivation features, and AI they did not ask for.

## 2. How Whoop presents data

Whoop's strength is a fixed ladder: today against your norm, then the trend, then the explanation. The same ladder repeats for every metric, so a user learns it once. I took this from the written walkthrough notes in the pulse repo (screens from April 2026) and describe the patterns in my own words.

1.  **Hero that never leaves.** The three scores open the home screen. On scroll they shrink into a compact bar that stays pinned, so the scores are visible at any depth.

2.  **One order for every detail screen.** Score, then contributors, then one plain-language insight, then today's related items, then weekly trend charts.

3.  **Contributors against a 30-day norm.** Each row shows today's value beside the user's own recent average. Recovery lists HRV, resting heart rate, respiratory rate and sleep performance.

4.  **Trend view with three ranges.** Week, month and six months. Each shows a large average, a percent-change badge against the prior period, a one-sentence summary, the chart with a typical-range band or average line, then a count of days in each band, then a short explainer.

5.  **Six months changes grain.** Daily points give way to monthly averages with month-on-month change.

6.  **Need is itemised.** Sleep needed is broken into a base amount, an addition for recent strain and an addition for debt.

7.  **Behaviours are contributors.** Strain lists time in zones 1 to 3, time in zones 4 to 5, strength time and steps, each against 30 days, and states the day's target as a range.

8.  **Workout detail.** Activity strain, a cardio and muscular split, the heart rate chart, zone bars with typical markers, and key statistics against the 30-day average.

9.  **Journal.** Yes or no questions grouped by time of day. A follow-up control appears only after a yes. A seven-day row of ticks sits on home.

10. **A metric list the user arranges.** Value, baseline and trend arrow per row, with an edit mode to add and reorder.

11. **One add menu.** Start activity, add activity, strength session, journal.

## 3. How Apple makes an interface feel fluid and physical

Apple's own account is the 2018 talk [Designing Fluid Interfaces](https://developer.apple.com/videos/play/wwdc2018/803/). Its claim is that an interface feels alive when it responds at once, can be redirected mid-gesture, and moves the way objects do. The table turns each principle into an Ojas rule.

| Principle | What Apple means | In Ojas |
| --- | --- | --- |
| Response | Remove delay from every tap, press and swipe | First visual response within one frame. Press states at 90 ms. No waiting on the network before reacting |
| Redirection and interruption | A user can change their mind mid-gesture | Day swipe, sheet drag and chart scrub can reverse at any point. No animation locks input |
| Spatial consistency | What leaves comes back along the same path | Days live left and right. Detail lives in front. Sheets live below. Nothing breaks this map |
| Hinting | A transition grows visibly from where it started | The tapped numeral becomes the detail screen's header |
| Amplified light touches | A small flick produces a large, predictable result | A short flick moves a full day. A flick on a seal spins it with inertia |
| Momentum and projection | Use velocity to predict where a thrown thing should land | The day pager and sheets settle at the projected position, not the nearest one |
| Springs | Two controls: damping for overshoot, response for speed. Start with no overshoot and add bounce only when the gesture carried momentum | `spring.settle` is fully damped. `spring.pop` and thrown seals carry about 80% damping |
| One-to-one tracking | Content stays glued to the finger | The Horizon dial morphs in exact step with the swipe position |
| Rubber banding | Edges stretch softly and spring back | Swiping past today stretches the dial slightly. Pull to sync bends the horizon |
| Teaching | Show gestures through clipped content, handles and motion that mirrors the gesture | The next day's edge peeks at rest. Sheets show a grabber |

Three more things give Apple Fitness its physical feel. Awards are 3D objects that turn under the finger with inertia and catch light. A goal closing is an event with its own animation and haptic. Numbers and graphics animate from their previous state, never from nothing. VERIFY these three on a current device, along with the translucent materials Apple introduced in iOS 26.

## 4. What Ojas keeps, fixes and avoids

| Decision | From | In Ojas |
| --- | --- | --- |
| Keep | Whoop's ladder: score, contributors against norm, insight, trend | Every detail screen follows it. Trend views have week, month and six-month ranges with average, change badge and one sentence |
| Keep | Whoop's pinned hero | The Horizon dial collapses into a thin horizon bar with the three numbers |
| Keep | Whoop's itemised sleep need and behaviour contributors | Sleep need shows base, debt and load parts. Load lists zone time, strength and steps |
| Keep | Apple's three goals in one glance, and the clear finish | Pillars, and the goal-reached moment |
| Keep | Apple's calendar, awards as objects, trend arrows | Calendar, 3D seals, Trends |
| Keep | Apple's fluid gestures | Section 3 above and Spec Section 10 |
| Fix | Whoop gives little affirmation | Day mark, seals for consistency, a finished state when the daily three are met |
| Fix | Whoop can overwhelm | One loud thing per screen. Depth only on tap |
| Fix | Apple's goals ignore rest and recovery | Pause days, rest as progress, weekly consistency, Today's one driven by Readiness |
| Fix | Apple's goals cover only movement | Sleep and strength sit inside Today's one and the Week plan |
| Fix | Google Health is cluttered | Four tabs. The add button is the largest control. Cards the user arranges |
| Fix | Google Health dropped badges and streaks | Seals and consistency weeks |
| Fix | Google Health showed numbers that disagreed | One engine computes each number once. Every screen reads the same stored value |
| Avoid | An AI entry point in the main interface | None. Models live in Settings only |
| Avoid | Upsell cards, guilt copy, streak threats | Rule 9 in the Psychology tab |

## 5. Shot list for your own reference

This pack contains no screenshots of other companies' apps. To give Claude Code more visual context, capture your own from apps you use and keep them in `docs/reference/<app>/`, outside the app bundle. Use them to study behaviour, order and density. The Horizon tokens decide how Ojas looks.

**Stills, one per state**

- [ ] Home at the top, and home scrolled until the hero pins

- [ ] Each score's detail screen: top, contributors, trends

- [ ] A trend view at week, month and six months

- [ ] A workout detail: stats, zones, map

- [ ] Journal check-in and its saved state

- [ ] Awards grid and one award opened

- [ ] Month calendar

- [ ] A share card

- [ ] Onboarding steps and the settings root

- [ ] Your own Google Health screens for the same data, so Phase 3 can compare numbers

**Screen recordings, about 10 seconds each**

- [ ] The daily goals filling when the app opens

- [ ] A goal completing

- [ ] An award unlocking, and an award being turned by hand

- [ ] Pull to refresh

- [ ] Changing day

- [ ] Scrubbing a chart

Name files `<screen>-<state>.png`. Add one line per file to `docs/reference/README.md` saying what to notice.

## 6. Version 5: what Bevel shows

Bevel is the closest thing to Ojas that already exists. It reads a watch or band the user owns, and since version 3.1 it reads Google Health, the Fitbit Air included. From its store page and reviews on 29 November 2026:

| People like | What Ojas takes from it |
| --- | --- |
| Sleep, recovery, nutrition and strength in one app, so the links between them are visible | The timeline (F-36) and food marks on the glucose and Energy lines |
| A free tier that is useful by itself | Ojas has no paid tier at all |
| The strength trainer, and seeing progress drawn | F-37 progress charts and records |
| An energy number that moves through the day | F-33, labelled as the estimate it is |

| People dislike | What Ojas does |
| --- | --- |
| One reviewer missed plain heart rate and HRV graphs | Ojas has both (Spec 8.2), with "See the data" on every chart |
| One reviewer paid and found the paid features not working | Nothing in Ojas depends on an account or a payment |

Where Ojas differs on purpose: Bevel's coach, photo logging and plan writing run on a model. Ojas does the same jobs with fixed rules the user can read, or leaves them out.
