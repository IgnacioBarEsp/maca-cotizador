## Why

Los botones de Bienvenida de #459 necesitan sus destinos. El HTML aprobado por Ignacio separa entrada, solicitud de alta y recuperación en la misma composición.

## What Changes

- Recorrer los tres formularios en React Native y volver a la entrada. Distinguir una solicitud guardada de una cuenta autorizada.
- Comprobar la composición, la respuesta a entradas inválidas y el comportamiento ante una respuesta tardía con adaptadores de laboratorio.

## Capabilities

### Modified Capabilities

- `product-experience` cubre las transiciones de formulario de la entrada v1.17.

## Impact

[#461](https://github.com/IgnacioBarEsp/maca-cotizador/issues/461) usa datos sintéticos. No se altera el arranque real ni se modifican el servicio de identidad, sus mensajes de #393, Ajustes de #174, la incorporación de #137 o los permisos. Sin activación de producción.
