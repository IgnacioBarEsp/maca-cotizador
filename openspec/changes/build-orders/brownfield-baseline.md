# Brownfield baseline — Pedidos y seguimiento (`build-orders`)

## 1. Estado actual (tras `#112`)

- **Dominio compartido** (`product/shared`):
  - `dictionary.ts` valida campo por campo y por registro completo únicamente `setting`, `material`, `model`, `client` y `quote` (`DICTIONARY_ENTITIES`); aún **no** valida `order` ni `payment`;
  - `quote.ts` ya soporta `entry: 'mostrador'` y transición directa `borrador -> aceptada` en mostrador; `seed.ts` ya siembra `depositPercent`, `leadTimeHours`, `shifts`, `noDeliveryWeekdays`, `shiftChangeCutoff`, `cancelWindowHours`, `settleBeforeShipping` y `zones` en `setting/global`;
  - pruebas: `shared` 72/72 en rama `#112`.
- **Servidor** (`product/server`):
  - `0001_init.sql` ya incluye las tablas auxiliares `order_quote`, `folios`, `payment_reversal` y `devices.folio_high`;
  - `sync.ts` ya protege `order` por revisión (`prevOpId`) y restringe `payment` a `append` con unicidad de reversa, pero conserva deuda del *spike*: `ORDER_STATES` usa estados viejos (`nuevo`, `en_espera_de_envio`), `prepareOrder` exige `quoteId` string rechazando pedidos `plataforma`, guarda `folioReview: 1` (entero en lugar de booleano), no valida que la cotización esté `aceptada`, no exige `createdBy === device.uid` en `order`/`payment`, y aplica tope suelto de 2 000 caracteres sin validar diccionario;
  - pruebas: `server` 98/98 en rama `#112`.
- **App** (`product/app`):
  - `Root.tsx` muestra 4 pestañas (`Cotizar`, `Cotizaciones`, `Catálogo`, `Más`); el icono `pedidos` ya existe en `art.tsx`;
  - `QuoteShareScreen.tsx` ya marca `aceptada` con «Ya aceptó», pero aún no permite convertir en pedido;
  - `MoreScreen.tsx` no expone edición de reglas operativas (`setting/global`); `expo-notifications` no está instalado;
  - `E-015` dejó 2 campos numéricos por debajo de `48 dp` (`32 dp` y `46 dp`);
  - pruebas: `app` 137/137 en rama `#112`.
- **Entorno y datos:** Worker, D1, KV y Firebase QA funcionan en cuentas de Ignacio a USD 0 con datos ficticios (`E-015`).

## 2. Superficie tocada

- **Shared (`product/shared`):**
  - `src/domain/order.ts` (nuevo: 7 estados, transiciones, balance derivado, flores e insumos por comprar, evaluación de 6 reglas);
- `src/domain/dictionary.ts` (agregar `order` y `payment`, inmutables `quoteId`/`folio`/`origin`, solo-servidor `folioReview`/`anonymizedAt`; importes positivos salvo reversa exacta negativa);
  - pruebas unitarias y negativas.
- **Servidor (`product/server`):**
- `src/sync.ts` (conversión idempotente en un batch, snapshot cotejado con cotización aceptada, guardia de pago/baja en batch, reserva `order_quote` tras baja, 7 estados, transiciones con `stateHistory`, `createdBy`, `folioReview` booleano);
  - actualización de fábricas en `test/` y simulador de convergencia de 12 semillas.
- **App (`product/app`):**
- `src/order/` (`repository.ts`, `folio.ts`, `receipt.ts`, `notifications.ts`; outbox/rechazos de pago recuperables);
  - `src/platform/notifications.ts` y `notifications.native.ts` (`expo-notifications` `57.0.21`);
- pantallas y hojas: puente en `QuoteShareScreen`, captura previa a confirmación + recuperación visible, mostrador, agenda Hoy/Mañana, detalle/seguimiento, pagos/reversas, entrega/cancelación, `OrderReceiptScreen` desde proyección pública y lista de pedidos en `ClientsScreen` (`#91`); plataforma, resumen ampliado y reglas completas quedan detrás de aprobación posterior;
  - `package.json` y `package-lock.json` (`expo-notifications` `57.0.21`).
- **Documentación y externo:**
  - `10-data-model.md` (ajuste menor si se precisa preferencia local del resumen diario sin tocar esquema);
  - `E-017`, `04-history.md`, `05-backlog-and-hours.md`, `03-decisions.md` (si hay confirmación de sesión) y `residency-state-review.json`;
  - comentarios de cierre en `#55`–`#60`, `#93`–`#96` y avance en `#54`, `#91`; despliegue QA (Worker primero) y nuevo APK `preview`.

## 3. Comportamiento objetivo

- Se capturan los datos antes de confirmar; una intención idempotente guarda quote/order/folio/outbox localmente, y un solo batch del Worker aplica el resultado o revierte todo. El folio sigue el asignador local atómico existente.
- La baja y el pago se resuelven con una guardia dentro del batch. Una captura rechazada permanece en revisión tras reiniciar, no se contabiliza y solo se reconcilia con confirmación humana.
- El piloto contiene estados, entrega/cancelación, pagos/saldo, comprobante desde una proyección pública única, agenda Hoy/Mañana y avisos locales genéricos. El resto de funcionalidades extendidas espera la aprobación de alcance; no se considera cancelado.

## 4. Fuera de alcance

- Por presupuesto, ramo especial, imagen de referencia y varias opciones en un mensaje (`#48`, `#49`, `#92`).
- Fusión de clientes, borrado a petición y anonimización por retención (`#97`).
- Reportes de temporada (`#66`) y enlace público de seguimiento (`#98`).
- Despliegue en cuentas definitivas de MACA y carga de datos reales (`D-019`, `D-039`, bloque 8–18 dic).

## 5. Correcciones del diseño contra el baseline

La sección 1 describe la base del repositorio revisada en modo de solo lectura; no afirma que estas correcciones ya estén implementadas. Las decisiones y pruebas de implementación están en `design.md` y `tasks.md`. En particular, el Worker actual usa `D1.batch()` como transacción y el repositorio local ya asigna folio en la transacción de `createOrder`; el change debe reutilizar estas capacidades y cerrar los huecos de atomicidad, no inventar otro contador. `order_quote` actualmente se libera al borrar un pedido y el pago actualmente solo consulta el pedido antes del batch: ambos comportamientos son deuda a corregir y verificar.

El piloto no se considera completo por compilar: requiere prueba de interrupción/reintento, ambas órdenes de carrera pago-baja, persistencia tras reinicio, APK preview/16 KB y prueba física con dos dispositivos si las notificaciones nativas entran al piloto. E-017 debe registrar mediciones de CPU/D1, rollback con pedidos ya sincronizados, proyección pública centinela y comparación del contrato visual S21.
