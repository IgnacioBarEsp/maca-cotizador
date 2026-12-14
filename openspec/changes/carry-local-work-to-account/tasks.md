## 1. Gate y diseño

- [x] 1.1 #374 reabierta para la opción B de P-40, con bloque pre-propose de este change en un comentario; `npm run sdd:ready:propose -- --issue 374`: PASS 13 · FAIL 0 (14 dic).
- [x] 1.2 Ronda 1 de 08: A, B y C a 360 × 800 en `docs/residencia/ux/propuestas/P-43/`; A por delegación, P-43 en `docs/residencia/ux/11-galeria.md`; tarea de crítica en `propuestas/P-43/tarea-gemini.md`.

## 2. App

- [x] 2.1 `accountLink.ts`: `carryLocal` en `planLink`, `CARRIED`, `describeCarry`, `carryLocalWork`, `CARRY_REVOKED`.
- [x] 2.2 `useSession.ts`: `localPrompt` con `left` y `canCarry`; `link(…, { carryLocal })` copia antes de `switchAccount` con `restore`.
- [x] 2.3 `DeviceScreen.tsx` y `FirstRunWelcome.tsx`: «Llevarlo a mi cuenta» primero; `accountCopy.ts`: `carry`, `carryLabel`, `carryNote`, `left`.

## 3. Evidencia

- [x] 3.1 Vitest app `--pool=threads` 1287/1287 (nuevo `src/shell/carryLocal.test.ts`, 10 pruebas: cortes en cada escritura, reintento, fusión con lo apartado, revocado), `src/flows` 9/9 y `tsc --noEmit` sin errores (14 dic).
- [x] 3.2 Edge en puerto aleatorio: `test-carry-local` (nuevo) 1/1 con la clienta enviada una vez como el dispositivo nuevo, `test-local-sign-in` 4/4, `test-first-run` 1/1, `test-account-switch` 37/37.
- [x] 3.3 Mutaciones sobre `carryLocalWork`: sin reescribir `deviceId` (2 fallan), sin saltar `opId` ya copiado (2 fallan), llevando todo sin filtro (7 fallan). Las tres detectadas.
- [x] 3.4 `openspec validate carry-local-work-to-account --strict`: válido (14 dic).
- [ ] 3.5 Crítica de Gemini (`propuestas/P-43/tarea-gemini.md`) y revisión adversarial de otro asiento, código y diseño.
