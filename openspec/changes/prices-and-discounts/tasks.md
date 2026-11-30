Issue de origen: [#121](https://github.com/IgnacioBarEsp/maca-cotizador/issues/121). La evidencia de cada tarea se registrará en `docs/residencia/evidence/E-020-prices-and-discounts.md` con su identificador y resultado. Las tareas se marcan al contar con esa evidencia.

## 1. Preparación y cálculo compartido

- [x] 1.1 Incorporar la referencia del gate DoR y registrar la base de pruebas de shared, server y app. Confirmar la revisión de este diseño y preparar un ramo ficticio reproducible de $200.
  - **Evidencia E-020 (1.1)**: gate de #121, revisión, commit del punto de partida y resultados de las tres suites.
- [x] 1.2 Implementar el modelo de precios con dos entradas y el resolvedor común de factores efectivos. Validar límites, porcentajes, base y promoción en el diccionario compartido.
  - **Evidencia E-020 (1.2)**: 80/75 de la semilla, etiqueta libre, razón fraccionaria, nombre con coma, 1.11105 → 1.1111, repetición de cambios de base, factor redondeado a cero y desborde, base única, 11 precios, IDs repetidos y marca inválida. Probar adicional sin factor y redondeo al centavo.
- [x] 1.3 Aplicar la inicialización de registros antiguos a semilla y almacenamiento. Reutilizar el cálculo resuelto en catálogo, rutas de cotización y previsualización.
  - **Evidencia E-020 (1.3)**: la lectura antigua es idempotente al reiniciar, el guardado materializa ambos valores, el otro modo conserva el factor original, y el catálogo y la cotización calculan con los mismos factores que la pantalla.

## 2. Persistencia, contrato y transición

- [x] 2.1 Guardar modo y lista en una operación protegida y documentar forma antigua, forma nueva y patches de reglas. Implementar conflicto recuperable y reintento idempotente.
  - **Evidencia E-020 (2.1)**: guardados offline y convergencia en dos teléfonos, escritura simultánea de modo y lista, cadena propia, ACK perdido, rechazo de par incompleto, vigencia y anticipo conservados, y reinicio en SQLite e IndexedDB.
- [x] 2.2 Versionar push y pull y recuperar la bandeja de clientes anteriores según D4. Mantener el recorrido de pedidos en v3.
  - **Evidencia E-020 (2.2)**: matriz app anterior ↔ Worker v3 y app v3 ↔ Worker anterior, incluidos 426, mantenimiento del outbox, v2 con pedidos, reconciliación de un `opId` ya aplicado y una edición antigua pendiente. Guardar los resultados del contrato, simulador, paths de error y smoke sin datos de petición.
- [x] 2.3 Ensayar la transición y la recuperación de D8 con datos ficticios. Documentar el orden Worker → app, la ventana, el respaldo y la reconciliación de pendientes.
  - **Evidencia E-020 (2.3)**: aprobación del titular de datos, pruebas de migración de ida y rollback, restauración tras interrupción, integridad y revisión de privacidad y retención.

## 3. Pantalla y cotizaciones

- [x] 3.1 Mostrar el modo en la portada y construir la pantalla 2 con el ejemplo real del catálogo, editor de base, ganancia o pérdida y la fila «Forma de calcular».
  - **Evidencia E-020 (3.1)**: prueba de $416 ↔ $360, modo reflejado en Ajustes, adicional a su propio precio, falta de ramo, modo lectura, error al guardar, descarte y cambios offline.
- [x] 3.2 Construir la hoja de la pantalla 3 con nombre, sugerencias, controles porcentuales, factor propio, promociones y estados de guardado. Aplicar el contrato visual y de navegación por teclado.
  - **Evidencia E-020 (3.2)**: alta, edición, baja, reasignación de base, límite, avisos de costo, vibración en los cinco hitos y ausencia de vibración al desactivarla. Prueba positiva y negativa de `designContract.test.ts`.
- [x] 3.3 Capturar en nuevas cotizaciones el modo con las referencias efectivas. Conservar el snapshot al editar, avisar al cambiar de modo y vincular «Usar los precios de hoy» al refresco explícito.
  - **Evidencia E-020 (3.3)**: borrador viejo y nuevo, cambio de modo con factores iguales, actualización con precio manual y automático, motivo preservado, «Hacer otra versión» y rechazo de un cambio en una enviada.

## 4. Excel, documentación y cierre

- [x] 4.1 Cotizar el mismo ramo ficticio en la app y en la copia privada recalculada. Registrar los tres casos de D7 y llevar la tabla sintética al capítulo de resultados de la tesis.
  - **Evidencia E-020 (4.1)**: identificación de copia y versión de app, insumos, factores, importes, diferencias, diagnóstico y enlace al capítulo. El estado queda pendiente si falta la comparación directa.
- [x] 4.2 Actualizar el contrato visual, el diccionario, la decisión D-012, el delta de D-035, los criterios de aceptación y la nota de versión. Revisar la claridad, vigencia, enlaces y acceso a E-020 desde el índice.
  - **Evidencia E-020 (4.2)**: matriz campo/tipo/obligación/dato personal/validación para el modo, precio y referencia, revisión de las fuentes vigentes y enlaces a dos saltos.
- [ ] 4.3 Registrar la comparación visual de pantallas 2 y 3 y la portada en Galaxy S21 y Edge con datos ficticios. Comprobar controles de teclado y lector de pantalla, escala del texto, movimiento reducido y estados cargando, vacío, error y sin conexión.
  - **Evidencia E-020 (4.3)**: capturas, contraste, tamaños de toque, comparación con prototipo y resultados de recorridos en ambos dispositivos.
  - Edge a 360 px registrado. Pendiente el S21 y el cierre de la revisión visual.
- [ ] 4.4 Ejecutar la validación estricta y las suites completas de shared, server y app con typecheck. Obtener la revisión adversarial independiente y corregir todos los Blockers y Majors.
  - **Evidencia E-020 (4.4)**: comandos, resultados y referencia a la revisión con hallazgos clasificados.
  - Validación y suites registradas. Pendiente la revisión adversarial independiente.
- [ ] 4.5 Cerrar las evidencias del plan, dejar `readiness.json` verificable y ejecutar `npm run sdd:ready:archive -- --change prices-and-discounts --run-local`. Resolver cada FAIL antes de archivar y sincronizar las specs.
  - **Evidencia E-020 (4.5)**: referencias y veredicto del gate, ensayo del orden de despliegue, archivo y trazabilidad del PR de cierre.
