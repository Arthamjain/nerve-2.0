---
name: review
description: Phase gate review. Use as /review phase-N after the last task of a phase.
disable-model-invocation: true
---

Review $ARGUMENTS.

1. Run `npm run check` and `npm run e2e`. Both must pass first.
2. Start the `spec-reviewer` subagent. Give it: the phase name, the output of `git diff main...HEAD --stat`, and the gate lists for the phase in `spec/SPEC.md` 12.3, 16.8 and 17.7.
3. For each finding it returns, check it against the file and line it cites. Fix it only if it breaks a requirement, a flow, a parameter, a vector, a copy rule or a test. Skip style opinions.
4. Write the findings and what was done about each to `docs/reviews/$ARGUMENTS.md`.
5. Run `npm run check` again. Merge the phase branch into `main`.
