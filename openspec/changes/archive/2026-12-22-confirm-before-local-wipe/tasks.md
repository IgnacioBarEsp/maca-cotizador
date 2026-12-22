## 1. Gate y diseño

- [x] 1.1 #374 creada con historia original, sección enriquecida y bloque pre-propose; en el Project «Residencia MACA 2026». `npm run sdd:ready:propose -- --issue 374`: PASS 13 · FAIL 0 (14 dic).
- [x] 1.2 Regla 0 y ronda 1 de 08: A, B y C a 360 × 800 en `docs/residencia/ux/propuestas/P-40/`; A por delegación, P-40 en `docs/residencia/ux/11-galeria.md`; tarea de crítica externa en `propuestas/P-40/tarea-gemini.md`.

## 2. App

- [x] 2.1 `accountLink.ts`: `confirm-local` en `planLink`, `discardLocal` y `localWarning`.
- [x] 2.2 `useSession.ts`: `localPrompt` antes de retirar el motor; `link(…, { discardLocal })`.
- [x] 2.3 `DeviceScreen.tsx`: ventana de la casa nacida de «Entrar con mi cuenta», que se cierra al volver a abrir Cuenta; `FirstRunWelcome.tsx`: «Entrar y borrar …» bajo su aviso; `accountCopy.ts`: `LOCAL_COPY`.

## 3. Evidencia

- [x] 3.1 Vitest app `--pool=threads` 1273/1273 tras la ronda 2 (nuevo `src/shell/localWipe.test.ts`), `src/flows` 9/9 y `tsc --noEmit` sin errores (14 dic).
- [x] 3.2 Edge: `test-local-sign-in` (nuevo) 4/4, `test-first-run` 1/1, `test-account-roles` 21/21, `test-account-switch` 37/37. `test-device-retention` FAIL también en origin/main (base 0/1): previo, ajeno a este cambio.
- [x] 3.3 Tres mutaciones de `planLink`, todas detectadas: sin `!discardLocal` (1 falla), `unsent >= 0` (1 falla), sin `!deviceId` (2 fallan).
- [x] 3.4 Capturas reales `p40-real-ventana-360.png` y `p40-real-dentro-360.png`.
- [x] 3.5 Crítica externa de Gemini (`INFORME-GEMINI-375.md`): 3 Major atendidos en la ronda 2 de P-40; revisión de código: 1 Major y 4 Minor atendidos (prueba de `describeUnsent`, `unsent = 1`, segundo conteo, «Crear cuenta», 200 %).
- **Sin hacer, cancelada al cerrar (21 dic).** 3.6 Revisión adversarial de otro asiento, con sus dos mitades (código y diseño). **Motivo:** Parcial: la tarea anterior registra 1 Major y 4 Minor atendidos. No quedó escrito un cierre con 0 Blocker y 0 Major, así que no se da por hecha. El código sigue en uso en la app de Android; si se vuelve a tocar, se revisa entonces.

## Cierre administrativo (21 de diciembre de 2026)

Requisito sincronizado; la ventana ahora es una hoja y cambió el texto de sus botones.

La puerta de archivo no pasa y no se cambió ningún `pending` de `readiness.json`: falta evidencia que nunca se tomó.
Se cierra por D-067, con las tareas sin hacer escritas como tales.
