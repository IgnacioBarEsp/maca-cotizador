## Why

La auditoría de leyes de UX ([comentario en #349](https://github.com/IgnacioBarEsp/maca-cotizador/issues/349#issuecomment-7709341869)) encontró dos fallas de dato con severidad 3: la barra del detalle marca «Armar» lleno en un pedido «Confirmado», y la fila de la agenda muestra «$520.00» sin decir si falta o está pagado ni en qué etapa va. Al 200 %, «N cotizaciones aceptadas sin pedido» queda bajo el pliegue de Pedidos y las filas de «Apartar un pedido» no dicen que llevan a otra pantalla. Con la regla 0 de 08 se arreglan con un dato, un nombre o un lugar, sin ronda.

## What Changes

- Detalle del pedido: la barra tiene cuatro tramos, «Apartado · Armar · Listo · Entregar». «Confirmado» llena «Apartado»; «Armando» llena «Armar»; «Falta anticipo» no llena ninguno.
- Agenda: la línea de detalle dice la etapa («Confirmado», «Armando», «En camino»…), y a la derecha «Falta $520.00», «Pagado» en dorado (regla 5: pagado) o «Pagado de más $X». Desaparece «Falta cobrar» de la fila (P-36).
- Pedidos: la fila «Apartar un pedido ›» pasa de después de la agenda a junto a «Venta en tienda», sobre la lista. Las filas de «Aceptadas» abiertas desde ahí llevan chevron.
- Barra de pestañas: medida en main a 360 y 320 px con el texto al 200 %, sin encimarse (letra tope de 13.2 px). Solo se agrega `minWidth: 0` a cada pestaña para que ninguna empuje a la vecina.

## Non-goals

- Animar la barra del pedido (#127).
- «Anteriores» en el filtro, «Resultados de …» solo en temporada, Cuenta y Catálogo vacío: piden ronda o los lleva otra sesión.
- Cambiar estados, cálculos, datos guardados o protocolo.

## Surfaces

`ui`, `documentation`. Sin cambio de datos, protocolo ni Worker.

## Rollback

Revertir el PR; no hay datos ni esquema que deshacer.
