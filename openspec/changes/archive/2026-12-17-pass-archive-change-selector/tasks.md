# Evidencia de #435

## 1. Contrato

- [x] 1.1 Verificar [#435](https://github.com/IgnacioBarEsp/maca-cotizador/issues/435) y su Project. DoR de propuesta sin fallos. Revisar la [base](brownfield-baseline.md) y el [diseño](design.md).

## 2. Ejecución

- [x] 2.1 Un único nombre explícito llega a ambos validadores sin mutar cambios vecinos.
- [x] 2.2 Si residencia o privacidad fallan no corre el constructor. Si falla el constructor se propaga su salida.
- [x] 2.3 Conservar --run-local y --json. Rechazar selector inválido o ambiguo.

## 3. Cierre

- [x] 3.1 Validar perfiles, enlaces, guías, secretos, compatibilidad y reversión.
- [x] 3.2 Revisión adversarial por otro revisor y resolución de bloqueos. Preparar controles de archivo.

## Verificación local del 17 de diciembre de 2026

DeepSeek V4.1 Flash 1214 vía OpenCode Go implementó las dos entradas de npm, el coordinador y su prueba. Pasaron las 33 pruebas previas y las 12 nuevas. El comando real en Windows rechazó inexistente y duplicado. Con el expediente incompleto devolvió 1 y JSON analizable con 6 fallos esperados y mutationPerformed false. Mapa de aceptación válido. Se conservaron los 22 árboles previos de 3380e3d1.

Revisión independiente. 0 Blocker, 0 Major. Dos Minor. La suite inyectada no prueba la entrada de npm, por lo que se comprobó también con el comando real. Para consumir JSON, usar `npm run --silent sdd:ready:archive -- --change pass-archive-change-selector --run-local --json` porque npm añade su propio encabezado.

Con la entrada previa de 3380e3d1 se reprodujo el fallo de selección automática y se comprobaron por separado ambas etapas de #434 con selector explícito. Revertir también el estado generado. Preservar todos los directorios activos.

Se mantienen los dos validadores y la propiedad local del manifiesto. Sin reglas globales nuevas.

La primera comprobación detectó deriva del hash de package.json. project-os:sync actualizó solo esa huella y el identificador de la transacción en el estado generado.

Solo cambian scripts en package.json. No hay dependencias o lockfiles nuevos.

OpenSpec 1.6.0 validó 44/44. Los siete enlaces relativos resolvieron.

DoR 13/13. Seis guías revisadas y 16 carpetas privadas bajo control. Sin valores privados. Constructor 1.0.0 de 71b86233, 62/62 pruebas de capacidades, adopción y preparación, incluida recuperación tras interrupción. Dos ejecuciones de project-os:check sin deriva, OPSX y deuda correctos. Doctor 14 PASS, 0 FAIL, 2 WARN por cambios locales y sincronización GitHub fuera del doctor. Los 13 SKIP corresponden a perfiles inactivos, MCP e índices.

El comando conjunto de archivo con selector explícito y --run-local pasó 20/20, sin excepciones. OpenSpec local sincronizó el delta y archivó el expediente. La evidencia remota corresponde a la PR enlazada desde la incidencia.
