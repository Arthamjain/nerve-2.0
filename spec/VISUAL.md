# Look, light and motion

This file is the result of a full check of the colours, the depth and every animation, done on 29 November 2026 for version 6. It says what makes Ojas recognisable, gives the measurements behind the palette, specifies the light and the three shaders, and lists what the motion check found. Exact values live in `PARAMS_DESIGN.md`, `PARAMS_MOTION.md`, `packages/tokens/horizon.json` and `packages/tokens/shaders/`. If this file and those differ, those win.

## 1. What the other apps do

Read from their own design pages on 29 November 2026 (sources in `RESEARCH.md` section 7).

| | Whoop | Apple Fitness | Bevel | Ojas |
| --- | --- | --- | --- | --- |
| Ground | Black, with a dark blue-grey gradient (`#283339` to `#101518`) | Rings always on black | Dark dashboards. The home background changes with the weather | True black. No background gradient |
| Colour | Recovery in traffic-light green `#16EC06`, yellow `#FFDE00`, red `#FF0026`. A blue for recovery data, a grey-blue for sleep | Three fixed ring colours: red, green, blue. Apple forbids changing them | A colour for each score | Six colours in three families. A steady day has no colour |
| Type | Proxima Nova. Headlines bold, all caps, 10% letter spacing | San Francisco, rounded for numbers | A rounded sans | Khand numerals standing on a line, Hind for text, sentence case |
| Hero shape | Circular dials, one per score | Three concentric rings | Score rings and cards | One horizon: day above, night below |
| Depth | Flat | Awards are 3D objects you can turn | Soft gradients | One light. Arcs are lit tubes. Seals are struck metal that turns with the phone |
| Motion | Dials fill | Responds at once, can be redirected mid-move, keeps its momentum | Fills and counts | A once-a-day reveal, then motion only where a value changed or a finger moved |

The lesson from all three: each owns one shape and a small set of colours, and never spends them on anything else. Ojas does the same with its own.

## 2. Eight things that make a screen Ojas

A screen that lacks the first two, or breaks any of the rest, is not finished.

| ID | Signature | Rule |
| --- | --- | --- |
| SG-01 | One line | The horizon hairline sits under every hero: the dial, the Horizon bar, Breathe, the workout countdown. Chart baselines are the same line in a smaller room |
| SG-02 | Numbers stand on the line | Hero numerals are Khand, in fixed digit slots, with their baseline on the horizon |
| SG-03 | A sun and a moon | The amber disc on the day arc and the violet disc on the night arc are the only two things that glow |
| SG-04 | Three families | Amber and warm white for the day. Violet for the night. Mint, neutral and rose for the body. Nothing else has a hue |
| SG-05 | One warm colour | On a normal day amber is the only warm colour on the screen. Rose appears on a low day and nowhere else |
| SG-06 | One light | Light comes from the upper left. It shades the arcs and the seals, and it moves when the phone moves |
| SG-07 | The reveal | Once a day the dial assembles in 2.3 seconds. Every other open is a plain fade |
| SG-08 | The press | A seal is struck once, with ink spreading from its centre and one heavy haptic. It never replays |

## 3. Colour, measured

### 3.1 What the check found in the old palette

Distances are OKLab ΔE × 100. Under 10, two colours are hard to tell apart at a glance. Colour-blind views use the Machado 2009 simulation at full severity.

| Finding | Number | Why it mattered |
| --- | --- | --- |
| `ready.steady` blue sat beside Whoop's Recovery Blue | 1.5 apart | The steady numeral looked like Whoop's |
| `ready.high` and `ready.low` merged for people with deuteranopia | 5.2 apart | Day underlines and calendar marks use the band colour with no word beside it |
| `zone` and `hours` merged for the same people | 4.9 apart | Two pillars side by side |
| `load` and `burn` were near twins for everyone | 8.4 apart | The day arc and the Burn pillar share a screen |
| Eight hues, four of them warm | Seven pairs under 10 | No colour could mean one thing |

### 3.2 The palette now

Eight colour tokens stay, so no code or flow changes. Six colours fill them.

| Token | Dark | L | C | Hue | On black | Light | On white |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `load` | `#F6A821` | 0.79 | 0.16 | 74° | 10.5 | `#A86300` | 4.7 |
| `sleep` | `#A7A1FF` | 0.75 | 0.13 | 286° | 9.2 | `#5B50D6` | 5.9 |
| `ready.high` | `#52DB9C` | 0.80 | 0.15 | 160° | 12.0 | `#048E5C` | 4.2 |
| `ready.steady` | `#F5F5FA` | 0.97 | 0.01 | none | 19.3 | `#14132B` | 18.1 |
| `ready.low` | `#E75E70` | 0.66 | 0.17 | 15° | 6.2 | `#900D30` | 9.2 |
| `burn`, `zone`, `hours` | `#F1DDA5` | 0.90 | 0.08 | 91° | 15.6 | `#694E00` | 7.8 |

L, C and hue are OKLCH. The last columns are contrast ratios.

| Check | Normal | Protanopia | Deuteranopia | Tritanopia |
| --- | --- | --- | --- | --- |
| Closest two of the Readiness trio, dark | 23.0 | 15.0 | 12.9 | 22.1 |
| Closest two of the Readiness trio, light | 27.6 | 14.4 | 13.9 | 30.9 |
| `load` against `sleep`, dark | 28.5 | 27.8 | 29.1 | 17.4 |
| Nearest Whoop colour to any Ojas colour | 9.3 | | | |

`scripts/check-contrast.mjs` runs these checks on every `npm run check` and fails under 10.

### 3.3 Why these six

- **Low is the darkest of the trio.** Rose at L 0.66 sits below mint at 0.80 and neutral at 0.97. So the three differ in lightness, which survives every kind of colour blindness, and a low day is the quietest colour on the screen, never the loudest.
- **Steady is neutral.** Most days are steady. A numeral in plain white says "nothing to report" and lets mint and rose mean something when they appear.
- **The daily three share one warm white.** Burn, Zone and Hours are told apart by place and label, which is how they were always read. One colour makes them one family: the day's ground under the amber sun.
- **Zones are amber at five strengths.** Effort is one thing getting stronger, so it is one colour getting stronger.
- **Stress has no hue.** It is an estimate, and grey says so.

### 3.4 Rules of use

| ID | Rule |
| --- | --- |
| VC-01 | A data colour fills only a measurement of its own family (CL-12) |
| VC-02 | At most three data colours carry fill on one screen (CL-19) |
| VC-03 | Tracks take 16% of the colour that fills them (CL-15). A grey track under a coloured fill is a defect |
| VC-04 | Text is `text.high`, `text.mid` or `text.low`. A number takes its family colour only as a hero numeral, a Display value or a Stat value |
| VC-05 | No colour changes to say "over". Passing a goal or a limit keeps the fill as it was |
| VC-06 | A colour moves between values in OKLab, so mint to rose never passes through grey-brown (M-48) |
| VC-07 | Every token pair that text sits on passes `check-contrast.mjs`. A new colour is added by adding it to that script first |

## 4. Depth and light

Ojas has no shadows, no glass and no blur behind panels. Its depth is one light, used in four places.

| Where | What the light does | How |
| --- | --- | --- |
| The two arcs | Each lit arc is a round tube: brighter along its outer edge, brighter toward its tip, with a soft gleam where the light falls | `arc.sksl` on the stroke's paint |
| The sun and moon | A soft glow behind each disc | A blurred disc, CL-16. No shader |
| Pillars | A capsule: its colour at 88% along both edges, 100% down the centre | A horizontal linear gradient. No shader |
| Seals | A struck medallion with a scalloped rim, a raised ring, a matte field and a polished relief | `seal.sksl` |
| The sky above the line | A faint wash of the band colour | `skywash.sksl` |

Cards, sheets, buttons, text and charts stay flat.

### 4.1 The light

| ID | Parameter | Value |
| --- | --- | --- |
| LT-01 | Key light direction | (−0.45, −0.60, 0.66): from the upper left, toward the viewer. The same vector in every shader |
| LT-02 | Rim light direction | (0.6, 0.5, 0.3), seals only, strength 0.22 |
| LT-03 | Arc gleam at rest | Centre of the gleam at (−0.55, −0.80 × up) × radius from the arc's centre. Strength 0.18 |
| LT-04 | Light follows the hand | Device roll and pitch, each limited to ±20°, move the arc gleam by up to 0.25 × radius and tilt a viewed seal by up to 6° (0.105 rad). Smoothed with `spring.settle` |
| LT-05 | Sensor | Reanimated's animated sensor for device rotation, read on the UI thread, at the display's rate, only while the dial or a seal is on screen. VERIFY the call against the installed version |
| LT-06 | Reduced motion, or no sensor | The light stays at LT-03 and seals stay flat to the screen. Nothing else changes |
| LT-07 | Idle | With the phone still, nothing redraws. The light is input, like a finger |

### 4.2 The three shaders

They ship in `packages/tokens/shaders/` and are loaded as text. All three were compiled with Skia's own SkSL compiler (build m144) and rendered before this file was written. Images 17 and 18 are those renders.

**`skywash.sksl`**, drawn as a fill over the dial canvas.

| Uniform | Type | Value |
| --- | --- | --- |
| `center` | float2, px | The dial centre on the horizon line |
| `radius` | float, px | 0.42 × the dial's side |
| `horizonY` | float, px | The horizon's y. Nothing is drawn below it |
| `color` | float3 | The band colour as sRGB 0 to 1 |
| `strength` | float | 0.14 at rest. M-01 animates it from 0. M-48 cross-fades `color` |

It adds half a level of noise where it draws, so the glow does not band on an OLED screen.

**`arc.sksl`**, set as the shader of the paint that strokes a lit arc.

| Uniform | Type | Value |
| --- | --- | --- |
| `center` | float2, px | Centre of the arc's circle |
| `radius` | float, px | Radius of the centre line |
| `width` | float, px | Stroke width: 14 for the day arc, 10 for the night arc, at 390 wide |
| `color` | float3 | `load` or `sleep` |
| `up` | float | 1 for the day arc, −1 for the night arc |
| `lit` | float | Share of the half circle that is lit, 0 to 1. The same shared value that trims the path |
| `light` | float2, px | LT-03, moved by LT-04 |
| `gleam` | float | 0.18 |

**`seal.sksl`**, drawn as a fill on a square canvas.

| Uniform | Type | Value |
| --- | --- | --- |
| `size` | float2, px | The canvas size |
| `tilt` | float2, rad | x turns about the vertical axis, y about the horizontal. ±0.105 while viewing. A drag may take it to ±1.57, where the flip happens (M-18) |
| `tint` | float3 | The seal's family colour: `load`, `sleep`, `ready.high` or `burn` |
| `ink` | float | 0 is a blank disc, 1 is fully struck. M-17 animates 0 to 1 in 320 ms |
| `points` | float | 28 |
| `motif` | shader | The seal's motif drawn in white on the same square and blurred by 1.5% of the side. Its alpha is the relief height |

The profile: an outer bevel up to the rim, a raised ring from 0.80 to the edge, a field recessed inside 0.80, and the motif standing 0.35 above the field. The field has a fine grain and a wide, dull highlight. The motif is smooth with a tight highlight. When tilted, the disc's wall shows on the far side at 6% of the diameter.

### 4.3 Rules for the shaders

| ID | Rule |
| --- | --- |
| SH-01 | Use the three files as they are. A change to one needs a new reference render saved beside images 17 and 18 and a line in `docs/DEVIATIONS.md` |
| SH-02 | A test compiles each file with `Skia.RuntimeEffect.Make` and fails if it returns null |
| SH-03 | If a device cannot compile a shader: the sky wash becomes a radial gradient with the same colour and strength, an arc becomes its flat colour, and a seal becomes a flat disc in its tint with the motif in `ground`. Each fallback is a prop on the component, shown on `/dev/kit` |
| SH-04 | Uniforms are driven by shared values on the UI thread. No uniform passes through React state |
| SH-05 | Budgets: the dial with both arcs and the wash under 4 ms a frame (PF-02). A 240-point seal under 3 ms. If either fails on the test phone, turn off LT-04 first, then the grain in the seal, and record it |
| SH-06 | The seal grid draws each seal once into an image and shows the image. Only the seal detail screen runs the shader live |

## 5. What the motion check found

### 5.1 The springs and curves, measured

Simulated at 2,000 steps a second from rest to a target of 1.

| Token | Damping ratio | Overshoot | Within 0.5% after |
| --- | --- | --- | --- |
| `spring.settle` (1, 180, 22) | 0.82 | 1.1% | 529 ms |
| `spring.pop` (1, 260, 14) | 0.43 | 21.9% | 728 ms |

| Curve | Progress at 25% of the time | At 50% | At 75% |
| --- | --- | --- | --- |
| `ease.rise` | 83% | 97% | 100% |
| `ease.set` | 0% | 3% | 17% |
| `ease.glide` | 7% | 50% | 93% |

What follows from the numbers:

- `spring.settle` barely overshoots, so it is right for sheets, drags and anything the finger just let go of. `spring.pop` overshoots by a fifth, so it is used only for the two goal moments, on a change of 8% or less.
- `ease.rise` does most of its travel in the first quarter. An arc sweep with it is quick off the mark and long in the landing, which is the feel the reveal wants. A test asserts 83% at 25% of the duration, within 2 points, so a wrong curve cannot pass as the right one.
- In the reveal the numeral's rise uses `spring.settle` and is at rest about 530 ms after it starts, well before its count ends at 1,250 ms. That is intended: the number lands first, then finishes counting in place.

### 5.2 Gaps found and filled

The 36 sheets covered values, charts, sheets and celebrations. Fourteen moments had no sheet, so a builder would have had to invent them. They are now M-37 to M-50 in `PARAMS_MOTION.md`:

cold start, onboarding steps, entering and leaving Edit Today, adding and removing a block, the day strip's moving highlight, a chart changing range, a skeleton handing over to content, a banner arriving, the workout countdown, a seal opening from the grid, numbers hiding and returning, the band colour changing after a sync, the light following the hand, and the calendar changing month.

### 5.3 No screen is static

Every screen has three kinds of motion: how it arrives, how it answers a touch, and how it shows a value that changed. A screen missing one of the three is not finished.

| Screens | Arrives | Answers a touch | Shows a change |
| --- | --- | --- | --- |
| Today (SC-02) | M-37, then M-01 once a day or M-02 | M-04, M-05, M-19, M-24, M-28, M-41 | M-03, M-06 to M-08, M-48 |
| Edit Today (SC-03) | M-39 | M-21, M-40, M-20 | M-23 |
| Score details (SC-04 to SC-10, SC-13, SC-31) | M-09, then M-11, M-13, M-14 | M-12, M-15, M-10, M-42 | M-03, M-30 |
| Move, calendar, workouts (SC-12, SC-15, SC-18, SC-19) | M-16, M-11 | M-50, M-09, M-12 | M-03 |
| Day goals (SC-14) | M-09, M-11 | M-12, M-20 | M-06, M-07 |
| Start and structured workouts (SC-16, SC-40) | M-45 | M-19, M-34 | M-35, M-30 |
| Strength (SC-17, SC-36 to SC-39) | M-09 | M-33, M-36, M-21 | M-26, M-30 |
| Seals (SC-22) | M-16, M-46 | M-18, M-49 | M-17 |
| Food, timeline, labs, glucose (SC-32 to SC-35, SC-41, SC-42) | M-09 or M-15, M-14 | M-32, M-19 | M-03, M-31 |
| You, trends, week, year (SC-20, SC-21, SC-24 to SC-28) | M-16, M-11 | M-29, M-42, M-12 | M-30 |
| Onboarding (SC-01) | M-38 | M-19, M-20 | M-30 |
| Settings (SC-29, SC-43, SC-44) | M-09 | M-20, M-19 | M-44, M-47 |
| Any screen | M-43 when data arrives | M-19 | M-44, M-23 |

### 5.4 What stays still on purpose

Cards do not float, tilt or cast shadows. Lists do not stagger in on every visit, only the first time a detail opens. Nothing pulses to ask for attention. Nothing moves while the phone is still and no value has changed. This restraint is why the reveal, the goal moment and the seal press are felt.

## 6. Your brief, line by line

Each thing you asked for across this project, where it is met, and how it is checked.

| You asked for | Where it is met | Check |
| --- | --- | --- |
| "The UI and animation should be the best and make it most unique" | Section 2, the eight signatures. Fifty motion sheets | The review in section 7 |
| "Use a proper design language" | Horizon: SPEC 9, `PARAMS_DESIGN.md`, `horizon.json` | `lint-tokens.mjs` fails on any value outside the tokens |
| "Data like Whoop: how it is given and extracted" | SPEC 3, 7 and 8. Baselines, a target for the day, an Explain sheet on every score | QA-04, QA-08 |
| "Apple UI: how it changes, how the 3D renders, how the app is so fluid" | MB-01 to MB-09, G-01 to G-14, section 4 here, M-17, M-18, M-46, M-49 | PF-01 to PF-13, images 17 and 18, `/dev/motion` |
| "It should not look like a static app" | Section 5.3 | Each screen task lists its three kinds of motion |
| "Every action has a purpose" and "a flowchart for every action, with what happens if it fails" | `PSYCHOLOGY.md` purpose maps. 94 flows | `check-flows.mjs`, the flow coverage test |
| "For every medal, where it goes. The storage. No hallucinations" | FLOWS F1 to F3, `seal_award`, D-07 | INV-12, QA-08 |
| "Push the user to do something better every day" | The loop, Today's one, Momentum, adaptive targets | QA-01, QA-02 |
| "No AI elements, except models you can download" | CLAUDE.md Never list. FLOWS H8. SPEC 17.0 | `lint-strings.mjs`, the reviewer |
| "It should look like it took years to code" | PROMPTS craft bar. Six states on every screen. The pre-mortem | QA section 3 and 4 |
| "All the info I want on the home page, with options to edit" and "memory so the edit stays" | SPEC 8.6, 44 tiles, FLOWS B9 and H10 | QA-10 |
| "Make it in black" | `ground` is `#000000`. Black is the default theme (D-17) | Image 01 |
| "The font looks like AI. Change it" | Khand and Hind (SPEC 9.3) | `/dev/type` |
| "Research papers, to make the findings most accurate" | SPEC 15, `RESEARCH.md`, the VERIFY lists | T-024's reference check |
| "Multiple strong personas" | `PANEL.md`: 23 lenses and R-01 to R-36. `QA.md`: ten people | The acceptance scripts |
| "Everything Bevel, Whoop and Apple Fitness have" | SPEC 17.1 parity tables | The Phase 5B gate |
| "No bug at the end, no clarification needed" | `00_START.md` section 4, 211 test vectors, 18 invariants, 48 edge cases | `npm run check` |
| "For everyone who wants to become a professional in any field" | `00_START.md` section 1, Big day, Focus, the one-minute promise | QA-01, QA-09 |
| "Check the animations and the 3D renders. Colours that make a point" | This file | `check-contrast.mjs`, SH-02, the measurements above |

## 7. Reviewing a finished screen

Ten questions. A "no" is a defect.

1. Is the horizon line, or a baseline that stands for it, on the screen?
2. Do hero numerals stand on that line in Khand?
3. Is every filled colour from the right family, and are there three or fewer?
4. Is every track tinted with the colour that fills it?
5. Is amber the only warm colour, unless this is a low day?
6. Does the screen arrive, answer and update with the sheets listed for it in 5.3?
7. Can every motion be stopped by a touch, and does it start from where things are?
8. With the phone still and nothing changing, is the screen still?
9. With reduced motion on, is every value still readable and every state still reachable?
10. Does anything glow, cast a shadow or use a gradient outside CL-16 and CL-17?
