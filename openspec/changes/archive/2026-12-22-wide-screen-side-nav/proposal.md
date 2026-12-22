## Why

#348: on a computer the 720 px column of P-36 still carries a phone's tab bar at its foot, far from the eye, and the margins stay empty. #381: on the web the house window does not learn the 200 % text size (`fontScale` is 1 in react-native-web), so it runs past the bottom edge.

## What Changes

- From 1024 px the five tabs become a vertical rail in the left margin of the 720 px column (P-42 «A», by delegation). The column keeps its width and center; 360 and 768 px do not change. `src/ui/wide.ts`, `SideNav` in `kit.tsx`, `TabNav` in `Root.tsx`.
- `ConfirmWindow` reads `useTextScale()`, is never taller than the screen, scrolls what does not fit and opens on the roomier side when it fits on neither.
- Tests: `src/ui/wide.test.ts`, `deviceSwitch.test.ts` (formula), Edge `test-wide-desktop.mjs` (new) and `test-local-sign-in.mjs` (the known limit becomes an assertion).

## Non-goals

- List and detail in two columns (P-42 «B» and «C»): follow-up in #348.
- Precios y descuentos and Ayuda (PR #380 is open there).

## Surfaces

`ui`, `documentation`.

## Rollback

Revert the PR; no data nor schema to undo.
