# Plan de acción vigente

Actualizado: **13 de noviembre de 2026**. El tablero conserva tareas, estados y fechas objetivo; esta guía explica el orden.

## Ahora: plan de cierre (D-043)

El trabajo estuvo detenido del 5 de octubre al 13 de noviembre de 2026. Quedan cinco semanas y se mantienen todas las promesas (D-024); el orden es por valor, para que lo que se termine primero ya le sirva a MACA:

| Semana | Bloque | Issues |
|---|---|---|
| 13 a 17 nov | Modelo de datos y criterios de aceptación (change de diseño) | #32, #36 |
| 17 a 24 nov | Base de la app, catálogo y recetas, importación de la lista de insumos y casos de validación del cálculo; revisión de las dependencias Expo (debt-822796e64295) | #40 a #43, #24 |
| 24 nov a 1 dic | Cotizador, ficha de cliente, imagen de referencia y cotización compartida; entorno de prueba desplegado para la sesión y prueba en el Galaxy S21 con dos dispositivos | #45 a #51, #91, #92, #53, #54 |
| 2 o 3 dic | Sesión con Mayra y Stephanie con el cotizador funcionando; si la sesión de cuentas no alcanza, una llamada antes del 5 de diciembre | #35, #23, #37, #34 |
| 3 a 8 dic | Pedidos, pagos, comprobante, agenda, reglas y avisos | #56 a #60, #93 a #96 |
| 8 a 11 dic | Pruebas, seguridad, reportes de temporada, despliegue en las cuentas de MACA, gates de D-041, ensayo de restauración, carga real del catálogo y arranque del piloto | #62, #64, #65, #66 (reportes), #97, #43 |
| 11 a 18 dic | Piloto, manuales, capacitación con la medición posterior y la prueba de tareas reales, reporte final y entrega | #63, #66 (medición), #68 a #72 |

- **Ajuste del 26 de noviembre:** antes del cotizador se rehízo la interfaz con la dirección B (#110, D-045, D-046). El cotizador se construye ya con ese sistema de diseño, entre el 28 de noviembre y el 1 de diciembre ([plan de experiencia](../ux/05-plan-de-experiencia-maca.md)).
- Cada bloque es un change de producto con sus superficies (D-042) y los criterios de su módulo ([11-acceptance-criteria](../11-acceptance-criteria.md)). Cada change con pantallas compara sus capturas con la referencia (D-045).
- Gobierno proporcional: una revisión adversarial por change y merge con el CI en verde.

## La sesión con MACA (2 o 3 de diciembre)

1. **Prueba de usabilidad** con el cotizador funcionando (#35), que sustituye al prototipo separado (#34). En esa misma sesión revisan lo precargado (los supuestos de precio, los estados del pedido, los turnos y reglas, el envío y la cancelación, el alcance con lo que no incluye y las acciones sin conexión) y se mide la línea base de cinco cotizaciones (#23). MACA también:
   - confirma la retención (D-039);
   - decide la cuenta Apple;
   - hace la sesión de cuentas;
   - da el modelo de la tablet (ADR-001, sección 13).
2. **Congelar el alcance (#37)** sin reducir ninguna promesa interna.

## Inicio de producto

La implementación empezó el 13 de noviembre de 2026 con la base y el catálogo ([E-012](../evidence/E-012-product-base-and-catalog.md)), después del ADR, de la migración de perfiles (#103) y del modelo de datos. El orden modular es:
1. catálogo y recetas;
2. cotizador, con ficha de cliente e imagen de referencia;
3. nota y comprobante;
4. pedidos, con canal externo, reglas y avisos;
5. calidad y retención;
6. documentación y entrega.

Las posibilidades condicionadas (catálogo público y enlace de seguimiento) no se intercalan en esta ruta. Solo se evalúan cuando la parte interna esté terminada con margen suficiente.

## Responsabilidad de Ignacio

- Proporcionar las horas reales; el sistema no las estima.
- Tener disponibles teléfono y, si es posible, tablet para las pruebas manuales; el Galaxy S21 desde el 24 de noviembre.
- Agendar la sesión con MACA del 2 o 3 de diciembre y la capacitación (#70) hacia el 15 de diciembre.
- Resolver los trámites del ITESZ (#11 a #14 y #78) antes del 20 de noviembre.
- Preguntar a MACA solo lo que únicamente ella puede decidir, en las sesiones planeadas (D-027). Hoy quedan las decisiones de la sesión del 2 o 3 de diciembre (#35): retención, cuenta Apple, cuentas y tablet (ADR-001, sección 13).

## Responsabilidad del flujo SDD

- Mantener issue, Project, especificación, pruebas, evidencia e historial enlazados.
- Revisar las seis guías antes de cada archivo mediante `residency-state-review.json`.
- Detener el cierre ante inconsistencia, evidencia faltante o un Blocker o Major de la revisión adversarial.
- En cada change de producto, declarar en el readiness las superficies de producto que toca y entregar la evidencia de esos perfiles. En todo change, declarar la superficie `documentation` y registrar la revisión de superficies (`product-surface-review`); el gate de archivo exige las dos. Una superficie omitida es un Blocker de la revisión adversarial (D-042).
- Si un change crea una spec nueva, redactar su Purpose después del archivo, porque el constructor rechaza el texto que siembra OpenSpec.
- Escribir el reporte final como tesis, un capítulo por ciclo SDD, con el plan y el calendario de la [tesis](../tesis/README.md). Cada capítulo se aprueba antes de proponer el siguiente; el capítulo I quedó aprobado el 18 de noviembre (#108).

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
