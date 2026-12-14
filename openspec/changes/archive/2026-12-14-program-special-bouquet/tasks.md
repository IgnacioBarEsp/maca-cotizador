# Tareas de program-special-bouquet (#49)

## 1. Implementación

- [x] 1.1 Registrar la línea base y los deltas de `product-quoting` y `product-experience`.
- [x] 1.2 `scratchLines`, `scratchFullCents`, `openScratchQuote` y `scratchCardList` en `quote/repository.ts`.
- [x] 1.3 Pantalla «Ramo especial» con buscador, − y +, pie con precio y saldo; `Stepper allowZero`.
- [x] 1.4 «Armar uno desde cero» en «Por presupuesto» con el monto.
- [x] 1.5 Lista de flores en la tarjeta y «Cambiar la lista de flores».
- [x] 1.6 F-03 en `flows/registry.ts` y `10-flujos.md`; pantalla de prueba (`?especial`) y `scripts/test-special-flow.mjs`.
- [x] 1.7 Ganancia con tope 1.2× al 200 %.
- [x] 1.8 Revisión de Orquestador en Edge: filas quietas al tocar, − cantidad + debajo al 200 %, mismo borrador al volver y filas alineadas.
- [x] 1.9 Revisión adversarial nube #49 (1 Blocker, 1 Major, 5 Minor, 3 Question): enviar un Ramo especial guarda la lista de la tarjeta (B1); el cuadro guarda lo escrito y «0.5» o «.5» cuentan (M1); temporada al reabrir (m1); flor por paquete (m2); la lista escrita dura mientras la app está abierta (m3, en parte). Quedan m4, m5 y Q1–Q3 (ver E-074).
- [x] 1.10 Re-revisión nube #49 (0 Blocker, 0 Major, 3 Minor, 2 Question nuevos): una flor que el editor tiene en dos líneas por unidad sale en una fila con su suma y sus líneas no cambian si su cantidad no cambia (m-N1); el pie y el saldo cuentan los precios de temporada del borrador que «Seguir» reabre (m-N2); una cantidad que no cuenta se marca en el cuadro como en el editor (m-N3); prueba que monta la pantalla de la tarjeta y toca «Ya la mandé» (Q-b). Q-a queda para Edge (ver E-074).

## 2. Evidencia

- [x] 2.1 Demostrar que las pruebas nuevas fallan con el código anterior: se escribieron después del código, y con 76ac84cc fallan 7 de 7 y `SpecialScreen` no existe.
- [x] 2.2 TypeScript y Vitest en App, Shared y Worker, `node --test` y OpenSpec estricto.
- [x] 2.2b Correcciones de 1.9 con pruebas primero: con el código sin arreglar (54655d2) fallan 9 pruebas nuevas en `scratch.test.ts`, `SpecialScreen.test.ts` y `QuoteFlow.test.ts`, y 1 aserción nueva en `format.test.ts`; después pasan. App: TypeScript sin errores y 923 pruebas en 78 archivos.
- [x] 2.2c Correcciones de 1.10 con pruebas primero: con el código sin arreglar (bc76f8da) fallan 6 pruebas nuevas en `scratch.test.ts` (3), `SpecialScreen.test.ts` (1) y `SpecialScreen.render.test.ts` (2); después pasan. La prueba de «Ya la mandé» en `QuoteShareScreen.send.test.ts` falla si se quita `description: sharedDescription` de `QuoteShareScreen.changeStatus` («cambió mientras la enviabas») y pasa con él. App: TypeScript sin errores y 999 pruebas en 82 archivos; OpenSpec estricto 23 de 23.
- [x] 2.3 `sdd:ready:propose` (no corre en la nube: GraphQL bloqueado).
- [x] 2.4 Recorrido de Edge, capturas a 360, 320 y 200 %, y revisión adversarial de código y diseño (Orquestador).
- [x] 2.5 Gate de archivo.

## 3. Preparación del archivo (nube, 14 de diciembre)

- [x] 3.1 Fusionar `nube/49-ramo-especial` (`e469c2f`) sobre `nube/48-archivo` (con `main` 50106f5 y #95): sin choques. Shared 197, Worker 240, App 1067; `tsc` sin errores.
- [x] 3.2 Decidir Q2, m3, m4 y m5 con el criterio de lo más seguro para los datos (diseño); Q1, Q-a y Q3 quedan para la PC.
- [x] 3.3 Llenar `readiness.json`, ensayar el rollback de datos con el validador de `main` y la evaluación de deuda.
