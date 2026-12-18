## Why

F-11 ya permite importar archivos con la pantalla anterior. El mantenimiento web de insumos de #535 muestra Pegar desde Excel. Falta pegar, revisar, confirmar y deshacer en la interfaz de v1.17. #261 y #264 cubren la pantalla anterior.

## What Changes

- Pegar tres columnas de 1 a 250 filas en Flores e insumos. Poder retomar la revisión guardada en el dispositivo. Revisar tipos, unidades, repetidas y filas omitidas.
- Confirmar los cambios del taller antes de guardarlos, conservar precios de temporada y paquetes, y deshacer sin sobrescribir ediciones posteriores.

## Capabilities

### Modified Capabilities

- `product-experience` · Revisión de precios pegados desde Excel.

## Impact

[#537](https://github.com/IgnacioBarEsp/maca-cotizador/issues/537). La florista puede revisar una hoja de costos por unidad antes de modificar el catálogo y recuperar su revisión si se equivoca. Sin leer archivos privados, modificar el importador de archivos anterior ni cambiar la política de sincronización entre equipos.
