## 1. Preparación e infraestructura OpenSpec

- [x] 1.1 Verificar `npm run sdd:ready:propose -- --issue 135` en verde (13/13) y validar `openspec/changes/special-dates-reminders/`.

## 2. Dominio compartido, diccionario y compatibilidad promocional

- [x] 2.1 Propagar `isPromo` y `selected` en `product/shared/src/domain/{pricing,workshop-pricing,quote,dictionary}.ts` con `activeQuotePromo`.
- [x] 2.2 Preservar `selected`/`isPromo`, agregar `selectQuoteReference` y evitar reactivación en `product/app/src/quote/repository.ts` y `ui/QuoteFlow.tsx`.
- [x] 2.3 Implementar **Tarjeta B** (`buildSharedQuote`, `QuoteShareScreen.tsx`) y comprobar las tarjetas habituales.
- [x] 2.4 Probar en `shared` el cálculo y la validación de diccionario, en `app` el repositorio y compartir, y en `server` la ida y vuelta entre dispositivos y el congelado al enviar.

## 3. Fechas especiales, avisos locales e interfaz (Ajustes A y Aviso A)

- [x] 3.1 Implementar catálogo/almacén local `product/app/src/specialDates/dates.ts` y planificador/controlador aislado `specialDates/notifications.ts`.
- [x] 3.2 Ampliar `platform/notifications.ts`, `notifications.native.ts`, `shell/useSession.ts` y `shell/Root.tsx` para programar y abrir avisos `maca-fechas-` sin interferir con `maca-pedidos-`.
- [x] 3.3 Implementar **Ajustes A** en `AjustesScreen.tsx` y **Aviso A** en `SettingsScreen.tsx` y pasar `designContract.test.ts`. Registrar la revisión visual en 4.1 y 4.3.
- [x] 3.4 Añadir pruebas unitarias de fechas, avisos locales y nativos (`dates.test.ts`, `notifications.test.ts`, `notifications.native.test.ts`) y recorrido Edge `scripts/test-special-dates.mjs` (`360×800` y `320×560`).

## 4. Evidencia, revisión adversarial y cierre

- [x] 4.1 Ejecutar Gemma 4 (`cold-open.mjs --orden`) en capturas `E-033`, registrar veredictos y descargar el modelo.
- [x] 4.2 Completar [E-033](../../../../docs/residencia/evidence/E-033-special-dates-reminders.md), guías (`residency-state-review.json`, guía 04, READMEs) y `readiness.json`.
- [x] 4.3 Superar revisión adversarial independiente en código y UX (`0 Blockers, 0 Majors`) y pasar las suites completas de `shared`, `server`, `app`, `export:web:local` y gobernanza raíz.
