# Club Florece y Arreglo sorpresa · #566

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/566) · [Galería](../ux/11-galeria.md) · [Recorridos](../ux/10-flujos.md) · [Diferencias](../descartadas.md#566--club-florece) · [Tareas](../../../openspec/changes/connect-workshop-club-web-v117/tasks.md).

## Elección previa

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-118. Club Florece y Arreglo sorpresa: réplica del HTML v1.17 (v1.17 único diseño). |
| Huecos | La ficha web muestra el jardín después de sus datos y antes de Pedidos, como v1.17. «Arreglo sorpresa» se abre desde «Canjear arreglo sorpresa» y vuelve a la ficha. |
| Alcance | El regalo se recoge en tienda. El canje y su pedido de regalo a $0 se guardan juntos en el taller; la meta antigua del navegador se sube una vez y se borra tras la confirmación. |
| Símbolo | Los ocho botones del jardín y el loto de v1.17, con «n sellos de 8» como nombre accesible. |
| Familia | Etiquetas, avisos, panel dorado, renglones y pie fijo con las medidas de v1.17, dentro del estilo de Clientes. |
| Captura | Pendiente: contraste en WebKit móvil, al 200 % y en Edge contra el HTML v1.17 (tarea 3.1). |

## Resultado

- `ClubPanel117.web.tsx`: «Club Florece» con «n de 8», los ocho botones, el avance en sellos, «Canjear arreglo sorpresa» con 8 de 8, «Regalo · tarjeta N» con su día y hora, «Ver pedido» del siguiente pedido que sumará y «Cómo suma cada pedido».
- `Reward117.web.tsx` (`data-workshop-screen="Reward117"`): «Arreglo sorpresa», «Canje · 8 sellos», el jardín completo, «Al confirmar, inicia un jardín nuevo. El regalo queda guardado en el taller y puedes deshacer el canje antes de entregarlo.», «Elige la entrega» con el primer día disponible, avisos de alta demanda, «Día del regalo», «Hora de recolección», «Texto de la tarjeta», «Sin costo», «Por cobrar» y «Confirmar canje». Sin jardín completo, «Ya no hay un jardín completo disponible.» con «Abrir la ficha».
- `club/club117.ts` y `club/clubFlorece.ts`: el jardín sale de `clubView` y `clubCard` de #199; el día, de `club-gift-day117.ts`. El canje escribe la entidad `redemption` y su pedido de regalo a $0 en la misma operación; deshacer actualiza el canje y cancela el regalo en la misma escritura. La meta antigua (`clubFloreceRedemptions`) se sube una vez como entidad y se borra solo tras la confirmación.
- `ConnectedQuote117.tsx`: leer no pide permiso; canjear y deshacer pasan por `writeChange117` con el permiso `pedidos` y el guard `writeLive117`. Sin permiso no se escribe nada.
- La ficha web dice «El canje queda guardado en el taller.» y la hoja nativa lee la entidad `redemption` y ya no dice «El canje se guarda solo en este teléfono».

## Pruebas

- `product/app`: `npx tsc --noEmit` PASS; `npx vitest run` PASS con 210 archivos y 2569 pruebas, entre ellas `src/club/club117.test.ts` (10), `src/club/clubFlorece.test.ts` (13), `src/ui/reward117.test.ts` (7), el caso del Club en `src/shell/connectedQuote117.test.ts` y `src/flows` (11).
- `product/server`: `npx tsc --noEmit` PASS; `npx vitest run` PASS con 37 archivos y 402 pruebas, entre ellas `test/club-sync.test.ts` (30) y `test/club.test.ts` (10).
- `product/shared`: `npx tsc --noEmit` PASS; `npx vitest run` PASS con 47 archivos y 671 pruebas, entre ellas `test/club-redemption117.test.ts` (21).
- Revisión independiente del PR #586 (0 Blocker, 4 Major, 9 Minor): los cuatro Major y los nueve Minor corregidos con pruebas; `EXPLAIN QUERY PLAN` local (SQLite 3.50) confirma que las lecturas del grupo usan los índices parciales de 0008. Diferencias anotadas en `descartadas.md` (#566).

## Pendiente

- Tarea 3.1: verificación manual en navegadores con datos ficticios.
- Tareas 3.2 y 4.1: marcar 3.3 y 3.3.1 de `redeem-club-florece-once` y revisión independiente final.
