# Plan de acción vigente

Actualizado: **27 de noviembre de 2026**. El tablero conserva tareas, estados y fechas objetivo. Esta guía explica el orden.

> La residencia se entregó en diciembre de 2026. El plan de esta guía es del 27 de noviembre y queda como historia. El estado al día y el siguiente issue están en [«Empieza aquí»](../README.md#empieza-aquí) (#218). Desde #216 la única fuente de diseño es [08](../ux/08-protocolo-de-diseno.md).

## Ahora: plan de cierre (D-043)

El plan que se acordó el 13 de noviembre llega hasta la entrega del 18 de diciembre. Se mantienen todas las promesas (D-024). El orden y las horas están en el [backlog](../05-backlog-and-hours.md).

| Semana | Bloque | Issues |
|---|---|---|
| 13 a 17 nov | Modelo de datos y criterios de aceptación (change de diseño) | #32, #36 |
| 17 a 24 nov | Base de la app, catálogo y recetas, importación de la lista de insumos y casos de validación del cálculo; revisión de las dependencias Expo (debt-822796e64295) | #40 a #43, #24 |
| 26 nov | Dirección B, catálogo con fotos y receta con − y + | #110, #42 |
| 27 nov a 1 dic | Cotizar desde un ramo con precio final, cliente, compartir e historial. Preparar entorno de prueba, catálogo ficticio y prueba con dos dispositivos con el Galaxy S21 | #112, #45 a #47, #50, #51, #53, #54, #91 |
| 2 o 3 dic | Sesión con MACA para medir los mismos cinco encargos con dos métodos. Si la sesión de cuentas no alcanza, una llamada antes del 5 de diciembre. No se realizó: la sustituyeron D-049 y D-050, y D-052 canceló el cronometraje | #35, #23, #37, #34 |
| 3 a 8 dic | Piloto de Pedidos, pagos, comprobante, agenda Hoy y Mañana y avisos locales | #123, #56 a #60, #93 a #96 |
| 8 a 11 dic | Pruebas, seguridad, reportes de temporada, despliegue en las cuentas de MACA, gates de D-041, ensayo de restauración, carga real del catálogo y arranque del piloto | #62, #64, #65, #66 (reportes), #97, #43 |
| 11 a 18 dic | Piloto, manuales, capacitación con la prueba de tareas reales, reporte final y entrega; la medición posterior se canceló el 11 de diciembre (D-052) | #63, #66, #68 a #72 |

- #112 tiene un recorrido local comprobado, un Worker desplegado en pruebas y un APK x86_64 que arrancó en el emulador. La API ya verificó la sincronización con dos cuentas ficticias y la CPU del Worker. Antes de la sesión queda completar el recorrido autenticado en navegador y Galaxy S21 y preparar los datos ficticios del guion. [E-015](../evidence/E-015-build-quoter.md).
- Por presupuesto, ramo especial e imagen de referencia quedan en el siguiente incremento del cotizador (#48, #49, #92). [Plan de experiencia](../ux/05-plan-de-experiencia-maca.md).
- Cada bloque es un change de producto con sus superficies (D-042) y los criterios de su módulo ([11-acceptance-criteria](../11-acceptance-criteria.md)). Cada change con pantallas sigue [08](../ux/08-protocolo-de-diseno.md) y lleva su «Revisión visual» (#216, que sustituye a D-045).
- Gobierno proporcional: una revisión adversarial por change y merge con el CI en verde.
- El recorrido local de Pedidos está en [E-017](../evidence/E-017-build-orders.md). El Worker se verifica primero en QA. El S21 y el segundo teléfono pertenecen a la comprobación del piloto.

## La sesión con MACA (2 o 3 de diciembre)

Ignacio recaba primero por formulario y videollamada las decisiones reversibles de Pedidos que dependen de MACA. [D-049](../03-decisions.md#confirmación-a-distancia-28-de-noviembre-de-2026).

1. **Prueba de usabilidad** en la app (#35, #34). Se planeaba cronometrar cinco cotizaciones desde un ramo con la hoja y repetir esos encargos con la app (#23); el cronometraje se canceló el 11 de diciembre de 2026 ([D-052](../03-decisions.md#cierre-sin-cronometraje-11-de-diciembre-de-2026)). Después revisar los valores precargados de la [guía 02](<02 PREGUNTAS PARA MACA.md#revisar-lo-precargado>). MACA también:
   - confirma la retención (D-039);
   - decide la cuenta Apple;
   - hace la sesión de cuentas;
   - da el modelo de la tablet (ADR-001, sección 13).
2. **Congelar el alcance (#37)** sin reducir ninguna promesa interna.

## Inicio de producto

La implementación empezó el 13 de noviembre de 2026 con la base y el catálogo ([E-012](../evidence/E-012-product-base-and-catalog.md)), después del ADR, de la migración de perfiles (#103) y del modelo de datos. El orden modular es:
1. catálogo y recetas;
2. cotizador en incrementos, con ficha mínima y tarjeta compartible en #112 e imagen de referencia en #92;
3. nota y comprobante;
4. pedidos, con canal externo, reglas y avisos;
5. calidad y retención;
6. documentación y entrega.

El catálogo público y el acceso a WhatsApp quedaron implementados en la landing. El pase final y el permiso escrito se siguen en #142; la landing se publicó el 10 de diciembre en Cloudflare Pages (#230, [E-049](../evidence/E-049-landing-publicada.md)). El enlace público de seguimiento sigue condicionado a terminar la parte interna. [Estado y fuentes](../01-promise-registry.md#alcance-público).

## Responsabilidad de Ignacio

- Proporcionar las horas reales; el sistema no las estima.
- Tener disponibles el Galaxy S21 y, si es posible, la tablet para las pruebas manuales.
- Agendar la sesión con MACA del 2 o 3 de diciembre y la capacitación (#70) hacia el 15 de diciembre.
- Comprobar el estado de los trámites del ITESZ (#11 a #14 y #78), cuyo objetivo era el 20 de noviembre.
- Preguntar a MACA solo lo que únicamente ella puede decidir, en las sesiones planeadas (D-027). Hoy quedan las decisiones de la sesión del 2 o 3 de diciembre (#35): retención, cuenta Apple, cuentas y tablet (ADR-001, sección 13).

## Responsabilidad del flujo SDD

- Mantener issue, Project, especificación, pruebas, evidencia e historial enlazados.
- Revisar las seis guías antes de cada archivo mediante `residency-state-review.json`.
- Detener el cierre ante inconsistencia, evidencia faltante o un Blocker o Major de la revisión adversarial.
- En cada change de producto, declarar en el readiness las superficies de producto que toca y entregar la evidencia de esos perfiles. En todo change, declarar la superficie `documentation` y registrar la revisión de superficies (`product-surface-review`); el gate de archivo exige las dos. Una superficie omitida es un Blocker de la revisión adversarial (D-042).
- Si un change crea una spec nueva, redactar su Purpose después del archivo, porque el constructor rechaza el texto que siembra OpenSpec.
- Escribir el reporte final como tesis, un capítulo por ciclo SDD, con el plan y el calendario de la [tesis](../tesis/README.md). Cada capítulo cierra con su revisión adversarial. La revisión de Ignacio se realiza sobre la tesis completa.

## No hacer todavía

- Presentar como reglas confirmadas por MACA los valores resueltos sin ella: son supuestos reversibles y ajustes editables que ellas revisan en la prueba del prototipo (D-027).
- Cargar datos personales reales antes de que MACA confirme los plazos de retención (D-029, D-039), o datos reales del negocio antes del ensayo de restauración.
- Copiar recetas, costos, contactos, fotos, audio o datos de salud a Git.
- Contratar un proveedor, activar producción antes de aprobar el ADR o pagar algo fuera de la ruta de escalamiento (D-037).
- Presentar una decisión, un spike o un prototipo como función terminada.

## Fuentes canónicas

- [Decisiones](../03-decisions.md)
- [Backlog y horas](../05-backlog-and-hours.md)
- [Sistema de evidencia](../06-report-evidence-system.md)
- [Tesis de residencia](../tesis/README.md)
- [Plan de experiencia](../ux/05-plan-de-experiencia-maca.md)
- [Discovery y gates técnicos](../07-technical-discovery.md)
- [ADR-001](../08-architecture-decision.md)
- [Ruta de escalamiento](../09-scaling-path.md)
- [E-010 — constructor 1.0.0 y evidencia de perfiles por change](../evidence/E-010-constructor-upgrade-profile-evidence.md)
- [GitHub Project](https://github.com/users/IgnacioBarEsp/projects/2)
