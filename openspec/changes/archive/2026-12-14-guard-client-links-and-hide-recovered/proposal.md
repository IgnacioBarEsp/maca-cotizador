Issue: [#288](https://github.com/IgnacioBarEsp/maca-cotizador/issues/288), que sigue a #262.

## Why

[#262](https://github.com/IgnacioBarEsp/maca-cotizador/issues/262) se cerró con M1, M2 y M3, pero dejó fuera dos puntos de la revisión del 11 de diciembre (`nube/sync-perdidas`):

- **m5.** Se puede borrar una clienta que todavía tiene cotizaciones o pedidos en el teléfono, y el Worker acepta una cotización cuya clienta ya fue borrada. Es el punto 5 de «Qué pasa hoy» y el criterio «WHEN una clienta tiene cotizaciones o pedidos, THEN no se borra sin decir qué pasa con ellos» de #262.
- **«Ya lo capturé».** En «Se perdió al restaurar tu cuenta» la única salida de una fila que la florista ya recapturó es «Borrar …», que borra la única copia. Falta una salida que quite la fila sin borrar nada.

Orquestador pidió rehacer `nube/sync-perdidas-sobre-282` sobre `main` (`50106f5`) con solo lo que falta.

## What Changes

- **m5, en el motor.** `engine.remove('client', id)` se niega con «Esta clienta tiene cotizaciones o pedidos; no se puede borrar.» si un registro vivo o una operación pendiente (o su contrapropuesta) la nombra en `clientId`. Hoy la app no tiene un botón para borrar clientas, así que la florista no ve este texto; la regla protege a quien lo agregue.
- **m5, en el Worker.** `sync.ts` rechaza con `bad_fields:clientId:borrada` el alta de una cotización, o el cambio de su clienta, cuando esa clienta está borrada. Cuesta una lectura más al enviar (presupuesto de D1: «cotización: enviar» pasa de 8 a 9).
- **«Ya lo capturé» (P-19 B).** En las filas «Solo está en este teléfono.», arriba de «Borrar …», con su «Deshacer». La fila sale de la lista y la copia se queda en `META.recovered`; las claves ocultas van en `META.recoveredHidden`. Al final de la sección, «Marcaste N registros como ya capturados; sus copias siguen guardadas en este teléfono.» con «Volver a mostrarlos». Una restauración que vuelve a perder el registro lo muestra otra vez; borrar una copia oculta olvida también la marca; lo oculto viaja con la copia al cambiar de cuenta (P-13).
- **Pruebas de `sync-perdidas`** en shared, server y app.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-foundation`: lo perdido al restaurar se puede ocultar sin borrarlo.
- `product-quoting`: una cotización nunca apunta a una clienta borrada.

## Impact

- **Shared:** `engine.ts` (`META.recoveredHidden`, `hiddenKeys`, regla de `remove` para clientas, la restauración limpia lo oculto que vuelve a perder).
- **Servidor:** `sync.ts` (`deletedClientProblem`). Sin migración ni cambio de esquema; `PROTOCOL_VERSION` no cambia.
- **App:** `recovered.ts` (`hideRecovered`, `showHiddenRecovered`, `recoveredSection` con `hide` y `hidden`), `useSession.ts`, `DeviceScreen.tsx`.
- **Documentación:** galería P-19 B en `11-galeria.md` y [E-075](../../../../docs/residencia/evidence/E-075-client-links-hide-recovered-p19.md).
- **Dependencias:** ninguna nueva. Solo datos ficticios.
