# Tareas de program-delivery-shifts-zones (#95)

## 1. Implementación (parte 1)

- [x] 1.1 Registrar la línea base y los deltas de `product-data-model` y `product-orders`.
- [x] 1.2 Validar `off`, `replacedBy`, `lastWeekdays` y el inicio antes del fin en `isShift`.
- [x] 1.3 Operaciones por fila, igualar días que reemplaza y turno nuevo al cambiar horas con pedidos.
- [x] 1.4 Exigir `baseRevision` en el Worker para turnos, zonas y fechas, y encadenarla en el motor.
- [x] 1.5 Reaplicar sobre la lista nueva ante `stale_revision` y guardar las preguntas.
- [x] 1.6 Que el asistente no ofrezca turnos apagados ni en fechas sin envío.

## 2. Parte 2 (pantallas)

- [ ] 2.1 Agregar F-18 a `10-flujos.md` y a `flows/registry.ts` cuando `nube/262b-cambio-cuenta` deje `registry.ts`.
- [ ] 2.2 Programar «Días y horas de envío» y «Zonas de envío» con sus hojas, según `prototipo-b-ronda2.html`.
- [ ] 2.3 Mostrar el aviso de pedidos apartados con «Ver pedidos» y «Deshacer», y la pregunta bajo la fila.
- [ ] 2.4 Actualizar las pantallas de prueba (`scripts/fixtures/settings-routes.tsx`) en el mismo commit que lea campos nuevos.

## 3. Evidencia

- [x] 3.1 Demostrar que las pruebas nuevas fallan con el código de `main`.
- [x] 3.2 Ejecutar TypeScript y Vitest en App, Shared y Worker, `node --test` y OpenSpec estricto.
- [ ] 3.3 `sdd:ready:propose` (no corre en la nube: GraphQL bloqueado).
- [ ] 3.4 Capturas a 360, 320 y 200 % y revisión adversarial de código y diseño (Orquestador).
- [ ] 3.5 Gate de archivo.
