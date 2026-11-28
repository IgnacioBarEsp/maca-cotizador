Originating issue: [#115](https://github.com/IgnacioBarEsp/maca-cotizador/issues/115), sub-issue de [#71](https://github.com/IgnacioBarEsp/maca-cotizador/issues/71) (Reporte final, Anexo XXVIII).

Dependencias: ninguna abierta.

Plan maestro afectado: Residencia MACA 2026 ([backlog y horas](../../../../docs/residencia/05-backlog-and-hours.md)). Las horas están dentro de #71.

## Why

El capítulo III (Marco teórico) es el siguiente ciclo de la tesis: fundamenta las decisiones del sistema y presenta cada herramienta con qué es, su origen y por qué se eligió (rubro 10 del Anexo XXVIII). El capítulo II quedó aprobado el 27 de noviembre (#113).

## What Changes

- **Capítulo III** en [`capitulo-3-marco-teorico.md`](../../../../docs/residencia/tesis/capitulo-3-marco-teorico.md):
  - fundamentos: cotización y precio a partir del costo, diseño centrado en el usuario y usabilidad, aplicaciones locales primero y sincronización, privacidad y protección local, y la ley de datos personales de 2025;
  - herramientas, con la Tabla 3.1 de versiones tomadas de los `package.json`.
- **Referencias:** las del capítulo en APA 7 con su verificación, en [`referencias.md`](../../../../docs/residencia/tesis/referencias.md). Se retira Kotler y Armstrong (2018), reservada para este capítulo sin página verificada; la fuente del precio por costo es OpenStax, sección 12.3.
- Plan de la tesis, historia y guía 04 actualizados.

## Capabilities

### New Capabilities

- Ninguna.

### Modified Capabilities

- `residency-thesis`: agrega el contenido mínimo del capítulo III y la regla de no reproducir los factores de la empresa ni afirmar cumplimiento legal.

## Impact

- **Documentación:** un capítulo nuevo y la lista de referencias.
- **GitHub:** #115 y su item del Project; el PR cierra #115. #71 sigue abierta hasta la entrega.
- **Riesgos:** atribuciones a fuentes que no las dicen (dos revisiones adversariales y verificación en la web); presentar decisiones técnicas como cumplimiento legal (la sección 3.2.5 se limita al texto de la ley); datos privados (factores por referencia a D-012 y barrido).
- **Rollback:** revertir el PR; solo hay documentación.
- **No objetivos:** los capítulos IV a VI; la compilación final a PDF; asesoría legal.
