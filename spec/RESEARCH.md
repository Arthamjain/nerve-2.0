# Research library

## 1. Google and Fitbit research

Google's published work points two ways. Its large Fitbit cohort studies support personal baselines, which Ojas is built on. Its newer foundation models power Google's own coach and are not offered to outside apps, so Ojas stays rule-based and transparent. Spec Section 15 and your annex hold the metric papers. This tab adds the ones behind version 2. Figures were read from abstracts and news summaries on 28 Nov 2026, and Phase 1 confirms them.

| Work | What it found | What it changes in Ojas |
| --- | --- | --- |
| Quer et al. 2020, 92,457 Fitbit wearers, PLOS One ([doi](https://doi.org/10.1371/journal.pone.0227709)) | Resting heart rate differed between people by up to 70 bpm, yet stayed steady within a person. One in five had at least one week that moved 10 bpm or more | Rule 1. Vitals notices fire on change from the user's own range |
| Natarajan et al. 2020, HRV in 8 million Fitbit users, Lancet Digital Health ([doi](https://doi.org/10.1016/S2589-7500(20)30246-6)) | HRV falls with age and varies with sex, time of day and activity | HRV is never labelled good or bad against other people. The Explain sheet says it falls with age |
| Natarajan, Su, Heneghan 2020, npj Digital Medicine ([doi](https://doi.org/10.1038/s41746-020-00363-7)) | Respiratory rate, heart rate and HRV shift around illness | The vitals notice in Spec 7.9 |
| Lubitz et al. 2022, Fitbit Heart Study, Circulation ([doi](https://doi.org/10.1161/CIRCULATIONAHA.122.060291)) | A wrist optical algorithm can flag irregular rhythm at scale | Ojas does no rhythm analysis and points to Google Health's own feature |
| Large Sensor Model, 2024 ([Google Research](https://research.google/blog/scaling-wearable-foundation-models/)) | A model trained on minute-level data from 165,090 Fitbit and Pixel Watch wearers | Confirms minute-level heart rate and steps carry the signal. Ojas stores per-minute rows |
| LSM-2, 2025 ([Google Research](https://research.google/blog/lsm-2-learning-from-incomplete-wearable-sensor-data/)) | Trains directly on incomplete data, treating gaps as normal | Gaps are a first-class state in Ojas: flows H4 and H5 |
| SensorLM, 2025 ([Google Research](https://research.google/blog/sensorlm-learning-the-language-of-wearable-sensors/)) | Links sensor signals to language, trained on about 60 million hours | Shows where on-device notes could go. Not available to third parties |
| SensorFM, 2026 ([Google Research](https://research.google/blog/sensorfm-towards-a-general-intelligence-and-interface-for-wearable-health-data/)) | Pre-trained on over a trillion minutes from five million people, tested on 35 health tasks | Google's insights are moving inside models that outsiders cannot inspect. Ojas answers with formulas the user can read |
| Health Guardian research (annex Section 4) | Blood pressure and insulin resistance trends from wrist signals | Not in the API. Out of scope |

## 2. Health bodies

Targets in Ojas default to what public health bodies recommend, with the Indian guidance offered first because of where the app will be used.

| Body | Guidance | Use in Ojas |
| --- | --- | --- |
| World Health Organization, 2020 ([doi](https://doi.org/10.1136/bjsports-2020-102955)) | Adults: 150 to 300 moderate minutes or 75 to 150 vigorous minutes a week, muscle strengthening on 2 or more days, less sitting | Zone goal, weekly strength minutes, Hours goal |
| ICMR-NIN Dietary Guidelines for Indians, 2024 ([report coverage](https://www.dailypioneer.com/2024/columnists/key-takeaways-from-icmr---s-new-dietary-guidelines.html)) | Adults should be active for at least 30 to 45 minutes every day | Zone default 30, ceiling 45. VERIFY against the guideline text |
| Consensus guidelines for Asian Indians, Misra et al. 2012 ([doi](https://doi.org/10.1089/dia.2011.0111)) | 60 minutes of activity a day, combining aerobic, work-related and muscle-strengthening activity, because of higher diabetes and heart disease risk | An "Indian consensus" preset in onboarding that sets a 60-minute daily active total. VERIFY the breakdown in the paper |
| American Heart Association, Life's Essential 8, 2022 ([doi](https://doi.org/10.1161/CIR.0000000000001078)) | Sleep joined the heart-health checklist. 7 to under 9 hours scores highest. 150 minutes of weekly activity scores highest | Sleep need default and Vitality Age inputs. The other items, such as blood pressure and cholesterol, belong with a doctor |
| American Heart Association, 2016 ([doi](https://doi.org/10.1161/CIR.0000000000000461)) | Cardiorespiratory fitness should be treated as a vital sign | Cardio fitness has its own screen |
| American College of Sports Medicine, 2011 ([doi](https://doi.org/10.1249/MSS.0b013e318213fefb)) | Intensity bands by heart rate reserve | Zones and the Zone threshold |
| US Physical Activity Guidelines, 2018 ([doi](https://doi.org/10.1001/jama.2018.14854)) | Any amount of activity counts. Bouts no longer need to last 10 minutes | Zone counts every qualifying minute |
| American Academy of Sleep Medicine and Sleep Research Society, 2015 ([doi](https://doi.org/10.5665/sleep.4716)) | Adults should sleep 7 or more hours a night regularly | The floor for the base sleep need |
| American Academy of Sleep Medicine, 2018 ([doi](https://doi.org/10.5664/jcsm.7128)) | Consumer sleep technology is not validated for diagnosis | Stages never drive a score. No sleep disorder wording |
| National Sleep Foundation, 2015 and 2017 | Duration ranges by age and markers of sleep quality | Spec 7.6 |

## 3. Behaviour science

Trackers do change behaviour, by a modest and real amount, and the same features that help most people harm some. Both halves shape Ojas.

### What works

| Finding | Source | Where it lands |
| --- | --- | --- |
| Activity trackers add about 1,800 steps and 40 minutes of walking a day, and about 1 kg of weight loss, across hundreds of studies | Ferguson 2022 ([doi](https://doi.org/10.1016/S2589-7500(22)00111-X)) | The case for building this at all |
| Self-monitoring works best combined with goals, feedback and review | Michie 2009 ([doi](https://doi.org/10.1037/a0016136)) | The four steps of the daily loop |
| Monitoring progress raises goal attainment, more so when progress is recorded | Harkin 2016 ([doi](https://doi.org/10.1037/bul0000025)) | Pillars, day mark, week recap |
| A shared vocabulary of 93 behaviour-change techniques | Michie 2013 ([doi](https://doi.org/10.1007/s12160-013-9486-6)) | The Technique column of the purpose map |
| Behaviour needs capability, opportunity and motivation together | Michie 2011 ([doi](https://doi.org/10.1186/1748-5908-6-42)) | Today's one is small (capability), anchored (opportunity) and chosen (motivation) |
| Specific, challenging, attainable goals outperform vague ones | Locke and Latham 2002 ([doi](https://doi.org/10.1037/0003-066X.57.9.705)) | Targets with numbers and a daily finish |
| If-then plans had a medium-to-large effect on goal attainment | Gollwitzer and Sheeran 2006 ([doi](https://doi.org/10.1016/S0065-2601(06)38002-1)) | The anchor in Today's one |
| Goals shaped from a person's recent days beat a fixed 10,000 steps | Adams 2013 ([doi](https://doi.org/10.1371/journal.pone.0082901)) | Adaptive targets |
| A habit took a median of 66 days to become automatic, with a wide range | Lally 2010 ([doi](https://doi.org/10.1002/ejsp.674)) | Rule 10 |
| People pursue goals harder after a temporal landmark | Dai 2014 ([doi](https://doi.org/10.1287/mnsc.2014.1901)) | Monday proposals, monthly challenges, a seal for returning |
| Effort rises as a goal gets close | Kivetz 2006 ([doi](https://doi.org/10.1509/jmkr.43.1.39)) | "12 minutes to go" on a nearly full pillar |
| Motivation lasts when people feel choice, competence and connection | Ryan and Deci 2000 ([doi](https://doi.org/10.1037/0003-066X.55.1.68)), Teixeira 2012 ([doi](https://doi.org/10.1186/1479-5868-9-78)) | Rules 1, 2 and 5 |
| Game elements with social ties raised steps, and competition lasted longest | Patel 2019 ([doi](https://doi.org/10.1001/jamainternmed.2019.3505)) | Friends and competitions stay optional, Phase 6 |
| A well-timed suggestion raised steps in the next half hour, and the effect faded over weeks | Klasnja 2019 ([doi](https://doi.org/10.1093/abm/kay067)) | Few prompts, tied to anchors |

### What backfires

| Finding | Source | Guardrail |
| --- | --- | --- |
| Measuring an enjoyable activity made people do more of it and enjoy it less | Etkin 2016 ([doi](https://doi.org/10.1093/jcr/ucv095)) | Rule 9. A finished state that stops counting |
| Patients chasing perfect tracker sleep made their sleep worse | Baron 2017 ([doi](https://doi.org/10.5664/jcsm.6472)) | Quiet mode. Stages unscored |
| Fake negative sleep feedback lowered alertness and raised fatigue that day | Gavriloff 2018 ([doi](https://doi.org/10.1111/jsr.12726)) | Rule 6 |
| Deflated step counts lowered mood and self-esteem and worsened eating | Zahrt 2023, as reported by [Fortune](https://fortune.com/well/2025/01/24/apple-watch-bullied-burn-calories-close-rings-obsession-fitness-trackers-notifications/). VERIFY the paper | Accuracy labels. No shaming of low counts |
| Teenagers' motivation dropped after eight weeks with a tracker | Kerner and Goodyear 2017 ([doi](https://doi.org/10.1080/19325037.2017.1343161)) | Rule 10 and rare seals |
| People walked less when the tracker was unavailable | Attig and Franke 2019 ([doi](https://doi.org/10.1016/j.ijhcs.2018.04.007)) | Band-not-worn days are neutral |
| Adding a tracker to a weight-loss programme gave less weight loss at two years | Jakicic 2016 ([doi](https://doi.org/10.1001/jama.2016.12858)) | A device is not a plan. Hence the daily loop |
| Cash incentives raised activity only while they lasted | Finkelstein 2016 ([doi](https://doi.org/10.1016/S2213-8587(16)30284-4)) | No points economy |

## 4. Interface science

These are standard references in interaction design. I cite them from memory, so VERIFY before quoting them anywhere public.

| Principle | Source | Rule in Ojas |
| --- | --- | --- |
| People read position and length more accurately than angle and area | Cleveland and McGill 1984 ([doi](https://doi.org/10.1080/01621459.1984.10478080)) | R-10: a number beside every arc, bars for comparison |
| An experience is remembered by its peak and its end | Kahneman et al. 1993 ([doi](https://doi.org/10.1111/j.1467-9280.1993.tb00589.x)) | Each session ends on the day mark or tomorrow's plan, never on an error or a deficit |
| 0.1 s feels instant, 1 s keeps the train of thought, 10 s loses attention | Nielsen 1993, after Miller 1968 | The budgets in Spec 10.5 |
| Time to hit a target grows with distance and shrinks with size | Fitts 1954 | The add button is large and central. Daily actions sit in thumb reach |
| Decision time grows with the number of choices | Hick 1952 | One primary action per screen. One thing per day |
| Working memory holds about four items | Cowan 2001 | The hero shows three scores. A card shows at most four numbers |
| An interface feels alive when it responds at once, can be redirected and moves like an object | Apple, Designing Fluid Interfaces, 2018 ([video](https://developer.apple.com/videos/play/wwdc2018/803/)) | Spec Section 10 |
| Contrast, target size and motion that can be switched off | WCAG 2.2 | Spec 9.8 |

## 5. Version 3 sources

These back the features in Spec Section 16. The first table holds sources whose abstract or summary I read on 28 Nov 2026. The second holds sources I cite from memory. Treat every row in the second table as VERIFY: Phase 1 opens each paper and corrects the rule or drops it.

### Read on 28 Nov 2026

| Work | What it found | Where it lands |
| --- | --- | --- |
| Kline et al. 1987, Med Sci Sports Exerc ([abstract](https://pubmed.ncbi.nlm.nih.gov/3600239/)) | VO2 max in litres a minute can be estimated from a one-mile track walk: 6.9652 + 0.0091 × weight − 0.0257 × age + 0.5955 × sex − 0.2240 × time − 0.0115 × heart rate, with r = 0.93 in 174 people | The walk test in F-19, used exactly as printed |
| Tudor-Locke et al. 2019, CADENCE-Adults, ages 21 to 40 ([paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC6337834)) | 100 steps a minute marks moderate walking and 130 marks vigorous | Brisk and fast minutes in F-21 |
| Tudor-Locke et al. 2020, ages 41 to 60 ([paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC7654058)) | The same two thresholds hold in middle age | Zone by pace in F-21, flow J9 |
| Drake et al. 2013, J Clin Sleep Med ([paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC3805807)) | 400 mg of caffeine taken 0, 3 or 6 hours before bed each disrupted sleep. At 6 hours, measured sleep still fell by more than an hour. The authors advise at least 6 hours | The caffeine line in F-14 |
| Wittmann et al. 2006, Chronobiol Int ([abstract](https://pubmed.ncbi.nlm.nih.gov/16687322/)) | Defined social jet lag as the gap between sleep timing on work days and free days | F-08 |
| Shilaih et al. 2018, Biosci Rep ([abstract](https://pubmed.ncbi.nlm.nih.gov/29175999/)) | Wrist skin temperature in the early luteal phase averaged 0.33 °C above the fertile window | F-24 |
| Goodale et al. 2019, J Med Internet Res ([abstract](https://pubmed.ncbi.nlm.nih.gov/30998226/)) | A wrist wearable picked up phase shifts in temperature, heart rate and breathing rate across the cycle | F-24, and the suppression in F-04 |
| Central Pollution Control Board, National Air Quality Index, 2014 ([report](https://smartnet.niua.org/sites/default/files/resources/Air%20Quality%20Index.pdf)) | Six categories: good 0 to 50, satisfactory 51 to 100, moderate 101 to 200, poor 201 to 300, very poor 301 to 400, severe above 400 | The categories in F-26 |

### Cited from memory. VERIFY each

| Work, as I recall it | Claim used | Where it lands |
| --- | --- | --- |
| Araujo et al. 2022, Br J Sports Med | Being unable to stand on one leg for 10 seconds was linked to higher mortality in ages 51 to 75 | One-leg stand in F-19 |
| CDC STEADI, 30-second chair stand | Norms by age and sex for ages 60 and over | Sit to stand in F-19 |
| Yang et al. 2019, JAMA Netw Open | Push-up capacity was linked to fewer heart events in male firefighters | Push-ups in F-19 |
| Epley 1985 | One-rep maximum is about weight × (1 + reps / 30) | F-22 |
| Seiler 2010 | Trained endurance athletes spend most training time at easy intensity | Intensity mix in F-20 |
| Buist et al. 2008, Am J Sports Med | A graded 10% running programme did not reduce injuries in novices | The Training balance stop in F-17 |
| Sniehotta et al. 2005 | Planning for obstacles added to the effect of action plans | Backup time in F-12 |
| Eastman and Burgess 2009 | The body clock shifts by about an hour a day, faster westward | Travel mode in F-25 |
| NICE 2022 | Keep waist under half of height | Body log in F-23 |
| American Heart Association | A reading of 180 over 120 or higher needs prompt medical attention | Body log in F-23 |

One figure in Section 16 is my own simulation and can be rerun in Phase 1. The experiment verdict in F-13 said "Clear change" on 9 of 400 runs of pure random data, about 2 in 100. The worked examples in Spec 16.8 were all computed, not estimated.

## 6. Version 5 sources

Read on 29 November 2026:

| Source | Used for |
| --- | --- |
| [Bevel on the App Store](https://apps.apple.com/us/app/bevel-all-in-one-health-app/id6456176249), description and release notes 3.1 to 3.3 | The Bevel feature list in Spec 17.1 |
| [Everything Whoop launched in 2025](https://www.whoop.com/us/en/thelocker/everything-whoop-launched-in-2025/) and [What's new on Whoop, 2026](https://www.whoop.com/us/en/thelocker/2026-whats-new/) | The Whoop list in Spec 17.1 |
| [Apple Fitness on the App Store](https://apps.apple.com/app/id1208224953) and [Apple's watchOS 26 announcement](https://www.apple.com/newsroom/2025/06/watchos-26-delivers-more-personalized-ways-to-stay-active-and-connected/) | The Apple list in Spec 17.1 |
| [Claude Code permissions](https://code.claude.com/docs/en/permissions.md) | The rule syntax in `.claude/settings.json` |

Cited from memory. VERIFY each before its constant is treated as confirmed:

| Item | Claim used | Where |
| --- | --- | --- |
| Mifflin and St Jeor, 1990 | Resting energy = 10 × kg + 6.25 × cm − 5 × age + 5 (men) or − 161 (women) | E-62 |
| Atwater factors | 4, 4 and 9 kcal per gram | E-66 |
| WHO guidance on sodium, saturated fat, fibre, and fruit and vegetables | Under 2,000 mg of sodium, under 10% of energy from saturated fat, at least 25 g of fibre and 400 g of fruit and vegetables a day | E-64 |
| Protein reference intake | About 0.8 g per kg of body weight a day for adults | E-64 |
| Open Food Facts | The product and search addresses, field names, request limits, User-Agent rule and licence | F-34 |
| `yuhonas/free-exercise-db` | Public-domain exercise list with muscles, equipment and instructions | F-37, D-37 |
| Bluetooth Heart Rate Service | Service 0x180D, measurement characteristic 0x2A37 | F-42 |
| Health Connect | A blood glucose record type exists and can be read with permission | F-45 |
| Android `AlarmClock` | An app can open the clock with an alarm time filled in | F-47 |
| Threshold-based heart rate zones | The five limits in E-72 are a simplification chosen here | F-43 |

Three numbers in Section 17 are design choices with no study behind them: the Energy constants (E-59, E-60), the muscle half-life and set scale (E-68), and the auto-pause speeds (E-69). They are marked DECISION and the screens call their outputs estimates.

## 7. Version 6 sources: look and motion

Read on 29 November 2026:

| Source | Used for |
| --- | --- |
| [Whoop Brand and Design Guidelines](https://developer.whoop.com/docs/developing/design-guidelines) | Whoop's own colours and type in `VISUAL.md` section 1 |
| [Apple Human Interface Guidelines: Activity rings](https://developer.apple.com/design/human-interface-guidelines/activity-rings) | The fixed ring colours and the black ground |
| [Apple, Designing Fluid Interfaces, WWDC 2018](https://developer.apple.com/videos/play/wwdc2018/803/) | Instant response, redirection, spatial consistency, momentum |
| [Bevel on the App Store](https://apps.apple.com/us/app/bevel-all-in-one-health-app/id6456176249) | The weather-driven home background |

Computed here, with the scripts' method stated in `VISUAL.md`: every OKLCH value, contrast ratio and colour distance in section 3, and the spring and curve figures in section 5.1. The colour-blind simulation uses the matrices of Machado, Oliveira and Fernandes (2009), typed from memory. VERIFY them against the paper. The check script uses the same numbers.

The three shaders were compiled and rendered with Skia m144 through its Python binding. React Native Skia ships its own Skia build, so SH-02 compiles them again on the device.
