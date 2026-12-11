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

## 2. Evidencia

- [x] 2.1 Demostrar que las pruebas nuevas fallan con el código anterior: se escribieron después del código, y con 76ac84cc fallan 7 de 7 y `SpecialScreen` no existe.
- [x] 2.2 TypeScript y Vitest en App, Shared y Worker, `node --test` y OpenSpec estricto.
- [ ] 2.3 `sdd:ready:propose` (no corre en la nube: GraphQL bloqueado).
- [ ] 2.4 Recorrido de Edge, capturas a 360, 320 y 200 %, y revisión adversarial de código y diseño (Orquestador).
- [ ] 2.5 Gate de archivo.
