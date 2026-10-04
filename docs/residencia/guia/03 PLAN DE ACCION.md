# Plan de acción vigente

Actualizado: **3 de octubre de 2026**. El tablero conserva tareas, estados y fechas objetivo; esta guía explica el orden.

## Ahora

1. **Cerrar el ADR #88 por PR.** El [ADR-001](../08-architecture-decision.md) se aprobó el 3 de octubre de 2026, después de los micro-spikes ([E-009](../evidence/E-009-production-architecture-spikes.md)), de la revisión adversarial, que cerró sin Blockers ni Majors, y de las dos pruebas de Ignacio en el Galaxy S21.
2. **Registrar el trabajo.** Mantener la bitácora privada de horas reales, las minutas y la evidencia desde cada cambio, no al final del semestre.

## Después del ADR

1. **Migrar los perfiles de evidencia (D-038)** en un change explícito, con su propio issue, porque el constructor actual solo acepta los perfiles de bootstrap. #32 depende de esa migración.
2. **Modelo y diccionario de datos (#32)** y criterios de aceptación (#36), a partir de las historias de usuario y del protocolo v1 (D-035).
3. **Prototipo** para teléfono, tablet y web (#34) y prueba de usabilidad con Mayra y Stephanie (#35). En esa misma sesión revisan lo precargado (los supuestos de precio, los estados del pedido, los turnos y reglas, el envío y la cancelación, el alcance con lo que no incluye y las acciones sin conexión) y se mide la línea base de cinco cotizaciones (#23). MACA también:
   - confirma la retención (D-039);
   - decide la cuenta Apple;
   - hace la sesión de cuentas;
   - da el modelo de la tablet (ADR-001, sección 13).
4. **Congelar el alcance (#37)** sin reducir ninguna promesa interna.

## Inicio de producto

La primera implementación real comienza solo después del ADR y de una especificación SDD completa. El orden modular es:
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
- [GitHub Project](https://github.com/users/IgnacioBarEsp/projects/2)
