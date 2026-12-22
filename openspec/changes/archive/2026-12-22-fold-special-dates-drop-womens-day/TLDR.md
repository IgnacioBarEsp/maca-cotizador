# TL;DR: fechas especiales plegadas y sin Día de la Mujer

## Intención
En Ajustes › Fechas especiales, cada fecha que no está encendida se pliega a su nombre y su interruptor, y el Día de la Mujer (8 de marzo) sale de las fechas de México, porque MACA no lo celebra ni regala flores ([#334](https://github.com/IgnacioBarEsp/maca-cotizador/issues/334)).

## Límite
Solo `SpecialDates.tsx`, `dates.ts` y sus pruebas. Sin entidad de sync ni migración del servidor: las fechas viven en el teléfono (`maca-special-dates-v2`). Un 8 de marzo guardado tal como venía se descarta al leerlo; uno editado se queda como fecha propia.
