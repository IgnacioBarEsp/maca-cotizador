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

## Vuelta 3 (re-revisión v2, 18 de diciembre de 2026)

- **M1 (fichas unidas):** el Worker acepta cualquier id del grupo como titular y normaliza el canje, el titular y el pedido de regalo al id canónico antes de validar (`normalizeOrderRedemptionOp` + `normalizeRedemption117`); la app resuelve el grupo con `resolveClubClientIds` (enlaces `mergedInto` si existen o `GET /api/v1/club/group` vía `engine.clubClientIds`, con caché para sin red) y lo usa al leer, canjear y deshacer. Prueba de punta a punta desde la ficha absorbida en `club117.test.ts` y prueba del Worker con la op normalizada en `club-sync.test.ts`.
- **M2 (meta vieja):** los canjes activos de `clubFloreceRedemptions` suben una vez como históricos (`historical: true`) con su regalo a $0 ya entregado (`state: entregado`, `deliveredAt = redeemedAt`, conserva `pickup117`). El Worker acepta el histórico sin exigir fechas del Club ni día de recolección, pero valida titular, grupo, sellos e `id_in_use`; el histórico no aparece en «Por recoger» ni en la agenda futura y cancelar o borrar su regalo se rechaza con `regalo_historico` para no devolver sellos. Si el servidor rechaza la subida, la app borra la meta local y muestra una sola vez «Un canje anterior de esta tarjeta no se pudo pasar. Revisa los sellos.».
- **m-a (regalo de tarjeta anterior):** cancelar el regalo de una tarjeta anterior conserva su canje y la tarjeta nueva; la app muestra «El canje se conserva porque ya hay una tarjeta nueva.» y la entidad manda sobre el pedido cancelado al contar.
- **m-b (campos del regalo):** el Worker rechaza cambiar `modality` o `shippingCents` de un regalo (`immutable_field:modality`, `immutable_field:shippingCents`) y permite mover la fecha de recolección; Pedidos muestra modalidad y envío en solo lectura.
- **Pruebas de la vuelta:** app `npx tsc --noEmit` PASS y `npx vitest run` PASS (214 archivos, 2673 pruebas); `src/flows` PASS (11); shared `npx tsc --noEmit` PASS y `npx vitest run` PASS (47 archivos, 673 pruebas); server `npx tsc --noEmit` PASS y `npx vitest run` PASS (37 archivos, 406 pruebas).

## Re-revisión v3 (18 de diciembre de 2026): 0 Blocker, 1 Major y 3 Minor, corregidos

- **Major (cualquier canje podía ir como histórico):** `checkRedemptionCreate` llama a `historicalProblem117` con el reloj del Worker. Un histórico se acepta solo si `redeemedAt` no pasa del reloj del servidor, su día en la tienda cae en `CLUB_FLORECE_WINDOW`, es anterior a `CLUB_HISTORICAL_CUTOFF_117 = '2026-12-19T06:00:00.000Z'` (salida de #566), `deliveredAt = redeemedAt` y es el primer canje de la tarjeta; titular, grupo, sellos e `id_in_use` se siguen validando antes. Si no, `historico_invalido` y no se guarda nada. Deshacer ya no puede poner `historical` (`bad_redemption`). La app solo marca `historical` en `uploadClubMeta`. Pruebas: `club-redemption117.test.ts` (corte, futuro, fuera de fechas, entrega distinta, rehacer, reloj ilegible, deshacer) y `club-sync.test.ts` (después del corte, futuro y fuera de fechas → `historico_invalido`, sin canje ni regalo en D1; el caso válido sigue pasando).
- **m-c (ids normalizados en el teléfono):** si el Worker responde `applied` o `duplicate` con otro id, el engine pone lápida al regalo y al canje locales con el id viejo y se queda con los del servidor. Prueba en `shared/test/engine.test.ts`, que falla sin el arreglo.
- **m-d (op real de la app):** `club-sync.test.ts` arma el canje con `loadClubRedemptions`, `resolveClubClientIds`, `clubView`, `firstGiftDay` y `redeemClubCard`, como `useClubFlorece`, sobre el almacén del teléfono ya sincronizado, y lo manda al Worker de prueba: se guarda tal cual y sin `historical`.
- **m2:** el hueco 0006/0007/0009 en migraciones queda aceptado sin cambio.
- **Pruebas de la vuelta:** app `npx tsc --noEmit` PASS y `npx vitest run` PASS (223 archivos, 2774 pruebas); `src/flows` PASS (11); shared `npx tsc --noEmit` PASS y `npx vitest run` PASS (48 archivos, 686 pruebas); server `npx tsc --noEmit` PASS y `npx vitest run` PASS (38 archivos, 431 pruebas). El aviso de workerd «code had hung» sale una vez por corrida del Worker: WARN ya clasificado en [E-054](E-054-security-hardening.md), sin fallar pruebas.

## Pendiente

- Tarea 3.1: verificación manual en navegadores con datos ficticios.
- Tareas 3.2 y 4.1: marcar 3.3 y 3.3.1 de `redeem-club-florece-once` y revisión independiente final.


## Revalidación del canje con confirmación del servidor · 20 de diciembre

Código de Club `4be88414`. Exportación aislada de taller ficticio `index-274a536f2bbd784b7d3bd0ad0d963fe0.js`. Worker 76/76. App de Club y shell 71/71. Revisión visual independiente en Edge de escritorio y WebKit a 360 × 800 con texto al 200 %.

- Con la confirmación retenida se envió una operación. El aviso pendiente recibió el foco y «Deshacer» siguió deshabilitado. No había registros confirmados. La ficha muestra la proyección local mientras el aviso dice que el canje sigue pendiente.
- Tras el acuse quedaron un canje y un regalo confirmados. El aviso recibió el foco y «Deshacer» quedó disponible.
- Al rechazar en WebKit, el aviso recibió el foco. La ficha volvió a ocho sellos, sin regalo y con Canjear disponible.

La prueba usa datos ficticios y no sustituye las sondas del candidato p7 en producción.
