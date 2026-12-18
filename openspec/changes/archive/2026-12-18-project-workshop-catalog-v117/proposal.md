## Why

Las pantallas de inicio y presupuesto y el editor v1.17 trabajan sobre un contrato en memoria. La aplicación ya lee materiales, modelos y reglas del taller con readCatalog. Falta traducirlos sin introducir datos de muestra o confundir una sesión antigua con la que está abierta.

## What Changes

- Crear un adaptador puro para transformar el catálogo que entrega el repositorio del taller a los modelos, insumos y precios de Cotizar. La sesión y su versión provienen del anfitrión autorizado.
- Vincular las acciones de Cotizar y Por presupuesto a la apertura del editor sin persistir, activar pantallas ni modificar el catálogo.

## Capabilities

### Modified Capabilities

- `product-quoting` · Cotizar con el catálogo del taller.

## Impact

[#496](https://github.com/IgnacioBarEsp/maca-cotizador/issues/496). Adaptador de aplicación aislado sin escrituras ni cambios de pantalla. Se excluyen los cambios de esquema y repositorio, las consultas privadas, la definición de tarifas, la carga de ventas, la activación de pantallas y el guardado de borradores.
