# Tareas de program-quote-by-budget (#48)

## 1. Implementación

- [x] 1.1 Registrar la línea base y los deltas de `product-quoting` y `product-experience`.
- [x] 1.2 `shared/src/domain/budget.ts`: piso sin promociones, cobro, ramos que entran, 3 más cercanos y último precio cobrado.
- [x] 1.3 `budgetCents` en el borrador, al guardar, al leer y en «Hacer otra versión»; `openBudgetQuote` y `budgetChoices`.
- [x] 1.4 Callar «El precio al 100 % cambió a…» mientras se cobra el monto.
- [x] 1.5 Pantalla «Por presupuesto», encendida en Cotizar, y «Presupuesto · te pasas» en el editor.
- [x] 1.6 F-04 en `flows/registry.ts` y `10-flujos.md`; pantalla de prueba (`?presupuesto`) y `scripts/test-budget-flow.mjs`.
- [x] 1.7 Corregir CA-COT-05, D-012 y HU-04.

## 2. Evidencia

- [x] 2.1 Demostrar que las pruebas nuevas fallan con el código de `main`.
- [x] 2.2 TypeScript y Vitest en App, Shared y Worker, `node --test` y OpenSpec estricto.
- [ ] 2.3 `sdd:ready:propose` (no corre en la nube: GraphQL bloqueado).
- [ ] 2.4 Recorrido de Edge, capturas a 360, 320 y 200 %, y revisión adversarial de código y diseño (Orquestador).
- [ ] 2.5 Gate de archivo.
