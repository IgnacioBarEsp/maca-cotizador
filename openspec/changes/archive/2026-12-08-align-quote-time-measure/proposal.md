Originating issue: [#196](https://github.com/IgnacioBarEsp/maca-cotizador/issues/196).

Dependencias: la línea base de [#23](https://github.com/IgnacioBarEsp/maca-cotizador/issues/23), que sigue abierta y no bloquea; capítulos I y IV.

## Why

La sección 1.4 del capítulo I mide desde que se recibe el mensaje hasta que se envía el precio. El capítulo IV, el Plan 10 y el protocolo enviado a MACA miden el tiempo activo, desde terminar de leer el encargo hasta el precio final. La primera línea base de una florista muestra que son magnitudes distintas: 1:00 y 1:27 de tiempo activo frente a una respuesta estimada de 30 a 90 minutos. Ignacio decidió el 7 de diciembre de 2026 que la hipótesis usa el tiempo activo.

## What Changes

- La medición de la sección 1.4 del capítulo I usa los extremos del tiempo activo.
- Los indicadores complementarios de la sección 1.4 añaden el tiempo de respuesta en la práctica, como estimación autoinformada.
- D-050 en `docs/residencia/03-decisions.md`, una fila en `04-history.md` y una entrada en el registro de actualizaciones.
- Tras la revisión adversarial, la sección 1.4 describe el protocolo vigente de #23 (formulario en dos tandas, hasta diez casos por método), y se alinean la sección 4.8.2, la conclusión del objetivo 8, CA-SES-01, la guía 02 y el Plan 10, que queda como antecedente.
- El README de la tesis aclara que las comunicaciones personales no van en las referencias (APA 7).
- La reverificación añadió una nota de actualización al final de la sección 4.7.3 del capítulo IV y alineó CA-CAP-01 con la segunda tanda del formulario.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `residency-thesis`: la hipótesis nombra los extremos de su medición, iguales en los capítulos I y IV.

## Impact

- **Documentación:** capítulos I y IV, conclusiones, README de la tesis, decisiones, criterios de aceptación, historia, guías 02 y 04 y Plan 10.
- **Riesgos:** que parezca un cambio de variable después de ver datos; presentar una estimación como medición.
- **Rollback:** revertir el PR; no afecta código, datos ni servicios.
- **No objetivos:** capítulo VI, medianas, protocolo o formulario de MACA, producto.
