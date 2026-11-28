Originating issue: [#113](https://github.com/IgnacioBarEsp/maca-cotizador/issues/113), sub-issue de [#71](https://github.com/IgnacioBarEsp/maca-cotizador/issues/71) (Reporte final, Anexo XXVIII).

Dependencias: ninguna abierta. Resuelve [#12](https://github.com/IgnacioBarEsp/maca-cotizador/issues/12) (asignación del asesor interno).

Plan maestro afectado: Residencia MACA 2026 ([backlog y horas](../../../../docs/residencia/05-backlog-and-hours.md)). Las horas están dentro de #71.

## Why

El capítulo II (Marco contextual) es el siguiente ciclo de la tesis. Describe la empresa, su proceso actual y el puesto del residente (rubro 6 del Anexo XXVIII). Ignacio aprobó el borrador el 27 de noviembre de 2026, después de una revisión adversarial independiente.

Esa revisión encontró que ocho documentos del repositorio afirman que el título registrado se conserva, aunque falta la confirmación del asesor interno. El ITESZ ya asignó al asesor, pero #12 seguía abierto.

## What Changes

- **Capítulo II** en [`capitulo-2-marco-contextual.md`](../../../../docs/residencia/tesis/capitulo-2-marco-contextual.md):
  - la empresa, su giro, ubicación, mercado, organización y roles;
  - el proceso actual de cotización y pedidos, con sus registros y reglas publicadas;
  - la problemática del capítulo I en ese contexto;
  - el sector: microempresas, floricultura y digitalización;
  - el área de intervención y el puesto del residente (Tabla 2.8, con el asesor interno y la carrera).
- **Referencias:** las entradas nuevas en APA 7, su tabla de verificación y las fuentes consultadas que no se usaron, en [`referencias.md`](../../../../docs/residencia/tesis/referencias.md).
- **Título registrado:** los ocho lugares que afirmaban que se conserva dicen ahora que está pendiente de confirmación del asesor interno.
- **Asesor interno:** se registra en el plan de la tesis y en la guía 05, y #12 se cierra.
- Plan de la tesis, historia y guía 04 actualizados.

## Capabilities

### New Capabilities

- Ninguna.

### Modified Capabilities

- `residency-thesis`: agrega el contenido mínimo del capítulo II y la regla de que el título registrado no se da por confirmado sin el asesor interno.

## Impact

- **Documentación:** un capítulo nuevo, la lista de referencias y ocho correcciones puntuales.
- **GitHub:** #113 y su item del Project; el PR cierra #113 y #12. #71 sigue abierta hasta la entrega.
- **Riesgos:**
  - datos que solo MACA puede confirmar: el texto usa la versión sin ellos y se completa después de la sesión del 2 o 3 de diciembre;
  - reglas de compra y una condición de salud sin consentimiento: la Tabla 2.6 se generaliza y la condición no se menciona;
  - datos privados: roles en lugar de nombres y barrido antes del commit.
- **Rollback:** revertir el PR; solo hay documentación.
- **No objetivos:**
  - los capítulos III a VI;
  - la exportación a Word o PDF;
  - decidir el título registrado, que confirma el asesor interno.
