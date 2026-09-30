# Plan de acción vigente

Actualizado: **29 de septiembre de 2026**. El tablero conserva tareas, estados y fechas objetivo; esta guía explica el orden.

## Ahora

1. **Cerrar el change #90.** Archivar e integrar por PR. Al integrarse se cierran #22, #29 y #30. Por la decisión D-027 ya no se envía el Google Form ni se pide acceso al Sheet; las preguntas se resolvieron con evidencia o por diseño (guía [02](<02 PREGUNTAS PARA MACA.md>)).
2. **Registrar el trabajo.** Mantener la bitácora privada de horas reales, las minutas y la evidencia desde cada cambio, no al final del semestre.

## Después del change #90

1. **ADR #88** de arquitectura universal, con los insumos y gates nuevos del [discovery](../07-technical-discovery.md). Es posible que requiera micro-spikes con datos ficticios.
2. **Modelo y diccionario de datos (#32)** y criterios de aceptación (#36), a partir de las historias de usuario.
3. **Prototipo** para teléfono, tablet y web (#34) y prueba de usabilidad con Mayra y Stephanie (#35). En esa misma sesión revisan lo precargado (estados, turnos y alcance) y se mide la línea base de cinco cotizaciones (#23).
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
- Preguntar a MACA solo lo que únicamente ella puede decidir, en las sesiones planeadas (D-027). Hoy solo quedan los plazos de retención, en la capacitación (#70).

## Responsabilidad del flujo SDD

- Mantener issue, Project, especificación, pruebas, evidencia e historial enlazados.
- Revisar las seis guías antes de cada archivo mediante `residency-state-review.json`.
- Detener el cierre ante inconsistencia, evidencia faltante o un Blocker o Major de la revisión adversarial.
- Alimentar gradualmente el reporte final desde evidencia sanitizada.

## No hacer todavía

- Presentar como reglas confirmadas por MACA los valores resueltos sin ella: son supuestos reversibles y ajustes editables que ellas revisan en la prueba del prototipo (D-027).
- Cargar datos reales de clientes antes de que MACA confirme los plazos de retención (D-029).
- Copiar recetas, costos, contactos, fotos, audio o datos de salud a Git.
- Contratar un proveedor o activar producción antes del ADR.
- Presentar una decisión, un spike o un prototipo como función terminada.

## Fuentes canónicas

- [Decisiones](../03-decisions.md)
- [Backlog y horas](../05-backlog-and-hours.md)
- [Sistema de evidencia](../06-report-evidence-system.md)
- [Discovery y gates técnicos](../07-technical-discovery.md)
- [GitHub Project](https://github.com/users/IgnacioBarEsp/projects/2)
