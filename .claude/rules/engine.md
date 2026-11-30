---
paths:
  - "packages/engine/**/*.ts"
---

# Engine rules

- Pure functions only. No imports from the store, the sources, React, Expo or Node built-ins. "Now" is an argument.
- Every number comes from `constants.ts`, named as in `spec/PARAMS_ENGINE.md` section 2.
- Round only with `rhu`. Percent of a whole number: multiply first, then divide by 100.
- A missing input returns null with a reason. Never 0, never NaN.
- Randomness only through `mulberry32(seed)`.
- A function is done when its cases in `test/vectors.json` pass. Do not edit that file.
