# Club Florece y Arreglo sorpresa · #566

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/566) · [Galería](../ux/11-galeria.md) · [Recorridos](../ux/10-flujos.md) · [Diferencias](../descartadas.md#566--club-florece) · [Tareas](../../../openspec/changes/connect-workshop-club-web-v117/tasks.md).

## Elección previa

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-114. Club Florece y Arreglo sorpresa: réplica del HTML v1.17 (v1.17 único diseño). |
| Huecos | La ficha web muestra el jardín después de sus datos y antes de Pedidos, como v1.17. «Arreglo sorpresa» se abre desde «Canjear arreglo sorpresa» y vuelve a la ficha. |
| Alcance | El regalo se recoge en tienda. Hasta que el taller guarde los canjes, el canje vive en este navegador, como en la app (#199). |
| Símbolo | Los ocho botones del jardín y el loto de v1.17, con «n sellos de 8» como nombre accesible. |
| Familia | Etiquetas, avisos, panel dorado, renglones y pie fijo con las medidas de v1.17, dentro del estilo de Clientes. |
| Captura | Pendiente: contraste en WebKit móvil, al 200 % y en Edge contra el HTML v1.17 (tarea 3.1). |

## Resultado

- `ClubPanel117.web.tsx`: «Club Florece» con «n de 8», los ocho botones, el avance en sellos, «Canjear arreglo sorpresa» con 8 de 8, «Regalo · tarjeta N» con su día y hora, «Ver pedido» del siguiente pedido que sumará y «Cómo suma cada pedido».
- `Reward117.web.tsx` (`data-workshop-screen="Reward117"`): «Arreglo sorpresa», «Canje · 8 sellos», el jardín completo, «Elige la entrega» con el primer día disponible, avisos de alta demanda, «Día del regalo», «Hora de recolección», «Texto de la tarjeta», «Sin costo», «Por cobrar» y «Confirmar canje». Sin jardín completo, «Ya no hay un jardín completo disponible.» con «Abrir la ficha».
- `club/club117.ts`: el jardín sale de `clubView` y `clubCard` de #199; el día, de `club-gift-day117.ts`. El canje y el deshacer usan `planRedemption` y `planUndoRedemption` sobre la misma meta que la app.
- `ConnectedQuote117.tsx`: leer no pide permiso; canjear y deshacer pasan por `writeChange117` con el permiso `pedidos` y el guard `writeLive117`. Sin permiso no se escribe nada.

## Pruebas

- `product/app`: `npx tsc --noEmit` PASS; `npx vitest run` PASS con 209 archivos y 2552 pruebas, entre ellas `src/club/club117.test.ts` (9), `src/ui/reward117.test.ts` (6), el caso del Club en `src/shell/connectedQuote117.test.ts` y `src/flows` (11).
- `product/server`: `npx tsc --noEmit` PASS; `npx vitest run` PASS con 36 archivos y 370 pruebas.
- `product/shared`: `npx tsc --noEmit` PASS.

## Pendiente

- Tareas 2.1 a 2.4 y 2.6: la entidad `redemption`, el pedido de regalo en la misma escritura y la subida de la meta. Hasta entonces no hay pedido de regalo en la agenda y otro teléfono no ve el canje.
- Tarea 3.1: verificación manual en navegadores con datos ficticios.
