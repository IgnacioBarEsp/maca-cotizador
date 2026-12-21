# Parches para archivos calientes (#566)

Estos parches se aplicaron en el mismo change (PR #586): `sync.ts`, `ConnectedQuote117.tsx`, `dictionary.ts`, `protocol/*` y la migración 0008 ya los traen, con los arreglos de la revisión independiente (M1 a M4). Este archivo queda como registro de lo que se pidió; donde difiera del código, manda el código. Lo que hacía falta para cerrar las tareas 2.1 a 2.4 está aquí. La lógica ya está escrita y probada en archivos nuevos:

- `product/shared/src/domain/club-gift-day117.ts`: el día para recoger (regla 5, tarea 2.5).
- `product/shared/src/domain/club-redemption117.ts`: lo que el Worker comprueba al canjear y al deshacer (reglas 3 y 4).
- `product/server/src/club.ts`: lo que el Worker lee de D1 para comprobarlo (grupo de fichas unidas, pedidos, pagos, canjes y calendario del taller).

Los números de línea son de `nube/sdd-club-web-v117` (2992541) y aproximados; la rama ya trae main con #547 (c1291c28).

## P1 · `product/shared/src/protocol/types.ts` (líneas 9 a 16 y 24 a 41)

La entidad `redemption`, protegida como `order`, y las dos escrituras adjuntas.

```diff
-export type EntityName = 'setting' | 'material' | 'model' | 'client' | 'quote' | 'order' | 'payment';
+export type EntityName = 'setting' | 'material' | 'model' | 'client' | 'quote' | 'order' | 'payment' | 'redemption';
@@
-export const PROTECTED_ENTITIES: readonly EntityName[] = ['quote', 'order'];
+export const PROTECTED_ENTITIES: readonly EntityName[] = ['quote', 'order', 'redemption'];
@@ export interface Operation {
   initialPayment?: { id: string; fields: Fields };
+  /** #566: the redemption written with its gift order (`order` create) or its redo (`baseRevision` of the undone one). */
+  redemption?: { id: string; kind: 'create' | 'update'; baseRevision?: number; fields: Fields };
+  /** #566: the cancellation of the gift written with an undo (`redemption` update), with the gift's `baseRevision`. */
+  giftCancel?: { orderId: string; baseRevision: number; fields: Fields };
   protocolVersion: number;
```

Y en la lista `ENTITIES` del mismo archivo, `'redemption'` al final. Prueba: `product/shared/test/contract.test.ts` sigue en PASS y un caso nuevo comprueba que un `update` de `redemption` sin `baseRevision` da `missing_revision`.

## P2 · `product/shared/src/domain/dictionary.ts` (campos cerca de la línea 540, tipos de operación en la 664)

```diff
+  redemption: {
+    ...common,
+    createdAt: req(auditInstant),
+    clientId: req(id),
+    cardNumber: req(integer(1)),
+    attempt: req(integer(1)),
+    giftOrderId: req(text(64)),
+    redeemedAt: req(auditInstant),
+    redeemedBy: req(text(SHORT_TEXT_MAX)),
+    undoneAt: opt(auditInstant),
+  },
@@ const ALLOWED_KINDS
   payment: ['append'],
+  redemption: ['create', 'update'],
```

`giftOrderId` vacío no se admite: un canje subido de la meta del teléfono (regla 6) lleva el id del regalo que habría tenido, y el dominio lo trata como `sin_pedido` porque ese pedido no existe. Prueba: `dictionary.test.ts`, un registro válido y uno con `attempt: 0`.

`product/shared/src/domain/accounts.ts` (línea 36, no es caliente pero cambia por P1): `redemption: 'pedidos'` en `ENTITY_PERMISSION`, el mismo permiso que un pedido.

## P3 · Migración `product/server/migrations/0008_club_redemption.sql` (nueva)

Es la 0008 porque #557 usa la 0006 y #562 la 0007, y las dos se fusionan antes. Si cambia ese orden, toma el siguiente número libre.

La tabla `records` ya guarda cualquier entidad, así que la migración solo agrega un índice para leer el grupo sin recorrer todos los registros. No cambia ningún registro.

```sql
-- #566: lee los pedidos, pagos y canjes de un grupo de fichas unidas (product/server/src/club.ts).
CREATE INDEX IF NOT EXISTS records_club_client ON records (json_extract(fields, '$.clientId')) WHERE entity IN ('order', 'redemption');
CREATE INDEX IF NOT EXISTS records_payment_order ON records (json_extract(fields, '$.orderId')) WHERE entity = 'payment';
```

Reversión: `DROP INDEX records_club_client; DROP INDEX records_payment_order;`. Prueba: `product/server/test/club.test.ts` corre igual con y sin los índices.

## P4 · `product/server/src/sync.ts`

### P4.1 · `validate()` (línea 845 aprox.)

```diff
   if (op.initialPayment !== undefined) { … }
+  if (op.redemption !== undefined) {
+    const r = op.redemption;
+    if (op.entity !== 'order' || op.kind !== 'create' || !r || !ID_PATTERN.test(r.id)) return 'bad_redemption';
+    if (r.kind === 'update' && typeof r.baseRevision !== 'number') return 'missing_revision';
+    const problem = validatePatch(r.fields, 'redemption');
+    if (problem) return problem;
+  }
+  if (op.giftCancel !== undefined) {
+    const c = op.giftCancel;
+    if (op.entity !== 'redemption' || op.kind !== 'update' || !c || !ID_PATTERN.test(c.orderId) || !Number.isSafeInteger(c.baseRevision)) return 'bad_gift';
+  }
```

### P4.2 · Canjear: `planOperation`, rama `create` de `order` (línea 333, justo después de `prepareOrder`)

```diff
       const order = await prepareOrder(env, device, op, nowIso, log);
       if (!('fields' in order)) return order;
+      if (op.redemption) {
+        const clientId = String(op.fields.clientId ?? '');
+        const group = await readClubGroup(env.DB, clientId);
+        const { today, calendar } = await readGiftCalendar(env.DB, Date.parse(nowIso));
+        const incoming = { id: op.redemption.id, ...op.redemption.fields } as unknown as ClubRedemption;
+        const check = checkRedemptionCreate({
+          group, redemption: incoming, gift: { id: op.entityId, ...order.fields } as unknown as GiftOrder117,
+          by: device.uid, today, window: CLUB_FLORECE_WINDOW, calendar,
+          ...(op.redemption.baseRevision === undefined ? {} : { baseRevision: op.redemption.baseRevision }),
+        });
+        if (!check.ok) {
+          const stored = check.existing ? await readRecord(env, 'redemption', check.existing.id) : null;
+          return { ...invalid(op, check.reason === 'bad_pickup_date' ? `bad_pickup_date:${check.pickup}` : check.reason, current), ...(stored && { related: [stored] }) };
+        }
+        // Same batch: the redemption row (INSERT for `crear`, UPDATE … WHERE revision = baseRevision + guard for
+        // `rehacer`), its change_log line, then the gift order. The PRIMARY KEY (entity, id) turns a concurrent second
+        // `crear` into a failed batch; the retry re-reads and answers `id_in_use` with the stored record.
+        return { statements: [applied, log('redemption', incoming.id, check.kind === 'crear' ? 'create' : 'update'), redemptionWrite(check.kind), log('order', op.entityId, 'create'), insertRecord(order.fields), ...order.extra], returnedRecord: 4 };
+      }
```

`redemptionWrite` es el `INSERT … RETURNING *` (o el `UPDATE … SET revision = revision + 1 … WHERE revision = ?` seguido de `guard()`) del canje, con `createdBy`/`createdAt` del dispositivo. `isApplied` ya devuelve `duplicate` a un reenvío del mismo `opId`, así que repetir la misma escritura no crea un segundo regalo.

Pruebas, en `product/server/test/club-sync.test.ts` con `newClient()` y `push()`:
1. Canjear con 8 sellos aplica el canje y el regalo en una sola transacción (los dos registros, mismo `seq` de lote).
2. Cada rechazo: `bad_redemption`, `jardin_incompleto`, `tarjeta_equivocada`, `fuera_de_fechas`, `bad_gift`, `bad_pickup_date:domingo`.
3. Dos sesiones sin red canjean la misma tarjeta: la segunda recibe `id_in_use` con el canje guardado en `related` y su regalo no existe en el servidor.
4. Rol sin `pedidos` y sesión revocada: `sin_permiso` y nada escrito.

### P4.3 · Deshacer: rama `update` de `redemption` (línea 360 aprox., donde se arma el `update` protegido)

```diff
+    if (op.entity === 'redemption' && op.kind === 'update') {
+      const group = await readClubGroup(env.DB, String(current?.fields && JSON.parse(current.fields).clientId));
+      const giftRow = op.giftCancel ? await readRow(env, 'order', op.giftCancel.orderId) : null;
+      const check = checkRedemptionUndo({
+        group, redemption: { id: op.entityId, ...merged } as unknown as ClubRedemption, baseRevision: op.baseRevision!,
+        gift: giftRow ? { id: giftRow.id, state: String(JSON.parse(giftRow.fields).state), revision: giftRow.revision } : null,
+        cancel: op.giftCancel ? { orderId: op.giftCancel.orderId, state: String(op.giftCancel.fields.state), baseRevision: op.giftCancel.baseRevision } : null,
+      });
+      if (!check.ok) return invalid(op, check.reason === 'conflicto' ? 'conflict' : check.reason, current);
+      // Same batch: UPDATE redemption WHERE revision = baseRevision, guard(), UPDATE order (cancel) WHERE revision =
+      // giftCancel.baseRevision AND json_extract(fields,'$.state') <> 'entregado', guard(). A delivery that lands
+      // first changes the gift's revision, so the undo aborts: delivering and undoing at once leaves one of the two.
+    }
```

La cancelación pasa además por `validateOrderChange` como cualquier cancelación (historial de estados y auditoría). Pruebas: deshacer antes de entregar cancela el regalo; con el regalo `entregado` da `regalo_entregado`; con una tarjeta posterior activa da `no_es_la_ultima`; entregar y deshacer a la vez desde dos clientes deja solo uno de los dos.

### P4.4 · Imports (línea 30 aprox.)

```diff
+import { readClubGroup, readGiftCalendar } from './club';
+import { CLUB_FLORECE_WINDOW, checkRedemptionCreate, checkRedemptionUndo, type GiftOrder117 } from '../../shared/src/domain/club-redemption117';
+import type { ClubRedemption } from '../../shared/src/domain/club-florece';
```

## P5 · App (no caliente, fuera de este encargo sin pantalla)

`product/app/src/club/clubFlorece.ts`, línea 18: que `CLUB_WINDOW` sea `CLUB_FLORECE_WINDOW` de `club-redemption117.ts`, para que la app y el Worker cuenten con las mismas fechas. Prueba: `clubFlorece.test.ts` sin cambios.

`product/app/src/flows/registry.ts` (F-10 Clientas, tarea 1.2) y la pantalla «Arreglo sorpresa» (tarea 2.7) los hace quien haga las pantallas. «Elige la entrega» usa `firstGiftDay`, `giftDays` y `highDemandNotices` de `club-gift-day117.ts`.

## Calendario de #547

#547 ya está en main. `giftCalendar117(setting, today)` sigue `giftDate()` de v1.17: lee `dates117` del registro `setting` con `readDates547` y bloquea solo sus temporadas altas (`peaks`, de `from` a `to`, ambos incluidos). Una fecha anual (`annual`) no bloquea nada por sí sola, y `dates117.enabled`, el interruptor de avisos, no cambia el bloqueo. Los días sin envío siguen en `noDeliveryDates`. Los descansos (`noDeliveryWeekdays`) también se saltan: es la única diferencia con v1.17, anotada en `docs/residencia/descartadas.md` (#566). Sin un `dates117` legible, las tres semanas de #199 hacen de temporadas altas. `readGiftCalendar` del Worker lee el mismo registro, así que el servidor repite la regla sin otro parche.
