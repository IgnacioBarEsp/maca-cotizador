## Why

Ignacio pidió (14 dic, #334) que en Ajustes › Fechas especiales cada fecha esté plegada si no está encendida, y que el Día de la Mujer deje de venir por defecto: MACA no lo celebra ni regala flores.

## What Changes

- `SpecialDates.tsx`: una fecha apagada, o cualquiera con el interruptor general apagado, muestra solo su nombre (y su interruptor); el día aparece al encenderla y «sin aviso» desaparece (P-29 en la galería).
- `dates.ts`: `dia-mujer` sale de `DEFAULT_SPECIAL_DATES`. Al leer lo guardado (clave v2, clave vieja y rescate), un `dia-mujer` con su nombre y día originales se descarta, encendido o apagado; uno al que ella cambió el nombre o el día se conserva como fecha propia (`custom`). Nada que ella escribió se borra.
- Pruebas de dominio, recorrido en Edge con capturas al 100 y al 200 %.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-experience`: Special date reminders.

## Impact

- App: dos archivos y sus pruebas. Shared y server sin cambios.
- Un taller con el 8 de marzo guardado deja de ver esa fecha y su aviso al abrir la versión nueva; se escribe al guardar el siguiente cambio.
