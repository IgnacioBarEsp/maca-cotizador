Originating issue: [#79](https://github.com/IgnacioBarEsp/maca-cotizador/issues/79)

Affected master plan: [docs/residencia/05-backlog-and-hours.md](../../../../docs/residencia/05-backlog-and-hours.md)

## Why

El repositorio de MACA solo contenía un README histórico y el Project duplicaba las 500 horas oficiales entre épicas y tareas. El deck ya entregado, el material recibido y las decisiones actuales necesitan una fuente de verdad sanitizada para iniciar discovery sin prometer tecnología antes de evaluarla ni perder evidencia útil para el reporte final.

## What Changes

- Crear documentación de residencia que separe contexto, promesas, requisitos, decisiones, historia, backlog de 500 horas y evidencia del reporte.
- Normalizar el alcance: todas las funciones internas presentadas son promesas reales; la página pública permanece como intento condicionado.
- Preparar el repositorio con Project Engineering OS y OpenSpec, conservando el README previo como historia.
- Conciliar el GitHub Project existente: conservar trabajo útil, archivar o cerrar ruido/duplicados y eliminar la doble contabilización de horas.
- Definir un mecanismo Markdown para que cada cambio SDD produzca evidencia trazable antes de archive.

## Capabilities

### New Capabilities

- `residency-source-of-truth`: Documentación y reglas observables para mantener alcance, privacidad, backlog y evidencia de MACA alineados.

### Modified Capabilities

- Ninguna. No existen especificaciones de producto activas todavía.

## Impact

Se agregan documentación de producto/residencia, artefactos OpenSpec y metadatos de gobierno. Se actualiza el Project remoto existente. No se agrega código de producto, framework, proveedor, base de datos, autenticación, sincronización ni archivos privados de MACA.
