## Why

El recorrido cognitivo externo de #353 (AG-353, Gemini) y las filas Alta de `docs/residencia/ux/13-referentes-apps.md` marcaron en Cotizar y Pedidos nombres y datos que confunden en el primer uso: «al 69 %» parece un descuento del 69 %, «Ver tarjeta» suena a la tarjeta de dedicatoria, «Para: Sin asignar» no parece tocable, el día vacío no dice qué viene, la fila de un pedido no dice si falta cobrar, «Venta en tienda» queda sola al pie y a 1280 todo se estira. Con la regla 0 de 08, estos se arreglan sin ronda de diseño.

## What Changes

- Editor: cada precio en porcentaje lleva su distancia al precio completo en gris («−31 %», «+20 %»); el botón del pie dice «Ver la cotización para enviar»; «Para» sin clienta dice «Elige a la clienta» y lleva el chevron que abre hacia abajo.
- Pedidos: con «Hoy» o «Mañana» vacíos, una fila «La próxima entrega: martes 2 dic · 2 pedidos» lleva a ese día; la fila de un pedido con saldo dice «Falta cobrar»; «Venta en tienda» pasa del pie a la derecha, bajo el buscador.
- Por presupuesto: el monto vacío ya no muestra un «0» de marcador.
- `[Global]` Toda la app cabe en un ancho de lectura de 720 px centrado (13-referentes, fila Pantalla ancha).

## Non-goals

- Lo que pide ronda de diseño: queda listado en #353 con una propuesta breve cada uno.
- La cuarta opción de Cotizar (#364), Cuenta y Personas (#365), la ficha del ramo (#361) y Preferencias en la web (#360).
- Cambiar cálculos, datos guardados o protocolo.

## Surfaces

`ui`, `documentation`. Sin cambio de datos, protocolo ni Worker.

## Rollback

Revertir el PR; no hay datos ni esquema que deshacer.
