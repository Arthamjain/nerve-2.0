# Design parameters

Every size here is in points on a 390 × 844 reference frame (dp on Android). Values also live in `packages/tokens/horizon.json`, which the code reads. If this file and the JSON differ, the JSON is wrong: fix it to match this file. The images in `spec/screens` show intent. Where an image and a parameter differ, the parameter wins.

## 1. Frame and layout

| ID | Parameter | Value |
| --- | --- | --- |
| L-01 | Reference frame | 390 × 844. Layout is fluid in width, fixed in type size |
| L-02 | Screen margin | 20 left and right. Content width = screen width − 40 |
| L-03 | Spacing scale | 4, 8, 12, 16, 20, 24, 32, 48. No other gap is allowed |
| L-04 | Gap between blocks on a screen | 12. Between sections with a section label: 24 above the label, 8 below |
| L-05 | Card | Radius 20, fill `surface.1`, padding 16, no border, no shadow |
| L-06 | Control | Radius 12. Height 48. One primary button per screen |
| L-07 | Chip | Height 28, radius 14, horizontal padding 12, Label style |
| L-08 | Touch target | At least 48 × 48. Use hit slop where the drawing is smaller |
| L-09 | Hairline | 1 point, colour `line` |
| L-10 | Status bar | Translucent, light icons on black. First content starts at top inset + 8 |
| L-11 | Today header | Height 48. Date in Title style at the left margin. Freshness chip at the right margin |
| L-12 | Detail header | Height 56. Back chevron 24 inside a 48 target, 8 from the left edge. Title in Title style 56 from the left. Optional subtitle right-aligned, Label, `text.mid` |
| L-13 | Tab bar | Height 64 plus the bottom inset. Fill `surface.1`, top hairline. Five equal slots: Today, Body, add, Move, You |
| L-14 | Tab item | Icon 24, centre 22 below the bar top. Label Micro, baseline 50 below the bar top. Active `text.high` with weight 600, inactive `text.low` |
| L-15 | Add button | Circle 48 in the centre slot, fill `text.high`, plus glyph 18 with a 2.5 stroke in `ground` |
| L-16 | Scroll padding | Bottom padding = tab bar height + 24 |
| L-17 | Sheet | Top corners radius 24. Grabber 36 × 4, radius 2, `text.low`, 8 from the top. Scrim black at 40%. Snap points at 50% and 90% of screen height |
| L-18 | Two-column grid | Gap 12. Column width = (screen width − 52) / 2, which is 169 at 390 |
| L-19 | List row | Minimum height 56. Dividers inset 16 |
| L-20 | Wide screens | Content column at most 560, centred. Dial at most 420 |
| L-21 | Orientation | Portrait only |
| L-22 | Large text | Follows the system setting to 200%. Above 130% the tile grid becomes one column and the Compact dial stacks its numbers under the dial. Hero and Score numerals stop growing at 130% |

## 2. Colour

The fifteen tokens and their values are in SPEC 9.2. Version 6 rebuilt the data colours as six colours in three families. `VISUAL.md` section 3 has the measurements behind them. These rules add what the table leaves open.

| ID | Rule |
| --- | --- |
| CL-01 | Text, icons, surfaces and controls use only `ground`, `surface.1`, `surface.2`, `line` and the three text tokens. A data colour appears only on a measurement |
| CL-02 | Primary button: fill `text.high`, label `ground`. Secondary: fill `surface.1`, label `text.high`. Text button: no fill, label `text.high` |
| CL-03 | Pressed state: scale 0.97 and fill one surface step up (`surface.1` to `surface.2`). No colour flash |
| CL-04 | Disabled: 40% opacity. Never a different colour |
| CL-05 | Chart area above the baseline: the metric colour at 24%. Below: `text.low` at 24%. Typical range band: `text.low` at 12% |
| CL-06 | Bars above the baseline: the metric colour at 100%. Below: `text.low` at 75%. Today's bar: `text.high` |
| CL-07 | A contributor that lowers Readiness draws in `text.low`. One that raises it draws in `ready.high`. `ready.low` is used on the Readiness numeral, its chip dot and its day underline, and nowhere else. A steady day's numeral, dot and underline are `ready.steady`, which is neutral |
| CL-08 | Sleep stages: awake `text.low` at 60%, light `sleep` at 45%, REM `sleep` at 70%, deep `sleep` at 100% |
| CL-09 | Heart rate zones are one colour at five strengths: `load` at 28, 44, 62, 80 and 100% for Z1 to Z5. As bands behind a chart: `load` at 5, 8, 11, 14 and 17% |
| CL-10 | Stress levels carry no hue: low `text.low` at 50%, medium `text.mid`, high `text.high` |
| CL-11 | Edit mode buttons are neutral. Remove: a 22 circle filled `text.high` with a minus in `ground`. Add: a 22 circle outlined `text.mid` with a plus |
| CL-12 | Colour names a family, never a single metric. Day: `load` for Load and zones, `burn`, `zone`, `hours` (one shared value) for the daily three. Night: `sleep`. Body: the three `ready` tokens. Position and words say which number it is |
| CL-13 | Destructive confirmation: the confirm label is `text.high` like any other. The words carry the weight, not a colour |
| CL-14 | Focus ring for keyboard and switch access: 2 points, `text.high`, offset 2 |
| CL-15 | Tracks are tinted, never grey: the colour of what fills them at 16% over the ground (`alpha.trackTint`). Day arc track from `load`, night arc track from `sleep`, pillar tracks from `burn`. Tracks of neutral bars stay `surface.2` |
| CL-16 | The sun and the moon glow: a blurred disc of their colour at 35% behind them, blur 12, radius 17 and 12 (`light.*` tokens). Nothing else glows |
| CL-17 | Gradients allowed, and only these: the sky wash, the light on the two arcs (`arc.sksl`), a pillar's edge shading (its colour at 88% at both edges, 100% in the centre), and the seal. No gradient on a card, a button or text |
| CL-18 | Amber is the only warm colour on a normal day. `ready.low` is the second, and it appears on a low day only |
| CL-19 | At most three data colours carry fill on one screen, beside the neutral ones |

## 3. Type

Roles and sizes are in SPEC 9.3. Additions:

| ID | Rule |
| --- | --- |
| TY-01 | One more role: **Stat small**, Khand 600, 24 / 26. Used in the slim Daily three card and the Horizon bar |
| TY-02 | Khand sets only numerals, screen titles, dates and verdict words. Everything else is Hind |
| TY-03 | A changing number is drawn digit by digit in fixed slots: 0.47 em wide in Khand, 0.56 em in Hind. Separators and units sit outside the slots |
| TY-04 | A unit follows its number at 60% of the numeral's size, Hind 500, `text.mid`, with a 4-point gap. Stat 28 takes a 17-point unit |
| TY-05 | Sentence case. No all-caps. No letter spacing changes. No italics |
| TY-06 | Text lines never run past 36 characters in a card at 100% text size without wrapping to a second line. Truncate nothing that carries a number |
| TY-07 | Hindi uses the same roles. Line height grows by 2 points in Body and Label to clear the head line and matras |

## 4. Components

Each row gives geometry at 390, states and what a screen reader says. `testID` is the component ID in lower case, for example `c-01`.

| ID | Component | Geometry | States | Screen reader |
| --- | --- | --- | --- | --- |
| C-01 | Horizon dial, Full | Square canvas, side S = width − 40. Horizon hairline at 0.56 S, running 8 past each side. Day arc: half circle above, radius 0.42 S, stroke 14, its ends 11 above the line, on a track tinted by CL-15 and lit by `arc.sksl`. Sun: 18 disc with a 3-point `ground` ring and the glow of CL-16. Target bracket: stroke 4, radius 0.42 S + 13, `text.mid`, round caps. Night arc: half circle below, radius 0.30 S, stroke 10, ends 9 below the line. Moon: 12 disc with a 2.5 ring. Numeral: Score, centred, its baseline 2 above the centre of the line, so the digits rest on the line without covering it. Band line: Label, `text.mid`, centred 34 below the line. Load block top left: label, value in Display in `load`, target in Label. Sleep block bottom right, right-aligned: label, value in Stat in `sleep`, percent in Label | Ready. Calibrating: numeral is a dash, band line reads "3 of 7 nights". Quiet mode: numeral hidden, guidance line in its place. Big day: same as quiet | "Readiness 76, high. Load 8.2 of 21, target 11 to 14. Sleep 7 hours, 88 percent of need." |
| C-02 | Horizon dial, Compact | The dial at half scale (175 square) at the left margin with no text. Right column from x = 214 to the right margin: three rows 52 apart. Each row: label left and a note right, both Label. Under them the value in Stat, in its colour. Hairline between rows. Block height 176 | As C-01 | As C-01 |
| C-03 | Horizon bar | Height 56, pinned below the status bar, fill `ground`. Hairline 40 below its top. Three Stat small numerals standing on the line: Load left, Readiness centre, Sleep right, each in its colour | Shown when the dial has scrolled out. Hidden in quiet mode numbers, shows the line only | "Readiness 76. Load 8.2. Sleep 7 hours." |
| C-04 | Day strip | Seven cells, each (width − 40) / 7 wide and 62 tall. Weekday letter Micro at 17. Date Hind 14 at 33. Compact pillars 5 × 14 with a 3.5 gap at 38. Underline 22 × 2.5 at 56 in that day's band colour | Selected: cell fill `surface.1`, radius 14, text in `text.high` at weight 600. No score: no underline. Paused: pause glyph in place of pillars. Future: not drawn | "Thursday 26. Readiness low. Two of three goals met." |
| C-05 | Freshness chip | Height 24, radius 12, fill `surface.1`. Clock glyph 10, text Label in `text.mid` | Fresh: "Synced 12:58 pm". Stale: "Last data 9:14 am". Syncing: the text is "Syncing". Offline: "Offline" | The text, then "Double tap to sync" |
| C-06 | Daily three, full card | Card 150 tall. Three columns. Pillar 28 × 96, fully round, track `surface.2`, top 27 below the card top. Beside each: label (Label, `text.low`), value (Display, `text.high`), target line (Label, `text.mid`) | Under target: fill height = value / target. Met: fill full. Past 100%: full, with a second fill at 60% opacity rising again and a "2×" mark in Micro. Paused: fill `text.low` at 40% and the word "Paused". Partial data: the word "partial" after the target. By pace: the words "counted by pace" under Zone | "Burn 412 of 520 kilocalories, 79 percent." for each |
| C-07 | Daily three, slim card | Card 70 tall. Pillars 14 × 46. Value in Stat small. Target in Micro | As C-06 | As C-06 |
| C-08 | Compact pillars | Three capsules 5 × 14 on the day strip, 6 × 20 in calendar cells and widgets. Minimum fill height equals the width | Met: full | Part of the parent's sentence |
| C-09 | Today's one | Card 78 tall. "Today's one" in Label, `text.low`. The action in Body at weight 500. One reason line in Label, `text.mid`. A 22 circle at the right, stroke 2 in `line`, inside a 48 target | Proposed: a row of three text buttons under the reason: Accept, Swap, Not today. Accepted: circle empty. Done: circle filled `text.high` with a check in `ground`. Skipped: one line, "Nothing planned today", in `text.low`. Recovery day: same card, recovery wording | "Today's one. Walk briskly for 8 minutes after lunch. Not done." |
| C-10 | Tonight | Card 78 tall, plus 28 for each Tonight line. Left: label and the bedtime in Stat. Right: "Need 8 h 05 min" in Label. Under the bedtime: "in 3 h 20 min", Label, `text.mid`, updated each minute | Before 6 pm: shows last night's plan time and the word "tonight". Past bedtime: "It is past your bedtime" in `text.mid`, no colour. No plan: "Bedtime appears after a few nights" | "Tonight. Bed by 11:15 pm. Need 8 hours 5 minutes." |
| C-11 | Metric tile | 169 × 84, radius 20, padding 16. Label top left (Label, `text.low`). Value in Stat with its unit. Usual line in Micro at the bottom. Sparkline 52 × 22 at the right, stroke 1.8 in the metric colour, ending in a 2.4 dot. Direction glyph 12 at the top right in `text.mid` | No data: an en dash for the value and the reason in Micro. Quiet mode: value hidden for Readiness and sleep tiles. Edit mode: drawn as a chip | "Heart rate variability 55 milliseconds. Usual 48. Rising over 7 days." |
| C-12 | Contributor row | Height 52. Name in Body. "Usual 48 ms" in Micro beneath. Value in Heading, right-aligned at 55% of the width. Track from 62% to 97% of the width, 4 tall, `surface.2`, with a 1 × 12 centre tick in `text.mid`. Fill grows from the centre: length = min(1, absolute z / 3) × half the track | Raises Readiness: fill right in `ready.high`. Lowers it: fill left in `text.low`. Missing: the value is an en dash and the row says "not recorded last night" | "Heart rate variability 40 milliseconds, usual 48, lowered your Readiness." |
| C-13 | Baseline chart | Height 140. Baseline hairline 1.2 in `text.mid` at the usual value, labelled at the right in Label: "Line = your usual, 58". Bars: width = plot width / count − 3, radius 2. Colours CL-05 and CL-06 | Scrubbing: a 1-point hairline in `text.high` follows the finger and a readout chip sits above the plot. Not enough days: draws what exists and says how many more are needed | "Readiness, last 30 days. Today 76. Usual 58. 19 days above usual." |
| C-14 | Night strip | Height 110. Horizon hairline at the top. Each stage hangs from the line: awake 22 deep, light 44, REM 66, deep 88. Colours CL-08. Start and end times in Micro under the ends. A nap is a separate block 8 to the right | Edited: a small "edited" mark in Micro | "Asleep 11:10 pm to 6:38 am. Deep 1 hour 45. REM 1 hour 34. Light 3 hours 41. Awake 22 minutes." |
| C-15 | Heart rate day chart | Height 200. Zone bands behind at 8%. Line 1.6 in `text.high`. Ends at the newest reading with a dashed vertical in `text.mid` and its time. Workouts are 4-tall bars under the axis in `load`. Axis labels in Micro: 6 am, 10, 2 pm, 6, 10 | Gap in data: the line breaks. No hours are drawn past the newest reading | "Heart rate today, 6 am to 1:15 pm. Highest 172 during a run at 7:10 am." |
| C-16 | Zone bars | Five rows 26 apart. Label Z1 to Z5 in Label. Track 8 tall, radius 4, `surface.2`. Fill by CL-09. Minutes at the right in Label | Zero: track only | "Zone 2, 7 minutes." per row |
| C-17 | Hourly bars | 24 columns, plot height 80. An empty hour is a 4-tall stub in `surface.2`. Fill in the goal colour | Future hours: not drawn | "Zone minutes by hour. Most in the 7 am hour, 14 minutes." |
| C-18 | Odometer | Each digit in its own slot (TY-03). A changed digit rolls one line height. Unchanged digits stay still | Reduced motion: cross-fade 150 ms | The final value only, once |
| C-19 | Explain sheet | Sheet at 90%. In order: score and band, inputs table (name, today, usual, effect), the formula in words, the accuracy line, sources, engine version and data time | Calibrating: says what is missing | Reads in that order |
| C-20 | Seal | Grid cell 96 × 132: medallion 72, name in Label on up to two lines, detail in Micro. Detail view: medallion 240 | Earned. New for 7 days: the word "New" above the name. Locked: a dashed circle, stroke 1.5 in `line`, dash 4 gap 4, with progress such as "18 of 30" | "First light. Earned 28 November 2026. Readiness 67 or more on seven mornings." |
| C-21 | Calendar cell | (width − 40) / 7 wide, 56 tall. Date in Label. Compact pillars 6 × 20. Band underline. Day mark: sun glyph 8, top right. Note: a 4 dot, bottom centre. Big day: a 1-point ring around the date | Today: date in `text.high` at weight 600. Paused: pause glyph. No data: date only | "26 November. Low. Day note: exam." |
| C-22 | Workout row | Card 72 tall. A 40 circle in `surface.2` with the type glyph. Title in Heading. Details in Label. Right: Load in Stat in `load`, with "Load" in Micro | Waiting: "Waiting for heart rate" in place of Load. Estimated: the word "estimated" after Load | "Run, 25 minutes, 3.9 kilometres, Load 6.7." |
| C-23 | Journal row | Height 56. Label in Body. A two-part switch, each part 64 × 36: Yes, No | Unanswered: neither part filled. After Yes with a follow-up: a stepper row opens below | "Alcohol. Not answered." |
| C-24 | Notice card | Card with a 2-point left rule in `text.mid`. Title in Heading, text in Body, the fixed care line in Label, one button | Held back notices appear only in the Vitals list | Title, then text |
| C-25 | Focus card | Card 116 tall. "Focus" and "Week 2 of 4" in Label. The focus name in Title. Four segments 74 × 6, radius 3: done in `text.mid`, to come in `surface.2`. One metric line in Label | Hold: an extra line, "Targets at 80%" | "Focus: sleep. Week 2 of 4." |
| C-26 | What was different | A card of up to three rows, each 58 tall: the fact in Body at weight 500, the reference in Label in `text.low`, a chevron at the right. Hairlines between rows | None found: one row with COPY string `diff.none` | Each row as written |
| C-27 | Morning feel | A Label question and five chips: drained, low, okay, good, great | Chosen: chip fill `surface.2`, text `text.high`. After choosing, the row closes with a tick | "How do you feel? Five choices." |
| C-28 | Experiment result | As in image 12: name in Title, outcome in Label, verdict in Display in `text.high`, two bar groups on the usual line with dashed medians, three stats in a card, the caveat line, two buttons | Not enough days: no chart, one line | Verdict first, then the three numbers, then the caveat |
| C-29 | Year ribbon | Year view 150 tall, horizon at 76: one column per day, Load above (up to 56), sleep below (up to 40), a 2.4 band line on the horizon. Month view 190 tall with columns 8.4 wide | Pinch moves year, month, week. No data: blank | "2026. Data from 1 June. November selected." |
| C-30 | Add sheet | Sheet at 50%. A 3 × 4 grid of actions, each cell (width − 64) / 3 wide and 80 tall with a 28 glyph and a Label: Start workout, Add workout, Strength, Routine, Journal, Breathe, Nap, Food, Measurement, Body log, Day note, Big day | Food shows only while the food log is on, or leads to FLOWS K4 the first time | Each label |
| C-31 | Edit row | Height 58. Remove or lock at the left, name in Heading, hint in Label, drag handle at the right (CL-11) | Dragging: the row lifts by scale 1.02 and fill `surface.2` | "Daily three. Remove. Drag to reorder." |
| C-32 | Switch | Track 48 × 28, radius 14. Off: `surface.2` with a 22 knob in `text.mid`. On: `text.high` with a 22 knob in `ground` | Disabled 40% | Label, then on or off |
| C-33 | Segmented control | Height 36, radius 12, fill `surface.1`. Selected part: fill `surface.2`, label `text.high` at weight 600 | Two to four parts | "Dial size. Compact, selected." |
| C-34 | Undo bar | Height 48, radius 12, fill `surface.2`, sits 12 above the tab bar. Text in Label and a text button, Undo. Leaves after 6 seconds | One at a time. A new one replaces the old | "Removed. Undo." |
| C-35 | Skeleton | The shape of the final content in `surface.1` | Pulses 40% to 70% opacity on a 1.2 s loop | "Loading" |
| C-36 | Empty state | Glyph 40 in `text.low`, a Heading, one Body line in `text.mid`, one button | None | Heading, line, button |
| C-37 | Banner | Height 44 under the header, fill `surface.2`. Label text and one text button | Sign-in expired, offline, demo data | The text, then the button |
| C-38 | Breathe disc | A 120 disc in `sleep` at 80% resting on a horizon line. Rises 80 on the inhale, sinks on the exhale | Paused: rests on the line | "Breathe in" and "Breathe out" at each turn |
| C-39 | Rest timer | A 64 ring, stroke 6: track `surface.2`, progress `text.high`. Seconds in Stat small in the centre | Ended: ring full, one haptic | "Rest, 45 seconds left." |
| C-40 | Widgets | Small: Readiness number in Stat and its band word. Medium: the Compact dial. Lock screen: three compact pillars 6 × 20 | Stale: shows its time. Quiet mode: guidance line only. Never blank | As C-01 |
| C-41 | Energy line | Height 160. Time runs from waking to now. Line 1.6 in `text.high`, area under it `text.low` at 12%. Ends in a 2.4 dot with its time. Under the axis, 4-tall marks: workouts in `load`, naps in `sleep`, stress of 2 or more in `text.mid` | No sleep: empty state. Hidden in quiet mode | "Energy 52, estimate, as of 1:15 pm. Started at 81." |
| C-42 | Food row | Height 56. Name in Body, amount and meal in Label, `text.low`. Energy at the right in Heading | No-numbers mode and under 18: no energy. Swipe left deletes, with undo | "Dal, 180 grams, lunch, 210 kilocalories." |
| C-43 | Nutrient bars | Rows 26 apart. Label, a track 8 tall in `surface.2`, fill in `text.high`, a 1 × 12 goal tick in `text.mid`, value and goal at the right in Label | Past a goal or a limit the fill keeps its colour. Nothing turns red | "Protein 68 of 90 grams." |
| C-44 | Timeline row | Height 60. Time in Label in a 56 column. A hairline with an 8 dot. Glyph 20. One line in Body. One number at the right in Heading | Tapping opens the item | "7:10 am. Run, 25 minutes. Load 6.7." |
| C-45 | Muscle row | Height 44. Name in Body. A bar 120 × 6, radius 3, track `surface.2`. Fill `ready.high` at 80 or more, `text.mid` from 40, `text.low` below. Sets this week and usual in Micro | Never trained: empty track and "no sets yet" | "Chest, 70, recovering. 8 sets this week, usual 10." |
| C-46 | Routine row | Card 72 tall. Name in Heading. "6 exercises, about 45 min" in Label. A 40 circle with a play glyph inside a 48 target | Built by rules: the word "built" in Micro | "Full body A. 6 exercises. Start." |
| C-47 | Set row | Height 52. Set number in Label. Weight field 72 wide, reps field 56 wide, both in Heading. Last time's values in `text.low` until changed. A 32 tick circle in a 48 target | Done: circle filled `text.high`, values in `text.high`. Record: a small "best" mark in Micro | "Set 2. 60 kilograms, 8 reps. Not done." |
| C-48 | Plate view | A bar as a 4-tall line. Plates as rounded rectangles 10 wide, 2 apart, heights 64, 58, 52, 44, 36, 28, 20 for 25 down to 1.25 kg, in `surface.2`, each with its weight in Micro below. One line under: "25 + 15 a side" | Cannot be made: the line `plate.nearest` | "25 and 15 kilograms on each side." |
| C-49 | Interval strip | Height 28. Segments in proportion to their length: warm-up and cool-down `surface.2`, work `text.high`, recover `text.low`. A 2-point playhead. The current step's name and time left above in Heading | Paused: playhead still | "Work 3 of 6. 1 minute 40 left." |
| C-50 | Pacer readout | Stat numeral with the word ahead or back (`pacer.ahead`, `pacer.back`), in `text.high` both ways. Projected finish in Label | No distance yet, or GPS lost: a dash | "20 seconds ahead. Finishing in 29 minutes 10." |
| C-51 | Lab row | Height 56. Marker in Body, date in Label. Value and unit at the right in Heading. Range words in Micro | No range given: no words | "HbA1c 5.4 percent, 12 October, inside your report's range." |
| C-52 | Plan mark | On a calendar cell: a 6 circle. Planned: stroke 1.5 in `text.mid`. Linked to a finished workout: filled `text.high` | None | "Planned: Full body A." |
| C-53 | Live heart rate | Stat numeral with "bpm" and a zone chip | Strap out of range: a dash | "142 beats a minute, zone 3." |

## 5. Screens

Routes use Expo Router. Every screen scrolls unless marked fixed. "States" means the six in SPEC 8.3, with the strings in COPY section 4.

| ID | Route | Top to bottom | Primary action | Flows |
| --- | --- | --- | --- | --- |
| SC-01 | `/onboarding/*` | Eight steps, one per screen: welcome, profile, your reason, anchors and work days, connect Google, notifications, backfill progress, targets. A step counter in Label. One primary button at the bottom | Continue | A1, A2, A3 |
| SC-02 | `/(tabs)/today` | Today header, day strip, dial at the chosen size, then the layout's blocks in order. Horizon bar pins on scroll | Whatever Today's one proposes | B1 to B5, B8, B9, C1, H10 |
| SC-03 | `/today/edit` | Title "Edit Today" with Done. Dial size control. "On your Today" rows. "Add" rows. Presets as chips. "Restore previous layout" text button | Done | B9, H10 |
| SC-04 | `/body/readiness` | Detail header. Hero numeral with band chip and two guidance lines. Morning feel. What was different, when it applies. Contributor rows. Baseline chart with week, month, 6 months. Explain button | How this is calculated | B6, I1, I2, G1 |
| SC-05 | `/body/sleep` | Header. Hero score with label and two lines. Three score parts as small bars. Night strip. Stage totals. Night heart rows: sleeping heart rate, lowest point, dip, pre-bed. Overnight heart rate line. Regularity and debt cards. Social jet lag row | Edit times | B6, B7, I22 |
| SC-06 | `/body/vitals` | Header. Notice card if any. Five signals, each a dot on its usual range, outliers first. Held-back notices. 30-night strips | See a signal | J6, B6 |
| SC-07 | `/body/stress` | Header. Three-level timeline for today. Minutes in each level. The estimate caveat. Breathe button. Past sessions with their effect | Breathe | E3 |
| SC-08 | `/body/fitness` | Header. VO2 max with level. 12-month trend. Recovery heart rate trend. Fitness checks list with last value and date | Start a check | I11 |
| SC-09 | `/body/vitality` | Header. Age and pace. Each input with its years. The caveat line, always visible | See sources | G3 |
| SC-10 | `/body/log` | Header. Weight as a 7-day mean line. Waist with ratio. Blood pressure list with weekly mean | Add an entry | I12 |
| SC-11 | `/(tabs)/body` | Title. Cards linking to SC-04 to SC-10, each with its headline number | None | B6 |
| SC-12 | `/(tabs)/move` | Title. Month calendar. This week's workouts. Training balance card. Event plan card when one exists. Strength link | None | B4, D1 |
| SC-13 | `/move/load` | Header. Hero Load with band chip and target lines. Heart rate day chart. Zone bars. Strength add-on line if any. Workout rows. Explain button | See the data | B3, B6 |
| SC-14 | `/move/goals` | Header. Three full pillars. Hourly bars for the chosen goal. Brisk minutes and longest sit rows. Steps and distance cards. Google's Active Zone Minutes row | Change targets, Pause today | C2, C3 |
| SC-15 | `/move/workout/[id]` | Header with type. Headline stats. Load. Heart rate chart with zones. Route polyline when present. Splits. Recovery heart rate | Share. Edit and Delete in the overflow | D5, D6, J1 |
| SC-16 | `/move/start` | Type picker, then a fixed screen: timer in Hero, distance and pace in Stat, the note that heart rate arrives later. Pause, lap, finish | Finish | D2 |
| SC-17 | `/move/strength` | Header. Draft session: exercises, sets, rest timer. Volume by muscle group this week. Records | Log set | D4, I21 |
| SC-18 | `/move/balance` | Header. 7-day against 28-day ratio and its class word. Daily effort bars for 28 days. The context line that it predicts nothing | None | B6 |
| SC-19 | `/move/event` | Header. Event name and date. Weeks as bars on a baseline with the taper marked. This week's line | Accept the plan | I10 |
| SC-20 | `/(tabs)/you` | Title. Week card. Rows: Trends, Seals, Journal, Experiments, Compare, Year, Doctor report, Settings | None | G2 |
| SC-21 | `/you/trends`, `/you/trend/[metric]` | List of metric rows with arrow, two means and the turning line. Detail: range tabs, average, change chip, one sentence, baseline chart, days per band, explainer, See the data | See the data | G1 |
| SC-22 | `/you/seals`, `/you/seal/[id]` | Newest seal featured. Grid: earned, then locked, then records. Detail: the medallion, then title, rule, evidence, date | Share | F3, F2 |
| SC-23 | `/you/journal` | Tonight's check-in. Symptom switches, collapsed. Insights that pass. Behaviour calendar | Choose behaviours | E2, I13, J2 |
| SC-24 | `/you/week` | Your reason line. Five recap numbers against plan. The one question. Next week's plan. Focus card | Save | G2, C4, I5 |
| SC-25 | `/you/experiments` | The running experiment with its day count, or the picker. Past results | Start | I7 |
| SC-26 | `/you/compare` | Two period pickers. Table of medians with the difference and the "usual variation" mark | None | I4 |
| SC-27 | `/you/year` | Year ribbon, month view, month recap card with the challenge | Accept the challenge | I19, J7 |
| SC-28 | `/you/report` | Period and sections. Preview | Share | I17 |
| SC-29 | `/you/settings/*` | Grouped rows: Profile, Targets, Notifications, Appearance, Data and sync, Data health, Privacy, Export and import, Models, How scores work, Delete all data | None | J3, J4, J5, J8, H3, H6, H7, H8, H11 |
| SC-30 | `/dev/*` | `kit`, `motion`, `states`, `type`, `probe`. Not in release builds | None | None |
| SC-31 | `/body/energy` | Detail header. Hero numeral with an "estimate" chip and its time. Energy line. Four rows: start from sleep, activity, stress, naps and breathing, each with its points. Explain button | How this is calculated | K5 |
| SC-32 | `/you/food` | Header with the date and day swipe. Score card with its six part bars, or `food.notenough`. Nutrient bars. Meals as sections of food rows. Net energy row. Goals link | Add food | K1, K3, K4 |
| SC-33 | `/you/food/search` | Search field with a Scan button. Tabs: Recent, Favourites, My foods, Recipes. Result rows. `food.attribution` when lookup is on | Pick a food | K1, K2 |
| SC-34 | `/you/food/goals` | One row per goal with its value, default and source. Switches: log without numbers, lookup, country | Save | K3, K4 |
| SC-35 | `/today/timeline` | Header with the date. Timeline rows, oldest first | Open a row | K6 |
| SC-36 | `/move/routines` | Routine rows. Buttons: New, Build a plan. Link to the Muscle board | Start a routine | K7, K10 |
| SC-37 | `/move/routine/[id]` | Name and note. Exercise rows with sets, rep range and rest, each with a drag handle. Switch: update after each session. Buttons: Plan, Copy | Save | K7, K9 |
| SC-38 | `/move/session/[id]` | Fixed. Header with the elapsed time and live heart rate if a strap is connected. Exercise name in Title. Set rows. Rest ring. Bottom bar: Plates, Details, Note, Finish | Tick a set | K8 |
| SC-39 | `/move/muscles` | Header. The 14 muscle rows, lowest freshness first. The estimate line | None | K8 |
| SC-40 | `/move/build` | Type. Goal. Interval steps with the interval strip. Pacer. Alerts. Voice switch. Race a past route. While running: fixed, timer in Hero, distance and pace in Stat, strip or pacer readout, pause and finish | Start | K11, K12 |
| SC-41 | `/body/labs` | Header. Markers as rows, newest value first. A marker opens its baseline chart with the report's band | Add a value | K15 |
| SC-42 | `/body/glucose` | Header. The day's line with food marks. Lowest, highest, mean. `safety.glucose` | Add a reading | K16 |
| SC-43 | `/you/settings/strap` | The remembered strap and its state. Scan list | Scan | K13 |
| SC-44 | `/you/settings/zones` | Method control. Value fields. A preview of five zones in bpm. `zones.unchanged` | Save | K14 |

Version 5 also touches four existing screens: SC-12 gains plan marks, filters and Plan (K9). The Tonight card gains Set alarm (K18). Profile gains Pregnancy mode (K17). Data health gains Share technical report (K20). Today gains the Day review card (K19) and a Timeline row at the end of the page.

Transitions: a tab change cross-fades. A detail screen moves forward with the tapped numeral as a shared element. A sheet rises. Nothing else exists (SPEC 10.6).

## 6. Icons

Phosphor regular, 24, in `text.high` or `text.low`. Names: `caret-left`, `plus`, `minus`, `x`, `check`, `clock`, `sliders-horizontal`, `list`, `lock-simple`, `share-network`, `dots-three`, `speaker-high`, `pause`, `play`, `flag`, `note`, `calendar-blank`, `gear`, `info`, `arrow-up-right`, `arrow-down-right`, `arrow-right`.

Six custom glyphs on a 24 grid with a 1.75 stroke and round caps: sun (Load), moon (Sleep), horizon (Readiness and the Today tab), ember (Burn), pulse (Zone and the Body tab), hour mark (Hours). The Move tab uses three rising bars. The You tab uses a head and shoulders.

## 7. Accessibility

| ID | Rule |
| --- | --- |
| AX-01 | Every interactive element has a label, a role and a 48 target |
| AX-02 | Reading order follows meaning: header, hero sentence, action, then blocks top to bottom |
| AX-03 | A chart is one element with a one-sentence summary, plus an action "See the data" that opens the table |
| AX-04 | Colour is never the only signal. A band always has its word. A direction always has its glyph |
| AX-05 | Reduced motion: every sweep, count, wave and morph becomes a 150 ms cross-fade. Haptics stay |
| AX-06 | Text to 200% reflows by L-22 with no clipped number |
| AX-07 | Minimum contrast: text 4.5 to 1, large numerals and graphics 3 to 1. `text.low` never sits on `surface.2` in the light theme |
| AX-08 | Live changes after a sync are announced once: "Updated. Readiness 76." Never per digit |
| AX-09 | A celebration can be dismissed by any tap and never traps focus |
