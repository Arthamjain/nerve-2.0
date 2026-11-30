---
paths:
  - "apps/mobile/src/**/*.tsx"
  - "apps/mobile/src/**/*.ts"
---

# Interface rules

- Colours, sizes, radii, durations and curves come from the tokens. No literals.
- Text comes from `t(key)`. Numbers and times come from `format.ts`.
- A component shows what it is given. It does no arithmetic on health values and reads no number from Zustand.
- Animated values are Reanimated shared values. Files under `components/canvas/` use no React state.
- Every animated component takes `motion: 'full' | 'reduced' | 'none'`.
- Every control has an accessibility label, a role, a 48-point target and a `flowId`.
- Every screen renders the six states of SPEC 8.3 and has an error boundary.
