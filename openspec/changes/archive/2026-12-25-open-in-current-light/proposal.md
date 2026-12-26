## Why
Una luz elegida a mano se guarda sin fecha y manda en todas las visitas siguientes: quien eligió Noche una vez la ve al mediodía de otro día ([#693](https://github.com/IgnacioBarEsp/maca-cotizador/issues/693)).

## What Changes
- Con la luz elegida se guarda la parte del día en que se eligió: fecha de Zamora, luz y fase de esa hora.
- Al abrir la página, la luz elegida vuelve solo si sigue siendo la misma parte del día. Si ya es otra, se olvida y abre la de la hora.
- Al volver a una pestaña que quedó abierta en otra parte del día, la luz viaja a la de la hora.

## Capabilities
### New Capabilities
Ninguna.
### Modified Capabilities
- `landing-sound-cues`: cuándo prevalece la luz elegida a mano sobre la de la hora.

## Impact
Superficies: ui y documentation. Archivos: `landing/index.html`, `landing/luz-de-tarde.js` y `landing/_headers` (huella del guion de la cabecera). Dependencias: ninguna. Riesgos: que la cabecera y `luz-de-tarde.js` decidan distinto y la luz cambie después del primer cuadro, y que la política de seguridad bloquee el guion si su huella no se actualiza. Rollback: revertir el PR y volver en Pages a `98c7f326`. No incluye cambiar las horas de cada luz ni el control.
