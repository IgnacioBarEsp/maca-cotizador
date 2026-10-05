# Plan de acción vigente

Actualizado: **4 de octubre de 2026**. El tablero conserva tareas, estados y fechas objetivo; esta guía explica el orden.

## Ahora

1. **Cerrar la migración de perfiles (#103) por PR.** El constructor pasó a 1.0.0, y D-042 define cómo se exige la evidencia de los perfiles del ADR-001 en cada change de producto ([E-010](../evidence/E-010-constructor-upgrade-profile-evidence.md)). El ADR #88 ya se integró el 3 de octubre de 2026 por el PR #102.
2. **Registrar el trabajo.** Mantener la bitácora privada de horas reales, las minutas y la evidencia desde cada cambio, no al final del semestre.

## Después de la migración

1. **Modelo y diccionario de datos (#32)** y criterios de aceptación (#36), a partir de las historias de usuario y del protocolo v1 (D-035). Si solo producen diagramas, diccionario y criterios, son changes de diseño: no declaran perfiles técnicos, pero su revisión de superficies registra los que declarará su implementación (D-042). El readiness de #32 declara #103 como dependencia.
2. **Prototipo** para teléfono, tablet y web (#34) y prueba de usabilidad con Mayra y Stephanie (#35). En esa misma sesión revisan lo precargado (los supuestos de precio, los estados del pedido, los turnos y reglas, el envío y la cancelación, el alcance con lo que no incluye y las acciones sin conexión) y se mide la línea base de cinco cotizaciones (#23). MACA también:
   - confirma la retención (D-039);
   - decide la cuenta Apple;
   - hace la sesión de cuentas;
   - da el modelo de la tablet (ADR-001, sección 13).
3. **Congelar el alcance (#37)** sin reducir ninguna promesa interna.

## Inicio de producto

La primera implementación real comienza solo después del ADR, de la migración de perfiles (#103) y de una especificación SDD completa. El orden modular es:
1. catálogo y recetas;
2. cotizador, con ficha de cliente e imagen de referencia;
3. nota y comprobante;
4. pedidos, con canal externo, reglas y avisos;
5. calidad y retención;
6. documentación y entrega.

Las posibilidades condicionadas (catálogo público y enlace de seguimiento) no se intercalan en esta ruta. Solo se evalúan cuando la parte interna esté terminada con margen suficiente.

## Responsabilidad de Ignacio

- Proporcionar las horas reales; el sistema no las estima.
- Tener disponibles teléfono y, si es posible, tablet para las pruebas manuales.
- Preguntar a MACA solo lo que únicamente ella puede decidir, en las sesiones planeadas (D-027). Hoy quedan las decisiones de la sesión del prototipo (#35): retención, cuenta Apple, cuentas y tablet (ADR-001, sección 13).

## Responsabilidad del flujo SDD

- Mantener issue, Project, especificación, pruebas, evidencia e historial enlazados.
- Revisar las seis guías antes de cada archivo mediante `residency-state-review.json`.
- Detener el cierre ante inconsistencia, evidencia faltante o un Blocker o Major de la revisión adversarial.
- En cada change de producto, declarar en el readiness las superficies de producto que toca y entregar la evidencia de esos perfiles. En todo change, declarar la superficie `documentation` y registrar la revisión de superficies (`product-surface-review`); el gate de archivo exige las dos. Una superficie omitida es un Blocker de la revisión adversarial (D-042).
- Si un change crea una spec nueva, redactar su Purpose después del archivo, porque el constructor rechaza el texto que siembra OpenSpec.
- Alimentar gradualmente el reporte final desde evidencia sanitizada.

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
- [Discovery y gates técnicos](../07-technical-discovery.md)
- [ADR-001](../08-architecture-decision.md)
- [Ruta de escalamiento](../09-scaling-path.md)
- [E-010 — constructor 1.0.0 y evidencia de perfiles por change](../evidence/E-010-constructor-upgrade-profile-evidence.md)
- [GitHub Project](https://github.com/users/IgnacioBarEsp/projects/2)
