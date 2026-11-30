# Nerve 2.0

An Android app that reads your Fitbit Air, scores it on the phone, and shows one glance and one action a day. Built from the Ojas build file (`spec/`), renamed Nerve 2.0. Local-first: no server, no account; health data stays on the phone in an encrypted database.

## Install on your phone

1. Open the latest release on GitHub (Releases, `Nerve-2.0.apk`) on the phone, download it, and open it. Allow "Install unknown apps" for your browser or file manager when Android asks.
2. In the **Google Health** app (the Fitbit app): profile, then **Connections**, then **Health Connect**. Turn on sharing for everything: heart rate, sleep, steps, heart rate variability, breathing rate, skin temperature, oxygen, exercise, calories, distance, VO2 max.
3. Open Nerve 2.0, go through the four steps and tap **Connect Health Connect**. Allow everything, including **past data** and **background** access.
4. Nerve reads your last 180 days, scores them oldest first, and opens on Today. After that it syncs when you open it and about every hour in the background.

No Fitbit Air at hand? Tap **Try the demo** on the first screen. Settings has **Replace the demo data with your own** for later.

## How the Fitbit Air gets here

```
Fitbit Air --(Bluetooth)--> Google Health app --> Health Connect --> Nerve 2.0
```

The Air cannot talk to third-party apps directly, and the Google Health cloud API needs a verified Google Cloud project, so Nerve 2.0 uses the same route as the first Nerve: Health Connect on the phone. Data arrives when the Google Health app syncs the band (roughly every 15 minutes while the phone is near).

## What is in it

- **Today**: the Horizon dial (Readiness on the line, Load above, Sleep below) at Full, Compact or Bar size; the daily three (Burn, Zone, Hours); Today's one; Tonight's bedtime; workouts; your own metric tiles. Swipe between days, pull to sync, Edit Today to arrange it.
- **Body**: Readiness with what moved it and what was different, Sleep with its three parts and the night strip, Energy, Vitals against your usual range, Stress and Breathe, Cardio fitness.
- **Move**: month calendar, workouts, Load with heart rate and zones, Today's goals (change targets, pause a day), Training balance, a strength session with last-time numbers, rest timer and plate calculator.
- **You**: seals and records, trends, journal with insights, year ribbon and month recap, settings (profile, theme, quiet mode, sync, export, delete all data).
- English and Hindi, following the phone's language.

## Repository

| Path | What |
| --- | --- |
| `apps/mobile` | The Expo app (Expo Router, Skia, Reanimated) |
| `packages/engine` | Every score as a pure function, judged by the 211 cases in `test/vectors.json` |
| `packages/store` | SQLite schema, ingest, `recompute`, queries |
| `packages/sources` | Health Connect mapping and the 180-day demo |
| `packages/tokens` | `horizon.json` and the three shaders |
| `spec/` | The full build file, unpacked |
| `docs/` | Progress, deviations from the spec, open items |

`npm run check` runs typecheck, lints, the flow-chart check, the engine vectors, the demo store test and the app tests. The APK is built on GitHub by `.github/workflows/android.yml`.
