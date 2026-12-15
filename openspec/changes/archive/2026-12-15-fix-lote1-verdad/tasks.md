## 1. Gate y diseño

- [x] 1.1 #399 enriquecida con historia original, sección enriquecida y bloque pre-propose; en el Project «Residencia MACA 2026». `npm run sdd:ready:propose -- --issue 399`: sin FAIL (14 dic).
- [x] 1.2 Lista V1 a V19 comprobada en el código: `docs/residencia/ux/propuestas/aspecto-general/V-LISTA-LOTE1.md`.
- [x] 1.3 P-44 en `docs/residencia/ux/11-galeria.md`: decisión del equipo, que manda sobre 08.

## 2. App, con prueba que falla antes en lo de dinero y datos

- [x] 2.1 Cobro: «Falta $X» arriba, «Guardar pago» lleno y bloqueado, «Pago de $X anotado · Saldo $Y», atajos con cifra, «Saldo $0.00».
- [x] 2.2 Cancelación (V2): prueba roja y luego verde en `order/payments.test.ts`; el detalle muestra «Pagado» y el acuerdo; la hoja, folio y lo pagado.
- [x] 2.3 Guardado (#399, V3, V4): pruebas rojas y luego verdes en `ui/saveStatus.test.ts`; `savingInput` es común a la barra y a Ajustes; la web escucha `offline`.
- [x] 2.4 Importes (E2): prueba roja y luego verde en `catalog/format.test.ts`; el precio editable se reformatea al salir; `pricingMoney` usa `formatMoney`.
- [x] 2.5 Acceso (V10): un mensaje por causa y el error se borra al cambiar de paso (`floristError.test.ts`, `passwordReset.test.ts`).
- [x] 2.6 Apartar (V7): «Sugerido $X» y una sola salida llena.
- [x] 2.7 Precios (V5, V9): prueba roja y luego verde en `shared/test/workshop-pricing.test.ts`, `pricingPreview.test.ts` y `labels.test.ts`; «Descartar cambios» probado en `SettingsScreen.test.ts`.
- [x] 2.8 Cantidad (V13): `stepperTyped` con su prueba. «Precios de temporada» solo con precios de temporada (V6). Texto de «Olvidé mi clave» (V17).
- [x] 2.9 Fixture y scripts de captura (V1, V9, V13, V14, V18), y la parte nueva `capturar-aspecto-humo.mjs`.

## 3. Evidencia

- [x] 3.1 Vitest app 1377/1377, shared 332/332 y server 290/290; `tsc --noEmit` limpio en los tres (14 dic, después de atender a Fable y Astra).
- [x] 3.2 Recaptura a 360 × 800 y pares de antes y después en `docs/residencia/ux/propuestas/aspecto-general/lote1/`.
- [x] 3.2b Recorridos Edge: order-detail, order-receipt, order-conversion, payment-recovery, lock-sheets, settings-routes, settings-undo, account-roles, local-sign-in, first-run, carry-local, device-retention, price-flow, tutorial-precios, quote-editor y special-flow en PASS (16/16). Línea base de origin/main en verde para los 8 que hubo que ajustar: todas sus fallas venían de los textos y formatos nuevos, y en ningún caso de la app.
- [x] 3.3 Prueba de humo del piloto (`MACA_ASPECTO_SOLO=humo`): una sola sesión con cuenta, 22 de 22 PASS y cifras exactas desde el total.
- [x] 3.3b Veredicto de Fable y revisión de Astra: 5 Blocker y 9 Major atendidos, cada arreglo de dinero o de datos con su prueba roja antes del arreglo. Respuesta en `docs/residencia/ux/propuestas/aspecto-general/V-LISTA-LOTE1.md`. Los 16 recorridos Edge vuelven a pasar.
- [x] 3.3c R2 de Fable, «VERIFICAR EN CÓDIGO»: 9 puntos de dinero y guardado contestados con evidencia. Hay dos arreglos con su prueba roja: el saldo a favor se confirma y los textos de guardado siguen la lista cerrada. Las 12 preguntas de los lotes 3 a 6 se contestaron fuera del repositorio (`RESPUESTAS-VERIFICAR.md` del equipo rojo). La prueba de humo da 25 de 25.
- [x] 3.3d Segunda revisión de Astra (R2): 2 Blocker y 9 Major corregidos con su prueba roja. Las pruebas C pulsan el botón dibujado y la prueba de humo acota cada aserción (26 de 26). 15 recorridos Edge en verde.
- [x] 3.3e Revisión definitiva de Astra sobre `ff5ba7de`: A, 2, 8, 14/Q, N, O y P corregidos con su prueba roja. La lectura pendiente pasó a ser estado de la sesión, y la prueba de humo termina con error si falla una cifra. El punto 6 sigue la decisión de Fable: «Sin conexión» a secas.
- [x] 3.3f Tercera revisión (Reemplazo Astra, R3): Major 2 (agenda y cancelado) y Minors R, S, T corregidos, cada uno con su prueba roja.
- [x] 3.4 Segunda revisión adversarial de Astra y aceptación de Fable, con sus dos mitades (código y diseño). Evidencia: R2, R3 y la QA del PR (R4, 0 Blocker y 0 Major sobre `1a970b5f`) en `RedTeam-MACA/REVISION-R4.md`, más la respuesta de cierre en `V-LISTA-LOTE1.md`.
