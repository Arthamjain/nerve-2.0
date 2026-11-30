---
name: task
description: Build one task card from spec/TASKS.md from start to commit. Use as /task T-0xx, or /task next for the task named in docs/PROGRESS.md.
disable-model-invocation: true
---

Build task $ARGUMENTS.

1. If the argument is `next` or empty, read `docs/PROGRESS.md` and take the task after `Next:`.
2. Open that card in `spec/TASKS.md`. Read every section in its `Read` line, and nothing else from `/spec`. Use a subagent for any search beyond that list.
3. If more than three files will change, write a five-line plan under the task's heading in `docs/PROGRESS.md`. Do not wait for approval.
4. Write the tests the card's `Done when` describes. Flow tests are named `flow.<ID>` and cover every end state listed for that flow in `docs/flows-index.json`.
5. Build exactly what the card says. Values come from `spec/PARAMS_*.md`, `packages/tokens/horizon.json` and `packages/engine/test/vectors.json`. Words come from `spec/COPY.md`.
6. Run `npm run check`. Fix causes. Never change an expectation in `vectors.json` or loosen a test to pass.
7. If something is undecided, use `spec/00_START.md` section 4 and add one line to `docs/DEVIATIONS.md`. Do not ask the owner.
8. Append the evidence to `docs/PROGRESS.md`: commands run and their final lines, screenshot paths for screens.
9. Commit once: `T-0xx: <title>`. Set `Next:` to the card that follows this one in `spec/TASKS.md`. File order decides, not the number.
