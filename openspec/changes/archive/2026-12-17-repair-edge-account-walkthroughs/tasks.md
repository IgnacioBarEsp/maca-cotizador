# Evidencia de #447

- [x] 1.1 Verificar incidencia, Project y DoR 13/13.
- [x] 2.1 Ejecutar el cambio de cuenta y guardado con sus cuatro combinaciones de ancho y texto, sin fallos ni casos omitidos.
- [x] 2.2 Ejecutar la retención, revocación y recuperación con IndexedDB cifrado en Edge, sin fallos ni omisiones.
- [x] 3.1 Comprobar controles locales, reversión y revisión independiente.
- [x] 3.2 Verificar el ajuste local P-56 A-R2 con capturas y revisión de código y diseño.
- [x] 3.3 Validar que el diálogo web tenga el nombre accesible exacto de cada pregunta en las dos confirmaciones.

## Resultados del 17 de diciembre de 2026

[Recorridos y revisión visual](../../../../docs/residencia/evidence/E-447-edge.md). DoR 13/13 tras incorporar interfaz. Edge 37/37 y 4/4, cero cancelados y omitidos. App Vitest 1850/1850 y TypeScript PASS. Aislamiento y sesión 209/209 incluidos. Revisión adversarial de código y diseño en contexto independiente, sin Blocker ni Major abiertos.

OpenSpec local 1.6.0, 44/44 antes de archivar. Estado de residencia dirigido al change PASS, 16 fuentes privadas ignoradas. Sin nombre de change hay 23 activos y el control no lo puede inferir. Constructor 1.0.0 con adoption, harness-capabilities y readiness 62/62, incluida la recuperación de transacción interrumpida. Dos ejecuciones de project-os:check sin deriva, paridad y OPSX correctos. Doctor 14 PASS, 0 FAIL, 2 WARN por archivos propios de esta entrega y ausencia de sincronización automática de deuda en doctor. Los 13 SKIP quedan fuera del PASS. El aviso de Git es normalización de CRLF a LF en el índice.

Reversión por cambio completo, sin tocar IndexedDB. Volver a ejecutar Vitest de sesión y almacenamiento y comparar los recorridos en una sesión ficticia nueva. No se añaden paquetes, secretos ni datos de negocio.
