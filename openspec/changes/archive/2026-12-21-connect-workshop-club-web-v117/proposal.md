## Why

La web v1.17 no tiene Club Florece: la ficha de la clienta no muestra su jardín y no existe la pantalla «Arreglo sorpresa». En la app nativa el canje vive solo en la meta del teléfono y nunca crea el pedido de regalo, así que dos teléfonos del taller pueden regalar dos veces la misma tarjeta, otro teléfono no ve el canje y deshacer no sabe si el regalo ya se entregó.

## What Changes

- Mostrar en la ficha web de la clienta el renglón «Club Florece» con el avance del jardín, que con 8 de 8 abre «Arreglo sorpresa» con la etiqueta «Canje · 8 sellos».
- La pantalla muestra el jardín de 8 sellos, el texto del canje, «Elige la entrega» con el primer día disponible para recoger (de lunes a sábado, con dos días de anticipación) y los avisos de alta demanda con las fechas fuertes de #547. Los días de alta demanda y los días sin envío no se pueden elegir, como en `giftDate()` de v1.17. Sin jardín completo muestra «Ya no hay un jardín completo disponible.» con «Abrir la ficha».
- Agregar la entidad sincronizada `redemption` (tareas 3.3 y 3.3.1 de `redeem-club-florece-once`): el canje viaja junto con su pedido de regalo en una sola escritura, el servidor vuelve a contar el jardín, un segundo canje de la misma tarjeta recibe `id_in_use` y se adopta, y deshacer cancela el regalo en la misma escritura solo si no se entregó.
- Subir una vez los canjes guardados en la meta de cada teléfono y dejar de decir que el canje vive solo en el teléfono.

## Capabilities

### Modified Capabilities

- `product-experience` · Club Florece en la web v1.17.

## Impact

[#566](https://github.com/IgnacioBarEsp/maca-cotizador/issues/566). Toca la ficha web de la clienta, una pantalla web nueva, el diccionario (`redemption`, `order`), las reglas de escritura y una migración que solo agrega en el servidor, y la hoja nativa del Club, que pasa a leer la entidad. Reutiliza el dominio de `club-florece.ts` sin cambiar qué pedido suma. Depende de #547 para las fechas fuertes y los descansos; mientras no exista, usa las tres semanas de #199. Fuera de alcance: la regla de qué pedido suma, las fechas y la vigencia del Club, separar fichas unidas después de un canje, el envío a domicilio del regalo, avisos a la clienta y la tarjeta física.
