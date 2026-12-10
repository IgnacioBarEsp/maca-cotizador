## Why

La auditoría de #127 recorrió la app de principio a fin a 360 × 800 el 9 de diciembre de 2026. Encontró detalles que delatan el producto:
- cifras solas en la segunda línea, que hacen medir distinto a filas gemelas (70, 70 y 79 px en Precios);
- cuatro formatos de fecha, uno en ISO;
- sangrías fuera del margen de 20;
- dos subrayados de lo editable;
- etiquetas en mayúsculas espaciadas;
- nombres que no concuerdan: el botón «Pasar a producción» lleva al estado «En preparación».

En la prueba de reconocimiento, el moño dorado de 36 px se lee como «tijeras». Ignacio cerró el diseño de #127 el 9 de diciembre: eligió «Armando» y «Empezar a armar», «× 2.6 sobre tu costo» y el moño rediseñado.

Issue de origen [#208](https://github.com/IgnacioBarEsp/maca-cotizador/issues/208), ola 1 del paraguas [#127](https://github.com/IgnacioBarEsp/maca-cotizador/issues/127).

## What Changes

- **A-03, huérfanos:** `keepTogether` une con espacio duro una cifra y su unidad o su verbo. Además se acortan textos: «¿Qué cotizamos hoy?», «Rosa roja · $200 por 10» y «$100 · 10 tallos».
- **A-04, fechas:** `formatShopDate` y `formatShopTime` dan una sola forma, «8 de diciembre», con el año solo si no es el actual y la hora como «11:17 p. m.».
- **A-05, sangrías:** el texto de las formas de pago de Apartar, de los desplegables del pedido y de «Sí, ya aceptó» empieza en x = 20. El área de toque se conserva.
- **A-07, subrayado:** un solo subrayado de lo editable (1 px `clientEditable` a 3 px del texto), con el lápiz al final, igual en lectura y en edición.
- **A-08, mayúsculas:** «Total» y «Tu clave secreta» en `type.small`, con mayúscula inicial; `type.label` queda sin usos.
- **A-10, nombres:**
  - el estado `en_produccion` se lee «Armando» y su botón «Empezar a armar», sin cambiar el valor guardado;
  - el regreso usa el título real de la pantalla anterior;
  - las comillas son «»;
  - «0 de 1 cotización».
- **Pantalla por pantalla (A-14 a A-19, A-21, A-22 y A-24 a A-27):**
  - la Bienvenida en dos líneas;
  - el nombre del ramo dentro de la pantalla en la web;
  - la línea del precio del ramo reservada;
  - el mismo relleno del ramo en la ficha y en la cuadrícula;
  - una sola forma de decir el precio de un insumo;
  - el anticipo en pesos en «Lista para enviar»;
  - el título de Apartar en una línea;
  - la fecha y la hora de entrega gemelas;
  - el subtítulo de Preferencias a 13 px y «× 2.6 sobre tu costo»;
  - el espaciado del título de Calcular porcentaje;
  - los textos de Ayuda;
  - los errores del Excel sin «Línea N:».
- **El moño rediseñado:** reemplaza el trazo de `GOLD_DRAWINGS.bow` en los cuatro tamaños que ya existen.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-experience`:
  - agrega una sola forma de fecha;
  - agrega cifras que no quedan solas;
  - agrega el margen, el subrayado y los nombres de la casa;
  - agrega el moño rediseñado;
  - cambia «tu ganancia» por «sobre tu costo» en Ajustes.
- `product-orders` cambia el nombre visible de `en_produccion` a «Armando» y su acción a «Empezar a armar».

## Impact

Superficies de documentación e interfaz:
- `product/app/src/ui/` (las pantallas de cada hallazgo, `OrderKit.tsx` y `kit.tsx`);
- `catalog/format.ts`, `order/state.ts`, `quote/share.ts` y `platform/store.native.ts`;
- la etiqueta de `en_produccion` en `product/shared/src/domain/order.ts`, solo como texto;
- el contrato de diseño, el vocabulario y los recorridos de Edge.

No cambian los valores guardados, el Worker, D1, el protocolo ni las dependencias. #204 edita las mismas pantallas, así que el código empieza después de su fusión.

La evidencia va en E-039. Para retroceder, se revierte el commit de la interfaz.
