# E-028. Mostrar el pedido real al recuperar un pago ya anotado

Cambio asociado a [#178](https://github.com/IgnacioBarEsp/maca-cotizador/issues/178) (`show-original-order-on-payment-recovery`). Línea base anterior: `3a30373` (`origin/main`), tras cerrar `#164` (`E-022`); DoR 13/13 PASS.

## Resumen del problema y solución verificada

| Escenario | Comportamiento previo (`3a30373`) | Comportamiento verificado (`show-original-order-on-payment-recovery`) |
| --- | --- | --- |
| Pago rechazado por `id_in_use` o `payment_id_in_use` | `paymentReviews` ignoraba `id_in_use` en pagos y el Worker devolvía el pedido en `payment_id_in_use` sin incluir el pago canónico | El Worker incluye el pago canónico en `related`, `SyncEngine` lo conserva sin sobreescribirlo con tombstone y `paymentReviews` muestra «Pago ya anotado» sin opción de escribir en B |
| Reconciliación cuando A ya tiene el pago | `reconcilePayment` devolvía `true` sin identificar el pedido real A | `SyncEngine.reconcilePaymentWrite` verifica e inserta bajo el candado `serializeMutation`, devolviendo `{ status: 'already_recorded', orderId, paymentId, amountCents, effectiveDate }` con datos canónicos |
| Pedido original A aún pendiente de descarga | Riesgo de navegar a «El pedido ya no está disponible» o perder la revisión persistida | «Ver el pedido» aparece solo cuando A existe localmente; si aún no llega A, muestra «Actualizar», conserva la revisión persistida y nunca expone el importe del intento rechazado |
| Pago pendiente genuino (`gone` / `unknown_order` / `order` `id_in_use`) | Conservaba confirmación o permitía error silencioso tras colisión de pedido | `PaymentReview` distingue por fila pendiente vs recuperado, usa `PaperRow` accesible (`radiogroup`, `>= 48 px`, contraste `6,35:1`), reinicia confirmación al cambiar pedido y mantiene el reintento tras fallo previo |

## Decisión aprobada y auditoría visual (Protocolo 08)

El 3 de diciembre de 2026 Ignacio aprobó mostrar **Pago ya anotado** con los datos del pedido original y la acción directa **Ver el pedido**.

### Capturas e integridades (Edge con datos ficticios)

- `docs/residencia/evidence/E-028/pago-ya-anotado.png` (`360×800`, `sha256: 5f9dded22e5e0b1bbd5902cefff7155ebabc9ce2f89dd34cc6ad3556355241cc`)
- `docs/residencia/evidence/E-028/pago-pendiente.png` (`360×800`, `sha256: 59dc454b618de3330ea94be732656685e65c0765146d603d1781a530ada2a13e`)
- `docs/residencia/evidence/E-028/pago-ya-anotado-320.png` (`320×560`, `sha256: 6902FB021CAEF292EFCEAB71879F2A9CDF22D09FEA4FB799BF6684C619029DA1`)

### Resultados de prueba en frío y primer vistazo (Gemma 4 `google/gemma-4-12b-qat`)

- `pago-ya-anotado.png`: prueba en frío **PASA** · primer vistazo **PASA** (`[0, 0, 0]`). Comprende la revisión de pagos y la acción «Ver el pedido» al detalle de `D1-0101`.
- `pago-pendiente.png`: prueba en frío **PASA** · primer vistazo **PASA** (`[0, 0, 0]`). Comprende asignar un pago pendiente al pedido elegido; el selector `PaperRow` y el botón secundario conservan la jerarquía del importe `$200.00`.

### Tabla de autoauditoría (Paso 5 · Protocolo 08)

| Regla | Estado en `E-028` | Detalle |
| --- | --- | --- |
| Un propósito por pantalla | PASS | «Pagos por revisar» separa claramente pagos ya anotados en otro pedido (sin selector) de pagos pendientes por asignar |
| Máximo 12 elementos visibles | PASS | Tarjeta recuperada: 6 elementos visibles (ícono de mensaje, título, etiqueta «Pago ya anotado», importe+fecha, pedido real, botones «Ver el pedido» / «Entendido») |
| Sin texto instructivo redundante | PASS | Se retiró la frase general contradictoria superior; cada fila indica su estado en una línea concisa |
| Objetivos táctiles `>= 48 px` y contraste | PASS | Todos los botones compactos, `PaperRow` (`radiogroup`), interruptor y enlaces miden `>= 48 px`; contraste de selección en `PaperRow` `6,35:1` sobre papel |
| Patrón de casa y un único acento dorado | PASS | Dibujo `message` + marca de selección `PaperRow` usan el acento dorado de la casa; «Anotar en el pedido elegido» usa botón secundario en contorno |
| Responsividad `320×560` | PASS | Fecha (`2026-11-27`) en una sola línea (`1` rect), nombre largo envuelto sin desborde (`scrollWidth <= 320`); nota menor sobre solape visual de la banda superior al desplazar bajo la barra de marca (retirada posteriormente en `#171`) |

## Revisión adversarial independiente (Codex CLI)

Se ejecutaron tres rondas de revisión adversarial independiente (`gpt-6.2-sol`, sandbox `read-only`, excluyendo `docs/residencia/private/`) cubriendo ambas mitades (**código** y **diseño UX**):

- **Ronda 1 (`review-codex-178.md`):** reportó 2 Blockers de integridad (`payment_id_in_use` en `initialPayment` sin registro canónico en `related` y carrera posible entre lectura de conciliación y `pull`), 3 Majors de código (importe/fecha rechazados en lugar de canónicos, consumo prematuro de «Ver el pedido» sin A local y caché `recovered` no acotada a `dataScope`) y 3 Majors + 1 Question de UX (frase introductoria contradictoria, jerarquía de «Venta en tienda» / botón relleno, selector de pedidos sin contraste/semántica `>= 3:1` y captura faltante a `320×560`).
- **Ronda 2 (`review-codex-178-r2.md`):** verificó cerrados los 2 Blockers y los Majors 4, 5 y UX 1-3; señaló 2 Majors de código (colisión de `order` `id_in_use` confundida con colisión de pago y descarte de revisión en descarga parcial) y 1 Major de UX (mostrar importe rechazado dentro de `collisionPending`), además de 2 Minors y 1 Question de encuadre a `320 px`.
- **Ronda 3 (`review-codex-178-r3.md`):** verificó cerrados todos los Blockers y Majors en ambas mitades (**Código: 0 Blockers, 0 Majors · Diseño UX: 0 Blockers, 0 Majors**), quedando únicamente 1 Minor de evidencia por la banda superior parcial en la captura desplazada a `320×560` (heredada de la barra de marca vigente hasta `#171`).

## Verificación automática y local

| Validación | Resultado |
| --- | --- |
| Shared (`product/shared`) | `typecheck` PASS · `vitest run`: 11 archivos, 110 pruebas PASS. `engine.test.ts` cubre la cola de conciliación y una colisión por `SyncEngine.sync()` con y sin `related`. |
| Server (`product/server`) | `typecheck` PASS · `vitest run`: 14 archivos, 124 pruebas PASS (`orders.test.ts` verifica retorno de pago canónico en `related` sobre D1) |
| App (`product/app`) | `typecheck` PASS · `vitest run`: 46 archivos, 480 pruebas PASS + 9 pruebas Node PASS · `export:web:local` PASS |
| Edge (`scripts/test-payment-recovery.mjs`) | PASS · 360×800 y 320×560 con 0 errores de consola (`id_in_use` con importe/fecha canónicos distintos del intento rechazado, apertura real de D1-0101 y saldo `$350.00`, selector `PaperRow` y objetivos `>= 48 px`) |
| OpenSpec / Estado / Project OS | `npx --no-install openspec validate --all --strict` PASS (17/17) · `npm run residency:state:check` PASS antes del archivo · `npm run project-os:check` PASS |
| Android 15 en emulador de 16 KB | PASS · «Ver el pedido» abrió D1-0101 con el saldo correcto. Se resolvió `debt-9a041e4922be`. |

Con una respuesta del Worker que incluye `related`, el cliente conserva el abono del pedido original antes del siguiente `pull`. Con la respuesta anterior, conserva la revisión y recupera el abono al descargarlo. Tras reabrir el motor y reintentar, ambas rutas resolvieron el mismo importe canónico sin volver a enviar un pago. Se usaron datos ficticios. El cambio conserva el esquema D1 y las reglas vigentes de abonos.

## Compatibilidad y restauración

- El motor de `3a30373` se probó en una copia temporal con ambas respuestas del Worker. En los dos casos descargó el pago canónico en el siguiente `pull` y no volvió a transmitir el anticipo. El motor actual también pasa los dos casos. Se conserva el comportamiento al volver a la versión anterior.
- Una base D1 ficticia se exportó y restauró en otro directorio con Wrangler local. Coincidieron las siete tablas verificadas, quedó un solo abono y los saldos fueron 6500 y 10000 centavos. SQLite en solo lectura devolvió `integrity_check=ok`. SHA-256 de las filas comparadas `dbe68613908c85d83602f30cd57d0364adbd92e7011c4c14166ad601d71cbbcf`.
- Ignacio aprobó «Pago ya anotado» y «Ver el pedido» en #178. El ensayo aplica al alcance ficticio de QA bajo las decisiones D-019, D-039 y D-044. El Worker devuelve el registro canónico por la ruta autenticada de sincronización y la interfaz utiliza el importe y la fecha de ese registro. Se conservan los plazos de retención y el requisito de confirmación de MACA para los datos reales.

## Abrir el pedido del abono en Android

En el emulador Android 15, 16 KB y 360 × 800, el aviso mostró el importe canónico de $350.00 y su fecha del 27 de noviembre. «Ver el pedido» abrió el folio D1-0101, con saldo de $170.00 sobre $520.00 de total. El intento rechazado del caso ficticio correspondía a D1-0102 y era de $120.00. El [aviso](E-028/android-aviso.png) y la [ficha abierta](E-028/android-pedido.png) muestran el folio y el ramo que coincidieron. SHA-256 del APK aislado `A29B2A1019F9433278CA2B84AF0257E82851C2C70E878B9DD548B5E17E117CC3`.
