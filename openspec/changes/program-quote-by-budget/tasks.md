# Tareas de program-quote-by-budget (#48)

## 1. Implementación

- [x] 1.1 Registrar la línea base y los deltas de `product-quoting` y `product-experience`.
- [x] 1.2 `shared/src/domain/budget.ts`: piso sin promociones, cobro, ramos que entran, 3 más cercanos y último precio cobrado.
- [x] 1.3 `budgetCents` en el borrador, al guardar, al leer y en «Hacer otra versión»; `openBudgetQuote` y `budgetChoices`.
- [x] 1.4 Callar «El precio al 100 % cambió a…» mientras se cobra el monto.
- [x] 1.5 Pantalla «Por presupuesto», encendida en Cotizar, y «Presupuesto · te pasas» en el editor.
- [x] 1.6 F-04 en `flows/registry.ts` y `10-flujos.md`; pantalla de prueba (`?presupuesto`) y `scripts/test-budget-flow.mjs`.
- [x] 1.7 Corregir CA-COT-05, D-012 y HU-04.
- [x] 1.8 Revisión nube: aviso del 100 % bajo el piso normal (m1), fila apilada y cifra con tope al 200 % (m2), E-073 sin espacio fijo (m3), 01-promise-registry y 02-requirements con la regla nueva (m4) y monto que no se entiende (m5). Q1 y Q2 anotadas en design.md.

## 2. Evidencia

- [x] 2.1 Demostrar que las pruebas nuevas fallan con el código de `main`.
- [x] 2.2 TypeScript y Vitest en App, Shared y Worker, `node --test` y OpenSpec estricto.
- [ ] 2.3 `sdd:ready:propose` (no corre en la nube: GraphQL bloqueado).
- [ ] 2.4 Recorrido de Edge, capturas a 360, 320 y 200 %, y revisión adversarial de código y diseño (Orquestador). La revisión nube ya corrió (0/0/5/2, corregidos los 5 Minor); el recorrido con Ramo Jardín y «1.250» sigue pendiente.
- [ ] 2.5 Gate de archivo.

## 3. Preparación del archivo (nube, 14 de diciembre)

- [x] 3.1 Fusionar `sdd/issue-48-budget` (`0a135ae`) sobre `nube/95-archivo`: sin choques.
- [x] 3.2 Q1: último precio por ramo y tamaño; 10-data-model corregido. Q2: sin cambio en #48 (diseño).
- [x] 3.3 Llenar `readiness.json` y la evaluación de deuda limpia.
- [x] 3.4 Fusionar `nube/95-archivo` con `main` (`50106f5`): choque solo en `11-galeria.md`, se conservan P-09 y P-10. Shared 197, Worker 240, App 1028; `tsc` sin errores.
