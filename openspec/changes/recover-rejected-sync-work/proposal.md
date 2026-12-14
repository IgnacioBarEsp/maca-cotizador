## Why

[#262](https://github.com/IgnacioBarEsp/maca-cotizador/issues/262): un cambio que el servidor rechaza al sincronizar debe poder verse y recuperarse. Antes, el aviso de un pedido rechazado decía solo «Pedido.», un pago inválido quedaba enterrado, lo que una restauración del servidor le quitaba a la cuenta no lo leía nadie, y entrar con otra cuenta en el mismo teléfono borraba la base antes de guardar la copia de lo no enviado: un corte entre las dos escrituras lo perdía. La revisión de Codex sobre `68bafea` lo marcó como Blocker.

## What Changes

- **Avisos de rechazo (262a, E-064).** M1: el aviso de un pedido nombra su folio. M2: un pago rechazado por inválido espera en «Pagos por revisar» con importe, fecha y forma de pago; un pago con fecha futura se corrige con el día en que se recibió. Antes de volver a capturar se avisa si ya hay un pago o pedido igual. Las anulaciones rechazadas dicen qué pasó con el pago original.
- **Lo perdido al restaurar (M3, P-18 B).** «Se perdió al restaurar tu cuenta» lista cada registro con lo que solo existe en esa copia, «Borrar …» o «Quitar la copia de …» con «Deshacer». Hasta que un pull llega a su última página, la fila dice «Falta revisar si tu cuenta lo tiene» y no ofrece borrar.
- **Aceptación tras «No la mandé» (n1, n2, q1).** La aceptación repite `ACCEPTED_VERSION` y el servidor la acepta solo si coincide con la versión aceptada; si no, conflicto. El teléfono que tocó «No la mandé» se entera de la respuesta de la clienta. Sin catálogo cargado se dice que los precios no se revisaron.
- **Cambio de cuenta (262b, E-070, P-13 C).** `switchAccount` y `finishSwitch` escriben y releen la copia en la ranura `aside` antes de borrar, con una marca que `startSession` retoma. Antes de verificar solo se muestran cantidades y el correo oculto. Borrar lo apartado pide la contraseña de su cuenta.
- **Revocación y alcance (D-053 a D-056).** Revocar el teléfono borra todo, lo apartado incluido. Si solo la cuenta sale del allowlist, el servidor responde `device_revoked` con `revoked: 'account'` y el teléfono borra lo de esa cuenta. Lo ya rechazado vuelve rechazado. Lo perdido al restaurar es de la cuenta que lo perdió.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-foundation`: lo rechazado y lo perdido al restaurar se ven y se recuperan; cambio de cuenta sin pérdida; alcance de la revocación.
- `product-orders`: pagos y pedidos rechazados esperan revisión con sus datos.
- `product-quoting`: la aceptación tras «No la mandé» se compara con la versión aceptada.

## Impact

- **App:** sesión (`useSession.ts`), `DeviceScreen.tsx`, `recovered.ts`, revisión de pagos, avisos de «Tu cuenta», almacenes IndexedDB (versión 2) y SQLite (tabla `aside`).
- **Shared:** `engine.ts` (`SyncReport.revoked`, `META.restorePull`, alcance de `wipeRevokedStore`), `store.ts` (`WipeOptions`), `contract.ts`, `types.ts` (`ErrorBody.revoked`).
- **Servidor:** `auth.ts` agrega `revoked: 'account'`; `sync.ts` compara `ACCEPTED_VERSION` al aceptar. Sin migración.
- **Documentación:** E-064, E-070, D-053 a D-056 en `03-decisions.md`, guía 06 (accesos), `08-architecture`, `10-flujos` (F-13b, F-16) y galería P-13 C y P-18 B.
- **Dependencias:** ninguna nueva.
