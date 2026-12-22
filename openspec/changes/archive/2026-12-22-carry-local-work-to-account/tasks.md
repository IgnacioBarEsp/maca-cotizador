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
- [x] 3.6 Ronda 2 (#384): autor, envío antes de borrar, pagos `append`, lote contestado en partes, copia descartada, registros releídos, ventana con pregunta y dos líneas. Vitest app 1314/1314, `src/flows` 9/9, tsc; server vitest 290/290 con `test/carry-local.test.ts` (Worker real, mezcla completa y colaboradora sin permisos); Edge `test-carry-local` 4/4, `test-local-sign-in` 5/5 (360 × 300), `test-account-switch` 37/37, `test-account-roles` 21/21, `test-wide-desktop` 7/7. `test-first-run` FAIL: «Ver la bienvenida otra vez» ya no existe en `src` tras #380 (Ayuda); ajeno a este cambio.
- [x] 3.5 Crítica de Gemini (`propuestas/P-43/INFORME-GEMINI-384.md`), atendida en P-43 ronda 2.
- **Sin hacer, cancelada al cerrar (21 dic).** 3.7 Revisión adversarial de otro asiento, código y diseño (`propuestas/P-43/tarea-gemini.md`) y revisión adversarial de otro asiento, código y diseño. **Motivo:** Parcial: sus hallazgos, un Blocker entre ellos, están corregidos y probados (`product/app/src/shell/carryLocal.test.ts`, `product/server/test/carry-local.test.ts`). No quedó escrito un cierre con 0 Blocker y 0 Major, así que no se da por hecha. El código sigue en uso en la app de Android; si se vuelve a tocar, se revisa entonces.

## Cierre administrativo (21 de diciembre de 2026)

Requisito sincronizado con el texto real de la hoja. Vale para la app sin las banderas del taller web, que se publica sin la opción de trabajar sin cuenta.

La puerta de archivo no pasa y no se cambió ningún `pending` de `readiness.json`: falta evidencia que nunca se tomó.
Se cierra por D-067, con las tareas sin hacer escritas como tales.
