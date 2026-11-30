# Screens

## How to use these images

Eighteen original images show the Horizon language applied to the key screens. All were redrawn in version 6 with the six-colour palette, tinted tracks and the sun and moon glow (`VISUAL.md` sections 3 and 4). Images 17 and 18 are renders made with the app's real shaders. Images 14 to 16 were added in version 5 for Energy, food and the live strength session. Images 11 to 13 were added in version 3 for the features in Spec Section 16. I drew them from the tokens in Spec Section 9, set in Khand for numerals and titles and Hind for text (Spec 9.3). They fix layout intent, hierarchy and density. Where an image and a token disagree, the token wins. They are stills, so motion and the 3D seals come from Spec Section 10. The default theme is true black.

Images 1 to 10 show one sample day, 28 November at 1:15 pm, and the numbers agree across screens and with the formulas: Readiness 76, a 25-minute morning run worth Load 6.7, day Load 8.2 against a target of 11 to 14, sleep of 7 hours against a need of 8, and a day score of 0.74. Put the PNG files in `/spec/screens/`. The SVG sources are in the same download.

## 1. Today in black, dial at Full size

- The Horizon dial: Load arc above the line with the sun at 8.2 and the target bracket ahead of it, Sleep arc below with the moon, Readiness standing on the line in its band colour.

- Load is labelled top left and Sleep bottom right, so each label sits beside its own arc.

- The day strip carries the compact pillars and a band-colour underline for each of the last seven days.

- The daily three sit in one card as pillars, each with its number and target.

- Today's one is a single card with one action and one tick circle.

- The add button is the largest control on the screen.

![Today in black with the dial at Full size: Horizon dial, daily three pillars, Today's one](screens/01-today-dark.png)

## 2. Today, light theme

- The same layout on the Mist ground with the darker light-theme data colours.

- Cards are white on Mist. Nothing else changes.

![Today screen in the light theme](screens/02-today-light.png)

## 3. Readiness detail

- The ladder from the User research tab: score and band, one line of guidance, contributors, trend, then the Explain button.

- Each contributor shows today's value, the user's usual value, and a bar pushing right for higher or left for lower.

- The 30-day chart is a baseline chart: bars rise above or hang below the user's usual.

![Readiness detail: score, contributors against usual, 30-day baseline chart](screens/03-readiness.png)

## 4. Sleep detail

- The score with its three parts as points out of 50, 30 and 20.

- The night strip hangs below a horizon line. Deeper stages hang lower and darker.

- Stage totals, the overnight heart rate, then regularity and debt as two small cards.

![Sleep detail: score parts, night strip, overnight heart rate, regularity and debt](screens/04-sleep.png)

## 5. Load detail

- Load with its band and target, and a plain line on where the user stands.

- The day's heart rate stops at the newest reading, marked with a dashed line and its time. Nothing is drawn for hours that have no data.

- The run is marked under the chart and listed below with its own Load.

![Load detail: heart rate through the day, minutes by zone, the morning run](screens/05-load.png)

## 6. Today's goals

- The pillars at full size.

- Zone minutes by hour, with empty hours drawn as small stubs so the day's shape stays readable.

- Google's Active Zone Minutes shown beside the Ojas count, so a difference is explained before the user wonders about it.

- Change targets and Pause today as the two actions.

![Today's goals: three pillars, zone minutes by hour, steps and distance](screens/06-day-goals.png)

## 7. Seals

- The newest seal featured with what earned it and its date.

- Earned seals as ink-stamp faces with uneven edges. Locked seals as dashed outlines with progress.

- Records listed below as facts.

![Seals: the newest seal, the collection, locked seals with progress, records](screens/07-seals.png)

## 8. Morning reveal

- Four frames of the sequence in Spec 10.2, at 0.3, 0.9, 1.5 and 2.3 seconds.

![Morning reveal in four frames](screens/08-morning-reveal.png)

## 9. Today, the default layout

This is the home screen a new user sees: the Essentials preset from Spec 8.6. Image 1 is the same screen with the dial set to Full.

- The dial at Compact size, with Readiness, Load and Sleep written out beside it so the exact values need no reading of arcs.

- The daily three as one slim row.

- Today's one directly under it.

- My metrics as a two-column grid of tiles. Each tile carries the value, the usual value, a 7-day sparkline and a direction arrow.

- The Edit button beside My metrics. A long press on any card does the same.

- The third row of tiles is cut by the tab bar on purpose, which shows that the page scrolls.

![Today in the default layout, in black: compact dial, daily three, Today's one and six metric tiles](screens/09-today-dense.png)

## 10. Edit Today

- Dial size as a three-way switch at the top.

- Blocks on the screen as rows: remove at the left, drag handle at the right. The dial's row shows a lock.

- Tiles as chips inside the My metrics row, each with its own remove mark, and an Add tile chip.

- Blocks that can be added, each with a plus.

- Presets as chips, and Restore previous layout at the bottom.

- Done at the top right. There is no Save, because every change is stored as it is made.

![Edit Today in black: dial size, blocks with remove and drag controls, tiles as chips, blocks to add, presets](screens/10-today-edit.png)

## 11. Readiness on a low day

This is Thursday 26 November, the low day in the week strip of image 1. It shows Morning feel (F-03) and What was different (F-05).

- Readiness 29 follows the formula: HRV 40 ms against a usual 48, resting heart rate 58 against 56, and sleep at 72% of need.

- The guidance line gives the action first. Load 4 to 8 is the low-band target from Spec 7.4.

- Morning feel is five words and one tap. Here "low" is selected.

- What was different lists three stored facts, each with its number and the user's own reference. No line says why.

- The contributor rows and the Explain button sit where they sit on every Readiness screen.

![Readiness on a low day: score 29, Morning feel, What was different with three facts, contributors](screens/11-low-day.png)

## 12. Experiment result and Focus card

- The verdict appears in its fixed words and in neutral type. A verdict is a judgement, so it takes no data colour.

- Bars stand on the user's usual of 70. The 14 days before are grey and the 14 days during are in the sleep colour. A dashed line marks each median.

- Three numbers follow: both medians, and the chance that the gap is luck, from the permutation test.

- The caveat line sits directly under the numbers, before any button.

- Below is the Focus card: the focus, the week out of four, and one metric against its usual.

![Experiment result: Clear change, before and during bars on a baseline, medians, caveat, and the Focus card](screens/12-experiment.png)

## 13. Year ribbon and Month recap

- The year in one look: a hairline column for each day. Load rises above the horizon, sleep hangs below it, and the Readiness band colours the line. Days before the band was first worn stay blank.

- The bracket marks the month in view. Pinching moves between year, month and week.

- November at month scale uses the same three encodings, wide enough to read one day. The dot marks today. The columns for 25 and 26 November match image 11.

- The Month recap card gives four numbers for October, then the monthly challenge with Skip and Accept. Its target of 18 days is the best of the last three months plus 2 (Flows J7). Tapping the challenge line offers another goal.

![Year ribbon for 2026, November at month scale, the October recap and the November challenge](screens/13-year-ribbon.png)

## 14. Energy

- The numeral is in neutral type with an "estimate" chip. Energy has no band and no colour of its own.

- The line runs from waking to the newest data and stops there. Nothing is drawn ahead of it.

- Marks under the axis show what moved it: the run in the Load colour, a stretch of stress in the Burn colour.

- "What moved it" gives the arithmetic: 81 at waking, then 13.8 for time awake, 13.6 for activity and 1.2 for stress, which leaves 52.

- The last two lines are the honesty line from Spec F-33. They are always on this screen.

![Energy: 52 as an estimate at 1:15 pm, the day's line from 81, marks for the run and a stress stretch, and the four parts](screens/14-energy.png)

## 15. Food day

- The score card shows 82 with its six parts. At 1:15 pm the energy part is full, because a day still running is not marked down for food not yet eaten.

- Every bar is in neutral type with a tick at the goal. Nothing turns red, and no number says what is "left" (Panel R-32).

- Meals list what was logged, with grams and energy. Net energy sits at the bottom as a signed estimate.

- This image sets padding of 18 inside cards, like images 1 to 13. The tokens say 16, and the tokens win.

![Food day: nutrition score 82 with six parts, nutrient bars against goals, breakfast and lunch entries, net energy](screens/15-food.png)

## 16. Live strength session

- One exercise at a time. Two sets are ticked. Sets 3 and 4 show last time's values in grey until the user ticks or types.

- The rest ring counts down from 90 seconds after a tick.

- The plate card answers the question at the bar: 62.5 kg on a 20 kg bar is 15 + 5 + 1.25 a side.

- Plates, Details, Note and Finish stay at the bottom. There is no tab bar during a session.

![Live strength session: barbell bench press with four set rows, the rest ring at 56 seconds, the plate calculator, and the bottom bar](screens/16-session.png)

## 17. Seal renders

- Four frames drawn by `seal.sksl` itself: at rest, tilted 6 degrees, in the middle of a turn, and with the ink at 45%.

- The scalloped rim has 28 points. The field is matte with a fine grain. The motif is polished and catches the light from the upper left.

- In the turned frame the disc narrows and its wall shows on the far side.

- In the last frame the strike has spread part of the way from the centre. The rest of the disc is still blank.

![Four renders of the seal shader: amber at rest, violet tilted, mint mid-turn, and amber with the ink half spread](screens/17-seal-renders.png)

## 18. Dial renders

- The dial drawn with `skywash.sksl` and `arc.sksl`, on a high day and a low day.

- Each lit arc is a tube with a gleam at the upper left and grows brighter toward its tip. The tracks are tinted with the arc's own colour.

- The sun and the moon glow. Nothing else does.

- On the low day the numeral is rose, the darkest of the three band colours, and amber is still the only other warm thing.

![The Horizon dial rendered with the real shaders: Readiness 76 in mint on the left, Readiness 29 in rose on the right](screens/18-dial-render.png)
