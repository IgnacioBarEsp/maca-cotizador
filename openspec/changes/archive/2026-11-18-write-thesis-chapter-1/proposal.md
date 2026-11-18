Originating issue: [#108](https://github.com/IgnacioBarEsp/maca-cotizador/issues/108), sub-issue de [#71](https://github.com/IgnacioBarEsp/maca-cotizador/issues/71) (Reporte final, Anexo XXVIII).

Dependencias: ninguna abierta.

Plan maestro afectado: Residencia MACA 2026 ([backlog y horas](../../../../docs/residencia/05-backlog-and-hours.md)). Las horas están dentro de #71.

## Why

El reporte final de residencia debe entregarse el 18 de diciembre de 2026 como una tesis: con antecedentes investigados, justificaciones y fuentes académicas citadas, según el Anexo XXVIII del TecNM y la rúbrica del Anexo XXX. Hasta hoy solo existe el reporte preliminar de agosto. Ignacio pidió escribir la tesis por capítulos, cada uno como un ciclo SDD que se aprueba antes del siguiente, empezando por el capítulo I.

## What Changes

- **Plan de la tesis** en [`docs/residencia/tesis/README.md`](../../../../docs/residencia/tesis/README.md):
  - estructura por capítulos mapeada a los rubros del Anexo XXVIII y a los puntos del Anexo XXX;
  - reglas de redacción, de citas y de privacidad;
  - verificación por capítulo, calendario y herramientas.
- **Capítulo I** en [`capitulo-1-generalidades.md`](../../../../docs/residencia/tesis/capitulo-1-generalidades.md): antecedentes con datos de INEGI, SIAP y OCDE, preguntas de investigación, definición del problema, problemas priorizados con una matriz de frecuencia por impacto, delimitación, justificación, objetivos, hipótesis con variables e indicadores, alcances y limitaciones, y conclusiones.
- **Referencias** en [`referencias.md`](../../../../docs/residencia/tesis/referencias.md), en APA 7 y con una tabla de verificación por fuente.
- Enlace a la tesis desde el índice de la residencia.

## Capabilities

### New Capabilities

- `residency-thesis`: contrato de la tesis de residencia. Define:
  - la estructura conforme al Anexo XXVIII;
  - el ciclo por capítulo con aprobación del residente;
  - que solo se citen fuentes verificadas;
  - la privacidad de los datos de MACA;
  - la trazabilidad de los problemas, objetivos e hipótesis a la evidencia del proyecto.

### Modified Capabilities

- Ninguna.

## Impact

- **Documentación:** una carpeta nueva con tres documentos y un enlace en el índice de la residencia.
- **GitHub:** #108 y su item del Project. El PR cierra #108; #71 sigue abierta hasta la entrega.
- **Riesgos:**
  - citas no verificadas, que se evitan con la tabla de verificación y la revisión adversarial;
  - la diferencia con el reporte preliminar (web contra Android), que se explica en la delimitación y se consulta al asesor;
  - datos privados, que se evitan con roles en lugar de nombres y con el barrido.
- **Rollback:** revertir el PR; solo hay documentación.
- **No objetivos:**
  - los capítulos II a VI;
  - la exportación a Word o PDF, que requiere aprobar la instalación de Pandoc;
  - cambiar el alcance del producto o el título registrado.
