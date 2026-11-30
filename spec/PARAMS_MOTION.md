# Motion, haptics, gestures and budgets

SPEC Section 10 gives the motion language. This file turns it into parameters. `VISUAL.md` section 5 holds the measured springs and curves and the table of which sheets each screen uses. Token names (`dur.slow`, `ease.rise`, `spring.settle`) resolve in `packages/tokens/horizon.json`.

## 1. How every animation is built

| ID | Rule |
| --- | --- |
| MB-01 | One shared value per animated quantity, normalised 0 to 1 where possible. Drawing reads derived values. React state never holds a frame value |
| MB-02 | A new target starts from the current value. Never reset to 0 first. Call the new animation on the same shared value, so the old one is replaced |
| MB-03 | Commit, then animate (FLOWS rule 4). The target comes from a store query that has already returned |
| MB-04 | Each animated component takes a `motion` prop: `full`, `reduced` or `none`. `reduced` comes from the system setting. `none` is for tests and screenshots and draws the final state at once |
| MB-05 | Haptics are called from the JS thread through `packages/tokens/haptics.ts`, which enforces H-10 and the user's setting |
| MB-06 | A timeline with several parts (M-01, M-12) is one function that returns a cancel handle. A tap calls the handle and sets every value to its end |
| MB-07 | Canvases draw only what changed. The dial's static parts (horizon line, track arcs, labels) are one cached picture. The moving parts draw on top |
| MB-08 | Nothing loops while idle. A loop (M-05, M-22, M-25) stops when its screen loses focus or the app goes to the background |
| MB-10 | Shader uniforms are shared values. The three shaders in `packages/tokens/shaders/` are used as shipped (`VISUAL.md` SH-01 to SH-06) |
| MB-09 | Each sheet below is registered in `/dev/motion` with a replay button, the 0.1× switch and the reduced-motion switch |

Pattern, for an arc that follows a value:

```ts
const p = useSharedValue(initial);                     // 0..1, the share of the arc that is lit
useEffect(() => {
  p.value = motion === 'full'
    ? withTiming(target, { duration: dur.slow, easing: Easing.bezier(...ease.rise) })
    : target;                                          // reduced: the parent cross-fades instead
}, [target, motion]);
// <Path path={arc} style="stroke" strokeWidth={14} strokeCap="round" start={0} end={p} />
```

## 2. Motion sheets

"Reduced" is what plays when the system asks for reduced motion. Where it says "fade", the element cross-fades to its final state in `dur.reduced` (150 ms).

| ID | Name and trigger | What changes, from and to | Timing | Haptic | Interrupt | Reduced |
| --- | --- | --- | --- | --- | --- | --- |
| M-01 | Morning reveal. FLOWS B2 decides when. Once per date | See section 3 | 2,300 ms in all | H-03 at 1,250 ms | A tap anywhere jumps to the end and still marks it seen | One fade of the whole dial |
| M-02 | Later opens the same day | Whole Today content opacity 0 to 1 | `dur.quick`, linear | None | None needed | Same |
| M-03 | Value glide after a sync commits | Arc share, pillar height, sun and moon position: old to new. Odometer rolls changed digits only | `dur.slow`, `ease.rise` | None | A newer value retargets from the current position | Fade |
| M-04 | Day swipe on Today | Drag distance x maps to t = x / width. Arcs, pillars and numerals interpolate between the two days by t. Sky wash cross-fades by t. Horizon line does not move. On release: go to the next day if t passes G-03, else return | Follows the finger, then `spring.settle` with the release velocity | H-01 when the day changes | Catch mid-settle and continue | Days cross-fade on release, nothing follows the finger |
| M-05 | Pull to sync | Horizon line sags as a quadratic curve. Sag = min(48, pull × 0.5). At release past G-05 a band of light 80 wide travels along the line, 900 ms per pass, linear, until the sync ends. Then the line springs flat | Sag follows the finger. Return: `spring.settle` | H-02 at the threshold, H-01 when the sync ends | Second pull during a sync is ignored | No sag. The freshness chip reads "Syncing" |
| M-06 | Goal reached. FLOWS C1 | Pillar scale 1 to 1.08 to 1. Twelve sparks, each a 3 disc in the goal colour, leave the pillar top at angles spread over 120° upward, travel 24 to 40, opacity 1 to 0. Value numeral scale 1 to 1.06 to 1 | Pillar: `spring.pop`. Sparks: `dur.slow`, `ease.rise`. Numeral: `dur.base` out and back | H-05 | Cannot be replayed. A tap ends it | Pillar fill flashes to `text.high` and back over 150 ms |
| M-07 | All three reached | Each pillar scales to 1.05 and back, 120 apart. Then one wave runs along the horizon line left to right: a sine bump 6 high and 120 wide | Pulses: `spring.pop`. Wave: 900 ms, linear | H-06 | A tap ends it | Three pillars flash together once |
| M-08 | Load enters its target range | Bracket colour `text.mid` to `text.high` and back. Sun gains a halo: radius 9 to 20, opacity 0.5 to 0 | Bracket `dur.base`. Halo `dur.slow`, `ease.rise` | H-02 | Plays once per day | Bracket changes colour, no halo |
| M-09 | Open a detail screen | The tapped numeral moves and resizes to the detail hero position as one shared element. Other detail content: opacity 0 to 1 and translateY 12 to 0 | Shared element `dur.base`, `ease.glide`. Content starts 180 ms later, `dur.quick`, `ease.rise` | None | Back during the transition reverses from the current point | Cross-fade `dur.reduced` |
| M-10 | Back from a detail | Reverse of M-09. The swipe-back gesture drives progress directly | Follows the finger, then `spring.settle` | None | Yes | Cross-fade |
| M-11 | Chart appears | Baseline line draws from the left, then bars or line grow away from it, left to right | Baseline `dur.quick`. Values `dur.slow`, `ease.rise`, total stagger at most 240 ms across the chart | None | Leaving the screen stops it | Fade |
| M-12 | Scrub a chart | After G-08, a hairline follows the finger and snaps to the nearest point. Readout rolls | Snap is instant. Readout `dur.instant` | H-01 per point, limited by H-10 | Lifting the finger hides the hairline after 800 ms | Same, without the roll |
| M-13 | Night strip appears | A clip rectangle widens from 0 to full width | `dur.slow`, `ease.rise` | None | None | Fade |
| M-14 | Contributor rows appear | Each fill grows from the centre tick to its length | `dur.base`, `ease.rise`, stagger 60, at most 5 | None | None | Fade |
| M-15 | Sheet opens and closes | TranslateY from the screen bottom to the snap point. Scrim opacity 0 to 0.40 | Sheet `spring.settle`. Scrim `dur.quick` | None | Drag at any time | Fade and no travel |
| M-16 | Tab change | Outgoing opacity 1 to 0, incoming 0 to 1. No movement | `dur.quick`, linear | H-01 | A second tap wins | Same |
| M-17 | Seal earned. FLOWS F2 | Scrim to 0.85. Seal scale 1.4 to 1 and rotation −8° to 0°. Then scale 0.96 held for 90 ms, then back to 1. Then the ink threshold runs 0 to 1 through a noise texture. Then the name and rule fade in | Fall 220 ms, `ease.set`. Release `spring.settle`. Ink `dur.base`. Text `dur.quick` | H-04 as the fall ends | A tap after the ink finishes closes it. A tap before jumps to the finished seal | Seal fades in, finished |
| M-18 | Viewing a seal | Tilt follows the device rotation, limited to ±6° on each axis. The light direction moves with the tilt. A drag turns it, and a fast drag flips it past 90° to show the back | Follows input. Release `spring.settle` | H-01 on a flip | Yes | No tilt. Tap to flip with a fade |
| M-19 | Press | Scale 1 to 0.97 on touch down, back on release | `dur.instant` each way | None | Yes | No scale. Fill change only |
| M-20 | Switch, segmented control, chip | Knob or selection moves to the new place. Fill cross-fades | `dur.quick`, `ease.glide` | H-01 | Yes | Instant |
| M-21 | Edit Today: lift, drag, drop | Lift: scale 1.02 and fill `surface.2`. Other rows move aside by one row height. Drop: settle into place | Lift `dur.instant`. Others `dur.quick`, `ease.glide`. Drop `spring.settle` | H-02 on lift, H-01 on each position change, H-02 on drop | Yes | Rows jump |
| M-22 | Skeleton | Opacity 0.40 to 0.70 and back | 1,200 ms loop, linear | None | Stops when data arrives | Static at 0.55 |
| M-23 | Undo bar | TranslateY 16 to 0 and opacity 0 to 1. Leaves the same way after 6 s | `dur.quick`, `ease.rise` | None | A new bar replaces the old at once | Fade |
| M-24 | Today's one ticked | Circle fills from the centre. The check draws. The row's text drops to `text.mid` | Fill `dur.quick`. Check 180 ms after | H-05 | None | Instant |
| M-25 | Breathe. FLOWS E3 | Disc rises 80 on the inhale and returns on the exhale. Default pace: 4 s in, 6 s out. Disc opacity 0.8 to 1 on the inhale | Each phase `ease.glide` over its length | H-07 at each inhale | Pause holds the disc where it is | Disc stays. The words "Breathe in" and "Breathe out" alternate |
| M-26 | Rest timer | Ring progress 1 to 0 over the rest time | Linear | H-03 at zero | Skip ends it | Same |
| M-27 | Theme blend, with the sunrise setting on | Every colour token interpolates to the other theme | 1,200 ms, linear | None | None | Instant switch |
| M-28 | Horizon bar pins | Opacity 0 to 1 as the dial's bottom edge crosses the header. Linked to scroll over 40 points | Follows scroll | None | None | Same |
| M-29 | Year ribbon zoom | Pinch scale maps between year, month and week. Columns widen in step with the pinch. Release snaps to the nearest level | Follows the pinch, then `spring.settle` | H-01 at each level | Yes | Levels cross-fade |
| M-30 | Number change anywhere else | Odometer roll of changed digits, one line height | `dur.base`, `ease.rise` | None | Retarget | Cross-fade |
| M-31 | Energy line appears | As M-11: axis first, then the line draws left to right. The numeral rolls to its value | Axis `dur.quick`. Line `dur.slow`, `ease.rise` | None | Leaving stops it | Fade |
| M-32 | Food entry added | The new row grows from height 0 to 56 and fades in. Nutrient bars glide to their new length (M-03) | `dur.quick`, `ease.rise` | H-02 | A second entry queues behind the first | Row appears. Bars fade |
| M-33 | Set ticked | The circle fills. Values change from `text.low` to `text.high`. The rest ring starts (M-26) | Fill `dur.quick` | H-02 | Un-ticking reverses it | Instant |
| M-34 | Interval step change | The playhead crosses to the next segment. The step name cross-fades | `dur.quick` | H-11 | None | Same |
| M-35 | Pacer and route gap | The number rolls by M-30. No colour change either way | `dur.base` | None | Retarget | Cross-fade |
| M-36 | Plate view opens | Plates slide onto the bar from outside, largest first | `spring.settle`, stagger 60 | None | Closing the sheet ends it | Plates appear in place |
| M-37 | Cold start | The splash is plain `ground`: no logo, no spinner. The first app frame shows the Today header and day strip. The dial then builds by M-01 or fades by M-02 | No animation of its own | None | None needed | Same |
| M-38 | Onboarding step | Leaving step: opacity 1 to 0 and translateX 0 to −24. Arriving step: opacity 0 to 1 and translateX 24 to 0. Mirrored when going back. The step counter rolls | `dur.base`, `ease.glide` | H-01 | The newest tap wins | Cross-fade |
| M-39 | Enter and leave Edit Today | Each block's height and content morph to its 58 row. The tab bar slides down by its own height. The header title cross-fades to "Edit Today" | `dur.base`, `ease.glide` | H-02 on entering | Done during the morph reverses from the current point | Cross-fade |
| M-40 | Block added or removed while editing | Removed: opacity 1 to 0, then height 58 to 0, and the rows below move up. Added: the reverse | Fade `dur.instant`. Height `dur.quick`, `ease.glide` | H-01 | Undo reverses from the current point | Rows jump |
| M-41 | Day strip highlight | The selected cell's background slides to the new cell. Text weights cross-fade | Follows M-04's t while dragging, then `spring.settle` | With M-04 | Yes | Jumps |
| M-42 | Chart range change | The baseline hairline stays where it is. Old values fade out. New values grow from the baseline. The "usual" label rolls | Out `dur.instant`. In `dur.base`, `ease.rise`, total stagger at most 160 ms | H-01 | A second tap retargets | Cross-fade |
| M-43 | Skeleton hands over | Skeleton opacity to 0 while content opacity goes 0 to 1. The shapes match, so nothing moves | `dur.quick`, linear | None | None needed | Same |
| M-44 | Banner arrives and leaves | Height 0 to 44 and opacity 0 to 1. Content below moves down with it | `dur.quick`, `ease.glide` | None | A replacing banner cross-fades its text | Appears |
| M-45 | Workout countdown | The horizon line draws. "3", "2", "1" in Hero each drop 16 points onto the line, stand, and fade. Then the timer appears on the line | Each number: `spring.settle` in, `dur.quick` out, one a second | H-02 on each number, H-03 at the start | A tap starts at once | Numbers cross-fade |
| M-46 | Seal opens from the grid | The seal travels from its cell to the centre and grows from 72 to 240 as one shared element. Scrim to 0.85. Name and rule fade in after it lands. From then on M-49 lights it | `dur.base`, `ease.glide`. Text `dur.quick`, 180 ms later | None | Back reverses from the current point | Cross-fade |
| M-47 | Numbers hide and return | Numerals opacity 1 to 0 while the guidance line goes 0 to 1, or the reverse. Quiet mode, and "Show my numbers" on a Big day | `dur.base`, linear | None | None needed | Same |
| M-48 | Band colour changes after a sync | The numeral's colour and the sky wash colour move from the old band to the new in OKLab, alongside M-03 | `dur.slow`, `ease.rise` | None | Retargets | Cross-fade |
| M-49 | Light follows the hand | The arc gleam and a viewed seal's tilt follow the phone's rotation by LT-04 in `VISUAL.md` | Follows the sensor, smoothed by `spring.settle` | None | A drag on a seal takes over from the sensor | Light at rest, LT-06 |
| M-50 | Calendar month change | A horizontal pan pages the months, as M-04 pages days. The month title cross-fades at the halfway point | Follows the finger, then `spring.settle` | H-01 on the change | Catch mid-settle | Months cross-fade |

## 3. The morning reveal, frame by frame

All times are from the first frame after the stored day has been read. Before 0 ms the screen shows the Today header, the day strip and a black dial area. Nothing shows a number yet.

| Start | End | Element | From | To | Curve |
| --- | --- | --- | --- | --- | --- |
| 0 | 320 | Horizon line | Length 0 at the centre | Full length | `ease.rise` |
| 150 | 790 | Night arc | Share lit 0 | Sleep performance (0 to 1) | `ease.rise` |
| 150 | 790 | Moon | Left end of the arc | The point at the lit share | `ease.rise` |
| 450 | 1,250 | Readiness numeral, value | 0 | Today's Readiness | `ease.rise` |
| 450 | 1,250 | Readiness numeral, scale | 0.90 | 1.00 | `ease.rise` |
| 450 | 1,250 | Readiness numeral, opacity | 0.60 | 1.00 | Linear |
| 450 | settles near 1,250 | Readiness numeral, translateY | 12 below | 0 | `spring.settle` |
| 450 | 1,090 | Sky wash opacity | 0 | 0.14 | Linear |
| 1,100 | 1,740 | Day arc and sun | Share lit 0 | min(1, Load / 21) | `ease.rise` |
| 1,100 | 1,280 | Target bracket opacity | 0 | 1 | Linear |
| 1,250 | | Haptic H-03 | | | |
| 1,500 | 2,260 | Pillars 1, 2, 3 | Height 0 | Their value, starts 60 apart, 640 each | `ease.rise` |
| 2,100 | 2,280 | Band line and guidance | Opacity 0 | 1 | Linear |
| 2,300 | | Mark seen. Today's one may appear (FLOWS B8) | | | |

Rules: the numeral's colour is the band colour from the first frame. The count shows whole numbers only. If Readiness is calibrating, the numeral step is skipped and the band line reads the night count. If quiet mode or a Big day is on, FLOWS B2 skips this timeline.

## 4. Haptics

| ID | Name | Call | Used by |
| --- | --- | --- | --- |
| H-01 | Tick | Selection | Day change, tab change, chart point, switch, reorder step, flip |
| H-02 | Light | Impact, light | Pull threshold, lift, drop, Load in range |
| H-03 | Medium | Impact, medium | Reveal landing, rest timer end |
| H-04 | Heavy | Impact, heavy | Seal press |
| H-05 | Success | Notification, success | Goal reached, Today's one done |
| H-06 | Three rising | Light, then medium, then heavy, 90 ms apart | All three reached |
| H-07 | Breath | Light | Each inhale in Breathe |
| H-08 | Warning | Notification, warning | A destructive confirm sheet opening |
| H-09 | Off | No call | The haptics setting is off |
| H-10 | Limit | At least 50 ms between any two haptics. While scrubbing, at most one tick per 40 ms | All |
| H-11 | Step change | Medium, then medium, 120 ms apart | Interval step change, split alert |

Haptics follow one setting, on by default. They are never used for an error and never repeat without a touch, except H-07.

## 5. Sound

Off by default. Three sounds only, each under 600 ms and under 30 KB, played at 60% of media volume and never when the phone is silent: `reveal` at 1,250 ms of M-01, `goal` with M-06, `seal` at the press of M-17. If no sound files are in the repository, the setting row stays hidden.

## 6. Gestures

| ID | Gesture | Parameter |
| --- | --- | --- |
| G-01 | Tap | Movement under 10 points and release within 450 ms. Acts on release |
| G-02 | Long press | 450 ms without moving 10 points. On Today it enters edit mode (FLOWS B9) |
| G-03 | Day swipe | Horizontal pan on the dial or day strip. Starts after 12 points with an angle under 30° from horizontal. Changes day when distance passes 25% of the width or velocity passes 500 points a second. Cannot pass today or the first day with data: it rubber-bands by G-12 |
| G-04 | Vertical scroll wins | A pan steeper than 30° from horizontal belongs to the scroll view |
| G-05 | Pull to sync | Only at scroll position 0. Triggers at 64 points of pull. Visual travel stops at 96 |
| G-06 | Sheet drag | The grabber and the sheet body when its content is at the top. Closes when dragged 25% of its height or flung faster than 800 points a second downward. Else returns to the nearest snap |
| G-07 | Back | System back, or a pan from the left 24 points of the screen. Completes past 35% of the width or 500 points a second |
| G-08 | Chart scrub | Hold 120 ms on the chart, then the pan belongs to the chart and scrolling is locked until release |
| G-09 | Reorder | Drag starts on the handle after 250 ms. Auto-scrolls when the finger is within 64 points of the top or bottom edge |
| G-10 | Seal turn | Pan rotates up to 6° a side. A fling faster than 600 points a second flips it |
| G-11 | Pinch | Year ribbon only. Scale under 0.7 goes out one level, over 1.4 goes in one |
| G-12 | Rubber band | Past a limit, travel = distance × 0.55, then returns with `spring.settle` |
| G-13 | Double tap, shake | Not used anywhere |
| G-14 | Accidental touch | A control ignores a second tap for 300 ms after it acts. A destructive action always needs a second, separate confirmation |

## 7. Performance budgets

| ID | Measure | Budget | How to check |
| --- | --- | --- | --- |
| PF-01 | Frames during M-01 | No more than 1% slow frames on a mid-range Android phone or the emulator with hardware graphics | `adb shell dumpsys gfxinfo app.ojas.mobile reset`, play the reveal from `/dev/motion`, then `adb shell dumpsys gfxinfo app.ojas.mobile` and read "Janky frames" |
| PF-02 | Hero canvas draw | Under 4 ms a frame | Skia's frame timing in the dev overlay |
| PF-03 | Cold start to the dial's final state | Under 2,000 ms from stored data, before any network call | A timestamp at process start and one at the first full Today frame, written to the dev log |
| PF-04 | Tap to first frame of a detail | Under 100 ms | The same log |
| PF-05 | Scroll on Today with 12 blocks | No slow frames in a 5-second fling | As PF-01 |
| PF-06 | A day's score computation | Under 50 ms for one day, under 5 s for 180 days | A Vitest benchmark in the engine |
| PF-07 | One full sync of a day's data | Under 8 s on a good connection | The sync log |
| PF-08 | Database queries on Today | Each under 16 ms. Every query used by a screen has an index for its filter | A test that fails on a query without an index in its plan |
| PF-09 | Memory | Under 250 MB while Today is open with the seal shader loaded once | Android Studio profiler, recorded at the Phase 5 gate |
| PF-10 | App size | Under 40 MB before any model download | The build output |
| PF-11 | Tick a set in a live session | Next frame within 100 ms. Draft written within 50 ms | The dev log |
| PF-12 | Food search over stored foods | Results within 150 ms with 5,000 foods stored | A test with a seeded table |
| PF-13 | A live seal at 240 points | Under 3 ms a frame. The seal grid shows pre-drawn images (SH-06) | Skia's frame timing on the seal detail screen |

## 8. What must never happen

- Two celebrations at once, or more than two in one app open.
- An animation that waits on the network.
- An animation the user cannot stop with a tap or a back gesture.
- A layout shift while a number counts.
- Motion on a screen nobody touched, other than a value that just changed.
- A celebration on a paused day or in quiet mode.
