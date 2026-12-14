# Tareas de program-delivery-shifts-zones (#95)

## 1. Implementación (parte 1)

- [x] 1.1 Registrar la línea base y los deltas de `product-data-model` y `product-orders`.
- [x] 1.2 Validar `off`, `replacedBy`, `lastWeekdays` y el inicio antes del fin en `isShift`.
- [x] 1.3 Operaciones por fila, igualar días que reemplaza y turno nuevo al cambiar horas con pedidos.
- [x] 1.4 Exigir `baseRevision` en el Worker para turnos, zonas y fechas, y encadenarla en el motor.
- [x] 1.5 Reaplicar sobre la lista nueva ante `stale_revision` y guardar las preguntas.
- [x] 1.6 Que el asistente no ofrezca turnos apagados ni en fechas sin envío.

## 2. Parte 2 (pantallas)

- [x] 2.1 Agregar F-18 a `10-flujos.md` y a `flows/registry.ts` cuando `nube/262b-cambio-cuenta` deje `registry.ts`.
- [x] 2.2 Programar «Días y horas de envío» y «Zonas de envío» con sus hojas, según `prototipo-b-ronda2.html`.
- [x] 2.3 Mostrar el aviso de pedidos apartados con «Ver pedidos» y «Deshacer», y la pregunta bajo la fila.
- [x] 2.4 Actualizar las pantallas de prueba (`scripts/fixtures/settings-routes.tsx`) en el mismo commit que lea campos nuevos.

## 2b. Revisión en la nube (11 de diciembre)

- [x] 2b.1 M1: guardar las operaciones por `opId` de cada escritura, para que dos escrituras con el mismo parche se reapliquen cada una.
- [x] 2b.2 m1: olvidar las operaciones de escrituras que el Worker ya aceptó, y corregir E-072.
- [x] 2b.3 M2: volver a horas que una fila anterior tenía la enciende sin agregar fila; el aviso de tope no pide quitar un turno que no existe.
- [x] 2b.4 M2, salida general: D-057, decidida por delegación. Las filas anteriores escondidas no cuentan en los 10 turnos a la vista y se guardan hasta 30, sin borrar ni compactar; el Worker valida lo mismo.
- [x] 2b.5 Recorrido en Edge del aviso de tope y de la fila que vuelve (la nube no tiene navegador). Incluye los dos avisos de D-057, el «Deshacer» de m-N1, la pregunta de lista llena tras un «Deshacer» reaplicado (m-N2) y, en Tu cuenta, la fila de un ajuste perdido al restaurar con turnos, fechas o zonas (m-B) a 360 × 800 y a 320 × 640 con texto al 200 %.
- [x] 2b.6 N1 de la re-revisión: reaplicar en el orden de guardado, aunque la tienda liste los conflictos en otro orden (IndexedDB por `opId`).
- [x] 2b.7 m-N1 de la re-revisión: el «Deshacer» de una fila que volvió cuenta solo los pedidos tomados desde el cambio.
- [x] 2b.8 m-N2 de la segunda re-revisión: un «Deshacer» de horas reaplicado que dejaría 11 turnos a la vista se vuelve la pregunta de lista llena, y una escritura reaplicada que el validador rechaza ya no corta el reintento de las siguientes.
- [x] 2b.9 m-N3 de la segunda re-revisión: 10-flujos cuenta las acciones y las de confirmar como el registro (47 y 20 entonces; 48 y 21 desde que la ronda 3 de #262 sumó «Borrar sin verlo»), y una prueba lo compara; D-057 dice con la verdad cuándo 30 filas caben en 16 KB, con prueba; una prueba cubre la fila escondida que vuelve con 10 a la vista.
- [x] 2b.10 m-C de la tercera re-revisión (regresión de m-N2): el reintento deja pasar `LocalWriteScopeError` y cualquier error que no sea un rechazo de la escritura (`DeliveryRefusedError`); la escritura que no se reaplicó vuelve a su lugar en el meta, sin sus preguntas, y la siguiente pasada la reaplica.
- [x] 2b.11 m-B de la tercera re-revisión: un ajuste perdido al restaurar muestra sus turnos, días sin envío y zonas, y manda a «Días y horas de envío», «Zonas de envío», «Reglas de tus cotizaciones» o «Ajustes» según lo que cambió (P-18 B, ronda 4 en la galería).
- [x] 2b.12 Q1 de la cuarta re-revisión: si la lista se mueve bajo el candado durante el reintento (un pull entre la lectura y el candado), la escritura no se consume: vuelve a planearse sobre la lista nueva hasta 3 veces en la misma pasada; si sigue moviéndose, vuelve a su lugar en el meta sin sus preguntas y la siguiente sincronización la reintenta aunque no traiga conflictos nuevos (`hasDeliveryRetries`). En pantalla sigue siendo el rechazo «Los turnos cambiaron mientras guardabas».
- [x] 2b.13 Re-revisión del arreglo Q1 (m-1 y m-2) y nit 5 de la cuarta re-revisión: la escritura reenviada toma su lugar en el meta; la pasada que reintenta por un pendiente redibuja; el dato de un ajuste de envío perdido dice el camino «Ajustes › Reglas de tus cotizaciones › …».

## 2c. Preparación del archivo (nube, 14 de diciembre)

- [x] 2c.1 Fusionar `sdd/issue-262-account-switch` archivado (`e93eea0`): choque solo en `evidence/README.md`, se conservan E-063 y E-072.
- [x] 2c.7 Fusionar `main` (`50106f5`, con #262 y #222 archivados): choque solo en `11-galeria.md`, se conservan P-10 y P-11. Shared 186, Worker 240, App 1009; `tsc` sin errores.
- [x] 2c.2 Q-N1: la entrada de un guardado que espera el candado no se poda ni se confunde, y vuelve si se pierde (D-059; 2 pruebas en `product/server/test/delivery.test.ts`).
- [x] 2c.3 Q-1: tope de 5 pasadas paradas por escritura; el aviso de conflicto se queda y las operaciones no se borran (D-059; 2 pruebas).
- [x] 2c.4 Llenar `readiness.json` con las revisiones y el riesgo de D-057 en el rollback.
- [x] 2c.5 Revisión independiente de D-059: Major 1 (preguntas bajo el mismo candado) y Major 2 (prueba de Q-N1 sin depender del respaldo) corregidos con prueba.
- [x] 2c.6 Re-revisión de D-059: APROBADO. Su Minor (un guardado en pantalla entre la lectura del reintento y su escritura dejaba la escritura como aviso suelto) y su Nit (un error de la tienda tapaba el del motor; una escritura encolada podía reaplicarse dos veces) corregidos con prueba.

## 3. Evidencia

- [x] 3.1 Demostrar que las pruebas nuevas fallan con el código de `main`.
- [x] 3.2 Ejecutar TypeScript y Vitest en App, Shared y Worker, `node --test` y OpenSpec estricto.
- [x] 3.3 `sdd:ready:propose` (no corre en la nube: GraphQL bloqueado). Corrido en la PC el 13 de diciembre: PASS 13 de 13.
- [ ] 3.4 Capturas a 360, 320 y 200 % y revisión adversarial de código y diseño (Orquestador).
- [ ] 3.5 Gate de archivo.
