Originating issue: [#39](https://github.com/IgnacioBarEsp/maca-cotizador/issues/39)

Affected master plan: [docs/residencia/05-backlog-and-hours.md](../../../../docs/residencia/05-backlog-and-hours.md)

## Why

MACA necesita una experiencia universal, sin conexión y compartida por dos cuentas, pero el repositorio no ha elegido arquitectura ni proveedor. Antes de instalar Expo/React Native u otra alternativa, se necesita una comparación trazable que exponga compatibilidad, datos locales, sincronización, costo, privacidad, mantenimiento y rollback.

## What Changes

- Documentar hechos, alternativas, riesgos, pruebas y gates para la arquitectura universal.
- Proponer Expo/React Native como candidato para un spike, sin aprobarlo como arquitectura final.
- Identificar la persistencia web como riesgo explícito y requerir pruebas antes de adoptar una capa de datos.
- Registrar las superficies confirmadas de Android/iPhone y web en escritorio/móvil, junto con la preferencia de que el último cambio confirmado por servidor prevalezca en información editable.
- Consultar el motor local-first de PlanearIA y documentar las salvaguardas que MACA necesita para cotizaciones, pedidos y anotaciones de pago.

## Capabilities

### New Capabilities

- `technical-discovery-architecture`: Reglas para mantener la decisión técnica y los perfiles de producto detrás de evidencia y aprobación explícita.

### Modified Capabilities

- Ninguna. La nueva capacidad enlaza el discovery a la fuente de verdad sin cambiar sus requisitos existentes.

## Impact

Se agregan documentación, evidencia y artefactos OpenSpec. No se modifica producto, datos, dependencias, servicios externos ni perfiles activos.
