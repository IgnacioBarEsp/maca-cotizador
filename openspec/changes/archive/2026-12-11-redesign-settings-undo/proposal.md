## Why

[10 Flujos](../../../../docs/residencia/ux/10-flujos.md) y [#141](https://github.com/IgnacioBarEsp/maca-cotizador/issues/141) señalan cuatro acciones que borran sin vuelta atrás: «Quitar fecha», «Restaurar fechas de México», «Descartar cambios» de Precios y «Quitar aviso». [#256](https://github.com/IgnacioBarEsp/maca-cotizador/issues/256) lleva P-07 al plan de rediseño [#127](https://github.com/IgnacioBarEsp/maca-cotizador/issues/127) con la variante «C en Ajustes», elegida por delegación.

## What Changes

- «Fechas especiales» pasa a ser la última fila del tablero de Ajustes, con su interruptor general y un dato: cuántas avisan y cuál es la próxima. La lista crece hacia abajo.
- Cada fecha tiene su interruptor. Apagarla detiene su aviso y la deja en la lista. Con el general apagado no hay interruptores de fecha, y cada una recuerda su elección.
- Las fechas de México no se borran. Si una se movió, su hoja ofrece «Volver al 25 de diciembre». «Restaurar fechas de México» desaparece.
- Agregar o cambiar una fecha abre una hoja corta con nombre y día («15 de mayo»). Una fecha propia se quita desde ahí, con «Deshacer» en su línea.
- Las fechas guardadas se conservan. Quien había quitado una de México la encuentra apagada.
- «Descartar cambios» y «Quitar» un precio ofrecen «Deshacer» en su lugar.
- En «Tu cuenta y este teléfono», cada aviso dice lo que hace: «Quitar aviso» o «Borrar» con el nombre de lo que se va. Se escribe al salir de la pantalla, no con el bloqueo, el cierre ni el cambio de cuenta. «Entendido» sigue la misma regla.
- La hora y los íconos de la barra de estado van oscuros en toda la app.

## Capabilities

### Modified Capabilities

- `product-experience` cambia las fechas especiales y el descarte de precios, y agrega los avisos con vuelta atrás y la barra de estado legible.

## Impact

`AjustesScreen.tsx`, `SpecialDates.tsx`, `SpecialDateSheet.tsx`, `SettingsScreen.tsx`, `DeviceScreen.tsx`, `deviceNotices.ts`, `UndoLine.tsx`, `useDeferredNotices.ts`, el interruptor de `kit.tsx`, `Root.tsx`, `useSession.ts`, `specialDates/` y `discardFailed` del motor compartido. No cambian el Worker, el esquema, el protocolo ni lo que se sincroniza: las fechas viven solo en cada teléfono. El riesgo principal es perder una fecha al cambiar cómo se guardan; el diseño describe las dos claves.
