Originating issue: [#266](https://github.com/IgnacioBarEsp/maca-cotizador/issues/266). Plan afectado: D-050 y el protocolo de medición de #23.

## Why

Ignacio canceló el 11 de diciembre de 2026 el cronometraje con las floristas. La tesis todavía anunciaba en presente o futuro la medición por formulario y la segunda tanda, y no tenía agradecimientos. Sin este cambio, el F7 promete una medición que no va a ocurrir.

## What Changes

- D-052 registra la cancelación y sustituye el cronometraje de D-050; D-050 conserva la definición del tiempo activo como método para más adelante.
- Los capítulos I, IV, V y VI, las conclusiones, la introducción, el resumen, las competencias y el Anexo E dicen en pasado lo que anunciaba la medición.
- La línea base queda como la respuesta de una florista del 6 de diciembre, con su fecha, y no como la medición de una muestra. La hipótesis queda sin contrastar.
- El capítulo VI separa el tiempo activo, que es corto, del tiempo hasta empezar, que es largo, y separa la estimación de la florista de lo que comunicó el autor el 11 de diciembre.
- Se documenta el motivo de la cancelación (no pedirles la tarea que evitan) y el giro: el aporte por comprobar es que cotizar con la app les pese menos, respaldado en el diseño y el levantamiento, sin darlo por demostrado.
- La capacitación y la prueba de uso siguen pendientes; la prueba de uso conserva dos marcas «[pendiente: …]» en el capítulo VI: tareas sin ayuda y esfuerzo percibido al cotizar.
- Los agradecimientos nombran a las floristas Daniela y Stephanie y al asesor interno, cuyo nombre se toma de la portada privada al exportar.
- La spec admite el estado «cancelada, con su decisión» en el capítulo IV y, solo en los agradecimientos, los nombres de pila de las floristas.
- Criterios CA-SES-01 y CA-CAP-01, guías 02, 03 y 04, plan de horas, plan de experiencia, historia, índice de la tesis y E-062 al día.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `residency-thesis`: la medición cancelada, la línea base como respuesta, la hipótesis sin contrastar, las fuentes de la demora y los agradecimientos.

## Impact

- **Documentación:** capítulos I, IV, V y VI, conclusiones, introducción, competencias, anexos, preliminares, decisiones, criterios de aceptación, guías, plan de experiencia, historia y evidencia.
- **Dependencias:** ninguna abierta; #23 está cerrado.
- **Riesgos:** atribuir a la florista palabras del autor; dejar un capítulo que todavía anuncie la medición; borrar como cancelado algo que solo está pendiente.
- **Rollback:** revertir el commit o el PR; no toca producto, datos ni servicios.
- **No objetivos:** inventar mediciones o porcentajes, cancelar la capacitación o la prueba de uso, llenar las marcas del manual y la carta, reescribir la hipótesis registrada, revisar las horas por actividad y la lectura final de los agradecimientos, que son de Ignacio y su asesor.
