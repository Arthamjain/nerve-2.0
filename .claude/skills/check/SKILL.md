---
name: check
description: Run the full project check and fix what fails. Use before a commit or when a check is red.
---

Run `npm run check`. It runs, in order: typecheck, ESLint, `scripts/check-clean.mjs`, `scripts/lint-tokens.mjs`, `scripts/lint-strings.mjs`, `scripts/check-contrast.mjs`, `scripts/check-vectors.mjs`, `scripts/check-flows.mjs`, engine tests, app tests.

For each failure, fix the cause in the source:
- A vector fails: the engine is wrong. Compare with `tools/ref_engine.py`. Do not edit `vectors.json`.
- A token or string lint fails: move the value to `horizon.json` or the string to `en.json` and `hi.json`.
- A flow test fails: the code left the chart. Follow `spec/FLOWS.md`.
- `check-clean` fails: finish the work the marker stands for, or remove it.

Run it again until it exits 0. Report the final line of each step.
