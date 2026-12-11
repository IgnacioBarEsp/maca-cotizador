# Línea base

En `main` (`3afb488`), «Fechas especiales» abre el tablero de Ajustes antes de las demás filas (`product/app/src/ui/AjustesScreen.tsx`). El alta usa tres campos, con «Mes (1 a 12)», dentro de la página, y cuesta 5 toques. «Quitar fecha» borra al tocarla, y «Restaurar fechas de México» reemplaza las editadas. Las fechas se guardan en el teléfono con la clave `maca-special-dates-v1` (`product/app/src/specialDates/dates.ts`); ninguna se sincroniza.

«Descartar cambios» de Precios tira el borrador al tocarla (`SettingsScreen.tsx`). «Deshacer» de un precio quitado aparece al final de la pantalla, sin decir qué regresa.

«Quitar aviso» descarta un cambio rechazado (`DeviceScreen.tsx`). Si ese ramo o esa clienta nunca llegó a la cuenta, `SyncEngine.discardFailed` borra también su ficha del teléfono, y la etiqueta no lo dice.

`Root.tsx` pinta la barra de estado con íconos claros; lo que queda detrás es crema en todas las pantallas, también en el bloqueo y la bienvenida.

No cambian la aprobación «Ajustes A» y «Aviso A» de [#135](https://github.com/IgnacioBarEsp/maca-cotizador/issues/135), el recordatorio de 7 días a las 09:00, la promoción preparada, «Calcular porcentaje», el orden de la cuenta ([#174](https://github.com/IgnacioBarEsp/maca-cotizador/issues/174)) ni el Worker.
