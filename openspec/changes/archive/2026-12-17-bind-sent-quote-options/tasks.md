# Evidencia de #437

## 1. Contrato

- [x] 1.1 Verificar [#437](https://github.com/IgnacioBarEsp/maca-cotizador/issues/437) y su Project. DoR de propuesta sin fallos. Revisar la [base](brownfield-baseline.md) y el [diseño](design.md).

## 2. Ejecución

- [x] 2.1 Resolver la identidad exacta de taller, propuesta, versión, opción y variante con precio en centavos. Una consulta no altera lo aceptado. Rechazar una versión ajena u obsoleta y una segunda elección contradictoria.
- [x] 2.2 Una copia cambia la identidad y no hereda aceptación. Congelar los valores enviados y rechazar identidades inválidas o duplicadas.
- [x] 2.3 Reservar un folio por versión en el taller. Reintentar la misma operación sin duplicar. Rechazar colisiones, vincular una sola vez y conservar el historial de anulación sin reutilización.

## 3. Cierre

- [x] 3.1 Validar perfiles, enlaces, guías, secretos, compatibilidad y reversión.
- [x] 3.2 Revisión adversarial por otro revisor y resolución de bloqueos. Preparar controles de archivo.

## Verificación local del 17 de diciembre de 2026

DeepSeek V4.1 Flash 1214 mediante OpenCode Go. La primera entrega no exigía aceptación al vincular y se descartó. La segunda pasó seis pruebas pero falló al repetir la aceptación con precio cambiado y al vincular otra opción al mismo pedido. Se reprodujo también el rechazo de una aceptación válida tras un viaje de ida y vuelta por JSON. Se devolvieron los fallos al mismo implementador. Las pruebas finales cubren claves completas, importe, copia, reserva, reintento, conflicto y anulación. Se conserva la decisión vinculada y la instantánea de opciones. No hay conectores de persistencia. En d636b8e0 pasaron tipos, 6/6 pruebas aisladas y 350/350 compartidas. Contrato de flujos de la app 9/9. Residencia y coordinador 45/45.

Revisión independiente en contexto limpio sobre el contrato y su tira. Se registraron dos Major por opción y precio, dos Minor por lectura repetida del importe y por fecha de la línea base. La segunda revisión confirmó las cuatro correcciones en Vitest y Node con y sin serialización. 0 Blocker y 0 Major. Un Minor adicional en el límite con persistencia. Cuando el llamador introduce objetos mutables recién deserializados en vez de estados del módulo, pueden conservarse referencias mutables. Antes de conectar un escritor se debe reconstruir y validar el estado inmutable completo. La igualdad por valor al vincular no valida un almacén.

El árbol 0a9d9915 sin la nueva pareja de archivos pasó 341/341. No hay migración y el módulo solo se importa desde su prueba. La extracción de integración 601b835f con #439 y sin #437 pasó tipos y 344/344.

La tira prevista y las mediciones reales se registran por separado en 10-flujos. El contrato en memoria exige que un adaptador lea el estado vigente y garantice la transacción por taller antes de adoptar el módulo.

Las pruebas de #434 y el nuevo módulo cubren etapas distintas. La primera proyecta una opción recibida y el segundo fija su identidad. Ninguna demuestra selección en pantallas, sincronización o bloqueo transaccional en dos dispositivos.

Sin cambios a dependencias ni lockfiles. WARN de instalación offline en la app por versiones transitivas obsoletas de glob 11.1.0 y 13.0.7, preexistentes y fuera del cambio.

OpenSpec 1.6.0 validó 44/44. Los siete enlaces relativos del expediente resolvieron.

DoR 13/13. Seis guías revisadas y 16 carpetas privadas bajo control. Sin valores privados. Constructor 1.0.0 de 71b86233, 62/62 pruebas de capacidades, adopción y preparación, incluida recuperación tras interrupción. Dos ejecuciones de project-os:check sin deriva, OPSX y deuda correctos. Doctor 14 PASS, 0 FAIL, 2 WARN por cambios locales y sincronización GitHub fuera del doctor. Los 13 SKIP corresponden a perfiles inactivos, MCP e índices.

El comando conjunto de archivo con selector explícito y --run-local pasó 20/20, sin excepciones. OpenSpec local sincronizó el delta y archivó el expediente. La evidencia remota corresponde a la PR enlazada desde la incidencia.
