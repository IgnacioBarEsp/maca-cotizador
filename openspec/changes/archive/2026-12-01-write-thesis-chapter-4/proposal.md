Originating issue: [#122](https://github.com/IgnacioBarEsp/maca-cotizador/issues/122), sub-issue de [#71](https://github.com/IgnacioBarEsp/maca-cotizador/issues/71) (Reporte final, Anexo XXVIII).

Dependencias: #115 (capítulo III), cerrada.

Plan maestro afectado: Residencia MACA 2026 ([backlog y horas](../../../../docs/residencia/05-backlog-and-hours.md)). Las horas están dentro de #71.

## Why

El capítulo IV (Metodología) es el siguiente ciclo de la tesis: describe cómo se trabajó, con qué procedimiento y cómo se valida lo construido (rubro 11 del Anexo XXVIII). El capítulo III quedó aprobado e integrado el 28 de noviembre (#115).

## What Changes

- **Capítulo IV** en [`capitulo-4-metodologia.md`](../../../../docs/residencia/tesis/capitulo-4-metodologia.md):
  - el desarrollo guiado por especificaciones con OpenSpec, el trabajo iterativo y la deuda técnica;
  - el diseño centrado en las usuarias: el rechazo del bloque C4, el plan de experiencia, la dirección B y el contrato visual;
  - el procedimiento de un cambio con un ejemplo archivado;
  - las herramientas de gestión, la integración continua y el sistema de evidencia;
  - el cronograma y la estrategia de validación, distinguiendo lo hecho de lo programado.
- **Referencias:** las del capítulo en APA 7 con su verificación, en [`referencias.md`](../../../../docs/residencia/tesis/referencias.md).
- Plan de la tesis, historia y guía 04 actualizados.

## Capabilities

### New Capabilities

- Ninguna.

### Modified Capabilities

- `residency-thesis`: agrega el contenido mínimo del capítulo IV y la regla de separar lo hecho de lo programado sin inventar horas reales.

## Impact

- **Documentación:** un capítulo nuevo y la lista de referencias.
- **GitHub:** #122 y su item del Project; el PR cierra #122. #71 sigue abierta hasta la entrega.
- **Riesgos:**
  - atribuciones a fuentes que no las dicen: fichas y revisión adversarial;
  - presentar como hecho lo programado: cada afirmación remite a su evidencia;
  - datos privados: barrido antes del commit.
- **Rollback:** revertir el PR; solo hay documentación.
- **No objetivos:** los capítulos V y VI, los resultados medidos de la sesión y del piloto, y la compilación final a PDF.
