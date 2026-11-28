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
  - `src/domain/dictionary.ts` (agregar `order` y `payment`, inmutables `quoteId`/`folio`/`origin`, solo-servidor `folioReview`/`anonymizedAt`);
  - pruebas unitarias y negativas.
- **Servidor (`product/server`):**
  - `src/sync.ts` (correcciones de `prepareOrder`, 7 estados, transiciones con `stateHistory`, `createdBy`, `folioReview` booleano);
  - actualización de fábricas en `test/` y simulador de convergencia de 12 semillas.
- **App (`product/app`):**
  - `src/order/` (`repository.ts`, `folio.ts`, `receipt.ts`, `notifications.ts`);
  - `src/platform/notifications.ts` y `notifications.native.ts` (`expo-notifications` `57.0.21`);
  - pantallas y hojas: puente en `QuoteShareScreen`, asistente de 3 pasos + mostrador, `Pedidos` agenda, detalle/seguimiento, pagos/reversas, entrega/cancelación, `OrderReceiptScreen`, «Flores e insumos por comprar», «Pedido de plataforma», «Mis reglas de entrega y pagos», lista de pedidos en `ClientsScreen` (`#91`), actualización de `Root.tsx`, `MoreScreen.tsx`, `kit.tsx` (`Tag` danger y targets ≥ 48 px) y `vocabulary.test.ts`;
  - `package.json` y `package-lock.json` (`expo-notifications` `57.0.21`).
- **Documentación y externo:**
  - `10-data-model.md` (ajuste menor si se precisa preferencia local del resumen diario sin tocar esquema);
  - `E-017`, `04-history.md`, `05-backlog-and-hours.md`, `03-decisions.md` (si hay confirmación de sesión) y `residency-state-review.json`;
  - comentarios de cierre en `#55`–`#60`, `#93`–`#96` y avance en `#54`, `#91`; despliegue QA (Worker primero) y nuevo APK `preview`.

## 3. Comportamiento objetivo

- Una cotización aceptada se convierte en pedido en 3 pasos (o venta en tienda en 1 acción), con folio único offline (`D3-0142`), 7 estados claros, pagos por anexión con saldo derivado, evidencia `D-028` al entregar y comprobante compartible sin costos.
- La pestaña `Pedidos` centraliza agenda Hoy/Mañana/Semana, búsqueda por folio, «Flores e insumos por comprar», pedidos manuales de plataforma, reglas editables con aviso no bloqueante y recordatorios locales genéricos sin datos personales.

## 4. Fuera de alcance

- Por presupuesto, ramo especial, imagen de referencia y varias opciones en un mensaje (`#48`, `#49`, `#92`).
- Fusión de clientes, borrado a petición y anonimización por retención (`#97`).
- Reportes de temporada (`#66`) y enlace público de seguimiento (`#98`).
- Despliegue en cuentas definitivas de MACA y carga de datos reales (`D-019`, `D-039`, bloque 8–18 dic).
