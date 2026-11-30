# Words, numbers and notifications

Every string the user reads lives in `apps/mobile/src/i18n/en.json` and `hi.json` under the keys below. Components take keys, never text. `scripts/lint-strings.mjs` enforces sections 1 and 2 on both files.

## 1. Voice rules

| ID | Rule |
| --- | --- |
| VO-01 | The number comes first, then at most one instruction: "28. Go easy today. Keep Load under 8." |
| VO-02 | Sentence case. No exclamation marks. No emoji. No questions except in the journal, morning feel and week recap |
| VO-03 | Say what is, then what to do. Never say what the user failed to do |
| VO-04 | A cause is never stated. Use "on days after", "alongside", "during". Never "because", "causes", "due to", "leads to" |
| VO-05 | An estimate carries the word "estimate". Late data carries its time |
| VO-06 | The same thing has the same name everywhere. Use only the terms in the PROMPTS glossary: Readiness, Load, Sleep, Burn, Zone, Hours, usual, Today's one, seal, Vitals notice |
| VO-07 | "Usual" means the user's own baseline. Never "normal", "average person", "healthy range" |
| VO-08 | Health notices end with the fixed line `safety.care`, word for word, and name no illness. Every Explain sheet ends with `safety.wellness` |
| VO-09 | Buttons name the action: "Sign in", "Start", "Save", "Accept", "Not today". Never "OK" or "Submit". A destructive button names what is lost: "Delete all data" |
| VO-10 | Length: a card line fits 36 characters where it can. A notification body stays under 90 characters |
| VO-11 | Hindi is everyday spoken Hindi in Devanagari, with numerals in Latin digits. Product terms (Readiness, Load, Zone) stay in English in both languages |

## 2. Words the lint rejects

In any string: `!`, `missed`, `failed`, `failure`, `lazy`, `guilt`, `shame`, `behind`, `you should`, `you must`, `you haven't`, `don't break`, `streak lost`, `lost your`, `hurry`, `last chance`, `only * left`, `burn off`, `earn your`, `cheat`, `punish`, `normal`, `abnormal`, `diagnos`, `disease`, `cure`, `treat`, `because`, `causes`, `caused`, `due to`, `leads to`, `coach`, `assistant`, `smart`, `AI` (allowed only under the `models.` key prefix), `oops`, `uh oh`, `sorry`, `please`, `remaining`, `over budget`, `junk`, `clean eating`, `good food`, `bad food`, any emoji. Keys under the `safety.` prefix are exempt, because their wording is fixed by SPEC 14.2.

## 3. Number and time formats

One module, `apps/mobile/src/format.ts`, formats everything. Screens never format by hand.

| ID | Kind | Format | Examples |
| --- | --- | --- | --- |
| NF-01 | Readiness, sleep score, percent | Whole number. Percent sign with no space | 76, 88% |
| NF-02 | Load | Always one decimal | 8.2, 12.0 |
| NF-03 | Load target | Whole numbers joined by "to" | 11 to 14 |
| NF-04 | Counts over 999 | Grouped by the device locale | 8,412 |
| NF-05 | Duration of an hour or more | Hours and two-digit minutes | 7 h 05 min |
| NF-06 | Duration under an hour | Minutes | 42 min |
| NF-07 | Countdown | As NF-05, prefixed "in" | in 3 h 20 min |
| NF-08 | Clock time | Device setting. In 12-hour form: lower case, with a space | 9:14 am, 11:15 pm |
| NF-09 | Date | Day and month. Year only when it is not this year. Weekday on Today | Saturday 28 November, 3 March 2025 |
| NF-10 | Relative day | Today, Yesterday, then the weekday for the last 6 days, then NF-09 | |
| NF-11 | Heart rate, HRV, respiratory rate | Whole bpm and ms. One decimal for breaths | 56 bpm, 48 ms, 14.8 |
| NF-12 | Temperature deviation | Sign and one decimal | +0.3 °C |
| NF-13 | Distance | One decimal under 100, whole from 100. km or miles by setting | 3.9 km |
| NF-14 | Pace | Minutes and seconds per unit | 6:25 /km |
| NF-15 | Energy | Whole kcal | 412 kcal |
| NF-16 | Weight | One decimal. kg or lb by setting | 62.4 kg |
| NF-17 | Change | Sign, value, unit, then the reference | +7 ms against usual |
| NF-18 | Missing value | An en dash in the numeral's place, with the reason beneath | – |
| NF-19 | Over the cap | 999% is the largest percent shown. 21.0 is the largest Load | |
| NF-20 | Plural | Through the i18n plural rules, never by adding "s" | 1 night, 3 nights |

## 4. Strings

`{x}` is a value formatted by section 3. Keys not listed here follow the same voice and are added to both files by the task that needs them.

### States and banners

| Key | English | Hindi |
| --- | --- | --- |
| `state.calibrating` | {n} of 7 nights recorded. Readiness starts after 7. | 7 में से {n} रातें दर्ज। Readiness 7 रातों के बाद शुरू होगा। |
| `state.provisional` | Early estimate. It settles after 14 nights. | शुरुआती अनुमान। 14 रातों के बाद स्थिर होगा। |
| `state.stale` | Last data {time}. Open Google Health to sync your Air. | आख़िरी डेटा {time}। Air सिंक करने के लिए Google Health खोलें। |
| `state.notworn` | No heart rate for this day. Nothing was scored. | इस दिन की हृदय गति नहीं मिली। कोई स्कोर नहीं बना। |
| `state.partial` | partial | आंशिक |
| `state.offline` | Offline. Showing what is stored. | ऑफ़लाइन। सहेजा हुआ डेटा दिख रहा है। |
| `state.nodata` | Not available for this day. | इस दिन के लिए उपलब्ध नहीं। |
| `state.nopermission` | Google has not shared this data. Check access in Settings. | Google ने यह डेटा साझा नहीं किया। Settings में अनुमति देखें। |
| `state.blockerror` | This card could not load. Pull down to try again. | यह कार्ड नहीं खुल सका। दोबारा कोशिश के लिए नीचे खींचें। |
| `state.empty.today` | Connect Google Health to see your day. | अपना दिन देखने के लिए Google Health जोड़ें। |
| `banner.signin` | Google sign-in expired. Sign in again to keep syncing. | Google साइन-इन की अवधि ख़त्म। सिंक जारी रखने के लिए फिर साइन इन करें। |
| `banner.demo` | Demo data. Connect Google Health to see your own. | डेमो डेटा। अपना डेटा देखने के लिए Google Health जोड़ें। |
| `chip.synced` | Synced {time} | सिंक {time} |
| `chip.syncing` | Syncing | सिंक हो रहा है |
| `error.storage` | Could not save. Free some space on the phone and try again. | सहेजा नहीं जा सका। फ़ोन में जगह खाली करके फिर कोशिश करें। |
| `error.database` | Stored data could not be opened. Import a backup or sync again. | सहेजा डेटा नहीं खुल सका। बैकअप लाएँ या फिर सिंक करें। |
| `error.action` | That did not finish. Try again. | यह पूरा नहीं हुआ। फिर कोशिश करें। |
| `safety.care` | How you feel outranks any number here. Chest pain, fainting or breathlessness at rest need urgent care. | आप कैसा महसूस कर रहे हैं, यह किसी भी आँकड़े से ज़्यादा मायने रखता है। सीने में दर्द, बेहोशी या आराम में साँस फूलना हो तो तुरंत इलाज लें। |
| `safety.wellness` | Ojas is a wellness tool. It does not diagnose, treat or prevent any condition. | Ojas सेहत की जानकारी का साधन है। यह किसी बीमारी की पहचान, इलाज या रोकथाम नहीं करता। |
| `safety.bp` | A reading this high needs medical attention today. | इतनी ऊँची रीडिंग पर आज ही डॉक्टर को दिखाएँ। |
| `safety.longdip` | Your recovery signals have been low for two weeks. Ease training. See a doctor if you also feel unwell. | दो हफ़्तों से आपके रिकवरी संकेत कम हैं। ट्रेनिंग हल्की रखें। तबीयत भी ठीक न लगे तो डॉक्टर से मिलें। |

### Guidance on the dial

The line under the numeral. Chosen by band, then by the first matching condition.

| Key | When | English |
| --- | --- | --- |
| `guide.high` | Readiness high | Your body is ready. Aim for Load {low} to {high}. |
| `guide.high.inrange` | High, Load already inside the target | Load is in range. The rest is up to you. |
| `guide.steady` | Steady | A steady day. Aim for Load {low} to {high}. |
| `guide.low` | Low | Go easy today. Keep Load under {high}. |
| `guide.low.second` | Low for the second day running | Still low. Keep it light and get to bed by {bedtime}. |
| `guide.over` | Load above the target's top | Load is past today's range. Ease off. |
| `guide.nosleep` | No sleep recorded | No sleep was recorded, so there is no Readiness today. |
| `guide.quiet` | Quiet mode | Numbers are hidden. Move a little, sleep on time. |
| `guide.bigday` | A Big day, until Show my numbers is tapped | Big day. You have done the work. Eat, move a little, and go. |
| `bigday.show` | The button under it | Show my numbers |
| `guide.travel` | Travel mode | Travelling. Scores settle in a day or two. |

### Bands and labels

| Key | English | Hindi |
| --- | --- | --- |
| `band.high`, `band.steady`, `band.low` | high, steady, low | ऊँचा, स्थिर, कम |
| `loadband.*` | light, moderate, high, max | हल्का, मध्यम, ज़्यादा, अधिकतम |
| `sleep.label.*` | poor, fair, good, great | कमज़ोर, ठीक, अच्छी, बहुत अच्छी |
| `balance.*` | well below, below, steady, above, well above | काफ़ी कम, कम, स्थिर, ज़्यादा, काफ़ी ज़्यादा |
| `tab.*` | Today, Body, Move, You | आज, शरीर, गतिविधि, आप |
| `goal.*` | Burn, Zone, Hours | Burn, Zone, Hours |
| `usual` | Usual {x} | आम तौर पर {x} |

### Today's one

One template per kind. The engine chooses the kind and fills the values (PSYCHOLOGY 3 and 6.1).

| Key | English |
| --- | --- |
| `one.zone` | Walk briskly for {n} minutes {anchor}. |
| `one.zone.reason` | That closes half of today's Zone gap. |
| `one.hours` | Stand up and move for 3 minutes each hour until {time}. |
| `one.burn` | Add a {n}-minute walk {anchor}. |
| `one.sleep` | Be in bed by {bedtime}. |
| `one.sleep.reason` | You are {x} short over the last week. |
| `one.recovery` | Keep it light today. A {n}-minute easy walk is enough. |
| `one.breathe` | Take {n} minutes to breathe {anchor}. |
| `one.wake` | On free days, get up within an hour of {time}. |
| `one.none` | Nothing planned today. |
| `one.accept`, `one.swap`, `one.decline` | Accept, Swap, Not today |
| `one.backup` | If that slips, {time} works too. |
| `anchor.*` | after lunch, after work, before breakfast, before bed |

### Goals, seals and celebrations

| Key | English |
| --- | --- |
| `goal.done` | {goal} done. {value}. |
| `goal.togo` | {x} to go |
| `goal.allthree` | All three done. |
| `goal.bypace` | counted by pace |
| `goal.paused` | Paused |
| `seal.earned` | {name}. {rule} |
| `seal.locked` | {n} of {total} |
| `seal.new` | New |
| `record.new` | A new best: {value}. |

### What was different, experiments, insights

| Key | English |
| --- | --- |
| `diff.title` | What was different |
| `diff.none` | Nothing stood out from your usual. |
| `diff.bedtime` | Asleep {x} later than usual. |
| `diff.load` | Yesterday's Load was {x}, above your range. |
| `diff.alcohol` | You logged alcohol yesterday. |
| `diff.short` | You slept {x} less than you needed. |
| `insight.line` | On days after {behaviour}, your Readiness averaged {n} points {direction}. |
| `exp.clear`, `exp.none`, `exp.few` | Clear change, No clear change, Not enough days |
| `exp.caveat` | A before-and-after test cannot rule out other reasons. Repeat it to be sure. |
| `estimate` | estimate |

### Confirmations

| Key | English |
| --- | --- |
| `confirm.delete.title` | Delete all data |
| `confirm.delete.body` | This removes everything Ojas has stored on this phone. Your data in Google Health is not touched. |
| `confirm.delete.type` | Type DELETE to confirm. |
| `confirm.workout.delete` | Delete this workout. Load for the day will be recalculated. |
| `confirm.demo.replace` | Replace the demo data with your own. |
| `undo.removed` | Removed. |
| `undo.action` | Undo |

### Onboarding

| Key | English |
| --- | --- |
| `onb.welcome.title` | One minute a day. |
| `onb.welcome.body` | Ojas reads your Fitbit Air and shows how your body is doing, with one thing to do about it. |
| `onb.profile.why` | Age, sex, height and weight set your heart rate zones and energy estimates. They stay on this phone. |
| `onb.reason.title` | What are you working towards |
| `onb.reason.body` | One line, in your own words. Ojas shows it back to you on Sundays. |
| `onb.connect.body` | Ojas asks Google for read access to activity, health metrics and sleep. It cannot change anything. |
| `onb.connect.unset` | Sign-in is not set up on this build. Try the demo. |
| `onb.notify.body` | One note when your Readiness is ready, one before bed. You can change this later. |
| `onb.backfill` | Reading your last 180 days. {done} of {total}. |
| `onb.targets` | These targets come from your own last month. Change them any time. |
| `onb.age.min` | Ojas is built for ages 13 and up. |
| `explain.adultdata` | These scores were built on adult data. Read them as a guide. |

## 5. Notifications

Android channels: `daily` (default importance), `health` (default), `system` (low). Each kind has its own switch in Settings.

| ID | Kind | When | Title and body | On by default |
| --- | --- | --- | --- | --- |
| N-01 | Readiness ready | The first sync that produces a Readiness, if it is within 4 hours of the end of the main sleep | "Readiness {n}, {band}." Body: the dial guidance line | Yes |
| N-02 | Bedtime | 30 minutes before the planned bedtime | "Bed by {time}." Body: "You need {duration} tonight." | Yes |
| N-03 | Goal reached | A goal crosses 100% while the app is in the background, before 21:00 | "{goal} done. {value}." | Yes |
| N-04 | All three | As N-03, for the third goal. Replaces N-03 for that goal | "All three done." | Yes |
| N-05 | Vitals notice | After the morning recompute raises a notice | "Some of last night's signals are outside your usual." Body: "Rest if you can." | Yes |
| N-06 | Sunday recap | Sunday 18:00 | "Your week is ready." | No |
| N-07 | Sync problem | No data for 24 hours | "No data since {time}. Open Google Health to sync your Air." | Yes |
| N-08 | Today's one | At the anchor time of an accepted action | The action line | No |
| N-09 | Month recap | The 1st of the month, 10:00 | "{month} is ready to look back on." | No |
| N-10 | Experiment check-in | 21:00 while an experiment runs | "Did you keep to {name} today" | With the experiment |
| N-11 | Charge window | Once, at the suggested time, when the band has been off for two nights in seven | "A good time to charge: around {time}." | No |
| N-12 | Planned session | 30 minutes before a plan that has a time | "{routine} at {time}." | No |

Rules:

| ID | Rule |
| --- | --- |
| NR-01 | At most three notifications a day, not counting N-02, N-08, N-10 and N-12, which the user asked for. Priority when over the cap: N-05, N-07, N-01, N-04, N-03, N-06, N-09, N-11 |
| NR-02 | Quiet hours 22:00 to 07:00 by default. Only N-02 and N-01 may fall inside them: N-02 before the bedtime it announces, N-01 for someone whose main sleep ends in those hours |
| NR-03 | No movement prompt after 20:00 |
| NR-04 | Quiet mode and a paused day send nothing except N-07 the next morning. A Big day sends no goal notification until its start time has passed, or 18:00 if none was given |
| NR-05 | A notification is sent once. The key (kind, date) is unique in `notification_log` |
| NR-06 | Tapping one opens the screen it names: N-01 Today, N-02 Sleep, N-03 and N-04 Day goals, N-05 Vitals, N-06 Week, N-07 Data health, N-12 the routine |
| NR-07 | Nothing is sent for a past day found during backfill |
| NR-08 | A number in a notification is hidden when "Hide numbers on the lock screen" is on. The text then reads "Readiness is ready." |
| NR-09 | Nothing is ever sent about food, Energy, a lab value or glucose |

## 6. Read aloud

The morning summary, spoken on request (FLOWS I20), uses one template: "Readiness {n}, {band}. You slept {duration}. {guidance}" It stops on any touch and never plays by itself.

## 7. Strings added in version 5

Keys under `safety.` are fixed wording from SPEC Section 17 and are exempt from the lint, like the ones in section 4.

| Key | English | Hindi |
| --- | --- | --- |
| `energy.label` | Energy | ऊर्जा |
| `energy.asof` | As of {time}, estimate | {time} तक, अनुमान |
| `energy.nosleep` | No sleep was recorded, so there is no Energy today. | नींद दर्ज नहीं हुई, इसलिए आज ऊर्जा का आँकड़ा नहीं है। |
| `energy.explain` | This is bookkeeping from your sleep, activity and stress. No study supports the exact numbers. | यह आपकी नींद, गतिविधि और तनाव का हिसाब है। इन आँकड़ों के पीछे कोई अध्ययन नहीं है। |
| `food.intro.body` | Log what you eat and see energy, protein, fibre and plants against your own goals. The numbers are estimates. | जो खाते हैं उसे दर्ज करें और ऊर्जा, प्रोटीन, फ़ाइबर और सब्ज़ी-फल अपने लक्ष्यों के सामने देखें। आँकड़े अनुमान हैं। |
| `safety.foodcare` | If counting food has ever been hard for you, leave this off. Ojas works fully without it. | अगर खाने का हिसाब रखना आपके लिए कभी मुश्किल रहा है, तो इसे बंद रहने दें। Ojas इसके बिना पूरा चलता है। |
| `safety.foodlow` | Logged energy was under your estimated resting need on {n} days this week. If the log is complete, eat more, or talk to a doctor or a dietitian. | इस हफ़्ते {n} दिन दर्ज ऊर्जा आपकी अनुमानित ज़रूरत से कम रही। अगर सब दर्ज है तो ज़्यादा खाएँ, या डॉक्टर या आहार विशेषज्ञ से बात करें। |
| `safety.glucose` | Your doctor can tell you what these readings mean for you. | इन रीडिंग का आपके लिए क्या मतलब है, यह आपके डॉक्टर बता सकते हैं। |
| `safety.pregnancy` | Baselines shift during pregnancy. Read these as a diary. Your doctor's advice comes first. | गर्भावस्था में आधार-रेखाएँ बदलती हैं। इन्हें डायरी की तरह पढ़ें। आपके डॉक्टर की सलाह सबसे पहले है। |
| `food.notenough` | Not enough logged for a score. | स्कोर के लिए अभी कम दर्ज हुआ है। |

| Key | English |
| --- | --- |
| `food.lookup.ask` | Look up packaged foods in Open Food Facts |
| `food.lookup.sent` | Only the barcode or your search words are sent. Nothing about you. |
| `food.lookup.off` | Showing stored foods only. |
| `food.notfound` | Not found. You can add it as your own food. |
| `food.goal.floor` | The lowest energy goal Ojas allows for you is {kcal}. |
| `food.net` | Net energy {x}, estimate |
| `food.differ` | energy and macros differ |
| `food.attribution` | Food data from Open Food Facts. |
| `muscle.state.*` | fresh, recovering, worked |
| `muscle.sets` | {n} sets this week, usual {m} |
| `muscle.estimate` | Freshness is an estimate from your logged sets. |
| `plate.side` | {list} a side |
| `plate.nearest` | {kg} cannot be made with your plates. The nearest is {kg2}. |
| `plan.count` | {n} of {m} planned sessions done |
| `plan.status` | planned |
| `plan.built` | built |
| `pacer.ahead` | {x} ahead |
| `pacer.back` | {x} back |
| `pacer.finish` | Finishing in {time} |
| `voice.split` | Kilometre {n}. {minutes} minutes {seconds}. |
| `voice.step` | {name}. {length}. |
| `route.none` | No earlier route of this kind yet. |
| `strap.none` | No strap found. Check that it is on and worn. |
| `zones.unchanged` | This changes charts only. Your scores stay the same. |
| `lab.inside` | inside your report's range |
| `lab.outside` | outside your report's range |
| `preg.intro` | Targets, plans, experiments and Vitality Age are hidden while this is on. Readiness, sleep and your goals stay. Ojas gives no pregnancy advice. |
| `alarm.set` | Set alarm for {time} |
| `review.goals` | {n} of 3 done. {goal} reached {a} of {b}. |
| `review.load` | Load {x}. Target {low} to {high}. |
| `review.bed` | Bed by {time}. You need {duration}. |
| `review.done` | Day closed. |
| `tech.share` | Share technical report |
| `tech.body` | This file holds no health data. |
| `timeline.empty` | Nothing recorded for this day yet. |
