## Why

[#435](https://github.com/IgnacioBarEsp/maca-cotizador/issues/435) · El comando conjunto de #434 falla con 23 cambios activos. Los dos controles con nombre explícito pasan. Se corrige solo el encadenamiento del proyecto, con una regresión reproducible.

## What Changes

Despachador local, entradas npm de archivo y pruebas de residencia, pruebas de selección y propagación de errores. Un único nombre explícito llega a ambos validadores sin mutar cambios vecinos. Si residencia o privacidad fallan no corre el constructor. Si falla el constructor se propaga su salida. Conservar --run-local y --json. Rechazar selector inválido o ambiguo.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

residency-document-maintenance · Selección inequívoca de archivo

## Impact

Revisar el cambio equivocado, permitir un falso positivo o perder argumentos. Revertir el commit de orquestación sin tocar los expedientes. Repetir ambos controles por separado con nombre explícito y verificar que no cambiaron los vecinos. Fuera del alcance. Cambiar el constructor, editar o retirar otros cambios, tocar producto o despliegues. Ver [diseño](design.md) y [línea base](brownfield-baseline.md).
