# Línea base acotada a 134-A (`client-relationships`)

## 1. Verificación sobre el `main` de hoy

Revisión estática de solo lectura el 30 de noviembre de 2026 sobre `main` en `ce2966423fb8c12bf035d37c68feb3c0fdc380d5`. Se cotejaron contra ese commit las rutas de la línea base del 29 de noviembre que toca 134-A; las referencias de 134-B y 134-C no se arrastran a este documento. No se ejecutaron pruebas ni se modificó código.

Correcciones concretas a las referencias anteriores:

| Referencia del 29 de noviembre | Ubicación comprobada hoy |
|---|---|
| `Root.tsx:236-241` | La pestaña Clientes está en `Root.tsx:235-240`; la cotización y su regreso están en `Root.tsx:271-274`. |
| `ClientsScreen.tsx:164-167` | Los filtros por `clientId` están en `ClientsScreen.tsx:164-166`; la ficha completa llega hasta la línea 203. |
| `ClientsScreen.tsx:171-198` | El contenido actual de la ficha está en `ClientsScreen.tsx:171-200`. |
| `designContract.test.ts:95-100` | La prueba de las cinco pestañas está ahora en `designContract.test.ts:179-184`; las reglas de pantallas reorganizadas están en `25-36` y `104-145`. |

Las demás rutas y rangos citados abajo también se leyeron en el commit actual. No se usa una línea de la rama antigua como evidencia sin esta comprobación.

## 2. Estado real que toca 134-A

### Cliente y proyección

- `CLIENT_CHANNELS` sigue siendo `whatsapp`, `instagram`, `facebook`, `visita`, `plataforma` y `otro` (`product/shared/src/domain/quote.ts:15-16`). No hace falta ampliarlo para 134-A.
- `createdAt` ya es obligatorio en el contrato común, y `client` ya lo persiste junto con nombre, teléfono, canal y nota (`product/shared/src/domain/dictionary.ts:181-184`, `230-238`). El change no altera ese diccionario.
- `ClientInput` y `ClientRecord` están en `product/app/src/quote/repository.ts:54-67`. `ClientRecord` todavía no expone `createdAt`; `readClient` valida y proyecta los demás campos en `117-126`. Por tanto, «desde» solo requiere una ampliación de la proyección de la app.
- `readQuotes` omite tombstones y fichas inválidas o con `mergedInto`, y ordena clientes y cotizaciones en `product/app/src/quote/repository.ts:138-160`. No existe un contador de clientes ilegibles; esa compatibilidad pertenece a 134-B, no se introduce aquí.
- `saveClient` ya crea y edita con parches, normaliza teléfono, valida y serializa escrituras por almacén (`product/app/src/quote/repository.ts:520-560`). El formulario actual permite alta y edición de nombre, teléfono, canal y nota (`product/app/src/ui/ClientsScreen.tsx:59-123`). Se puede reutilizar sin otra ruta de persistencia.

### Cotizaciones, pedidos y registros ilegibles

- `QuoteRecord` y `OrderRecord` exponen `clientId`; el pedido también expone `quoteId`, `state`, `createdAt`, `pending` y `practice` (`product/app/src/quote/repository.ts:32-45`, `product/app/src/order/repository.ts:11-35`).
- Al convertir, `orderQuoteSnapshot` copia el `clientId` de la cotización (`product/shared/src/domain/order.ts:105-115`) y `convertOrder` conserva `quoteId` (`product/app/src/order/repository.ts:116-143`). Aceptar una cotización y crear el pedido siguen siendo operaciones distintas (`product/app/src/quote/repository.ts:435-477`).
- `readOrders` descarta tombstones y registros inválidos, y calcula `pending` por `seq === 0` y `practice` por el folio `L0-` (`product/app/src/order/repository.ts:61-92`). Los pedidos de práctica no representan compras y se borran al vincular la cuenta (`openspec/specs/product-orders/spec.md:43-61`). Un pedido vinculado todavía pendiente de sincronizar sí puede ser una entrega real.
- `quoteOrder(id, orders, conflicts, failed)` ya resuelve conversiones normales, en conflicto o fallidas (`product/app/src/order/repository.ts:101-111`). Para las cifras basta un conjunto de `quoteId`, de modo que dos pedidos no eleven dos veces el numerador.
- Hoy `QuoteBook.unreadable` solo agrega cotizaciones (`product/app/src/quote/repository.ts:69-76`, `81-85`, `138-160`) y `readOrders().unreadable` agrega pedidos y pagos (`product/app/src/order/repository.ts:61-77`). Ninguno conserva la relación entre lo ilegible y un cliente; para avisar cifras incompletas hace falta proyectar ese vínculo en la app, sin adaptar campos desconocidos ni tocar el Worker.
- No existen funciones de estadísticas, niveles o etiquetas de relación por cliente. Las colecciones actuales se filtran directamente por igualdad exacta de `clientId` en `ClientsScreen.tsx:164-166`.

### Pantalla y navegación

- La lista actual muestra nombre y teléfono o canal (`product/app/src/ui/ClientsScreen.tsx:31-45`), no un dato calculado de la relación.
- La ficha actual separa Pedidos y Cotizaciones y muestra folio, total, saldo, estado y precio (`product/app/src/ui/ClientsScreen.tsx:164-200`). No tiene cifras agregadas, nivel, moño, «desde», acciones de contacto, historial unificado ni «+».
- La pestaña ya existe en `product/app/src/shell/Root.tsx:235-240`. Una cotización abierta desde Clientes vuelve a esa pestaña mediante el flujo de `Root.tsx:271-274`; `settingsRoutes.test.ts:26-39` vigila esa ruta.
- El único comienzo de cotización desde catálogo deja `clientId: null` (`product/app/src/quote/repository.ts:202-212`). El «+» necesita una ruta de app que reutilice esa cotización de ramo y asigne el id antes de editar; no hay que crear una entrada de datos nueva.
- No existe un ayudante para llamar o abrir WhatsApp en `product/app/src`. `art.tsx:5-43` ya tiene el icono de WhatsApp, pero no uno de teléfono. `OrderKit.tsx:21-37` ya contiene el moño dorado reutilizable.

### Contrato visual y cobertura

- Las fuentes, colores sólidos y objetivos de 48 px están en `product/app/src/ui/theme.ts:3-28`, `40-59`. El subrayado aprobado `#7D8A96` necesita un token sólido y una comprobación de contraste de 3:1 sobre crema.
- `designContract.test.ts:25-36` define las reglas anti-slop y `104-145` sus mutaciones negativas; todavía no vigila Clientes. La prueba de pestañas está en `179-184`.
- No hay `ClientsScreen.test.ts(x)` ni otra prueba de render de Clientes. Las pruebas de repositorio sí cubren normalización, búsqueda y duplicados (`product/app/src/quote/repository.test.ts:125-136`, `476-490`), y las de pedidos cubren ilegibles (`product/app/src/order/repository.test.ts:95-100`).
- La spec vigente «Minimal client file» está en `openspec/specs/product-quoting/spec.md:156-178`; sus escenarios de pedidos todavía exigen folio, total y saldo. La regla anti-slop vigente está en `openspec/specs/product-experience/spec.md:213-234` y todavía no incluye Clientes.

## 3. Superficie prevista

- **App:** `quote/repository.ts` y `order/repository.ts` para proyecciones; un módulo puro de relación por cliente; `ClientsScreen.tsx` y una pieza presentacional separada para lista/ficha; `Root.tsx` para la cotización preasignada; un ayudante de contacto; `art.tsx` y `theme.ts` para teléfono y subrayado.
- **Pruebas:** casos puros de cifras/niveles/historial, proyección de `createdAt` e ilegibles, rutas, acciones simuladas de contacto y ampliación con casos negativos de `designContract.test.ts`.
- **Specs:** `product-quoting` («Minimal client file», bloque `MODIFIED` completo) y `product-experience` («Reorganized screens avoid generic AI patterns», bloque `MODIFIED` completo).
- **Evidencia futura:** E-021, con capturas ficticias en Edge a 360 × 800 y en Galaxy S21, autoauditoría, recién llegado, pruebas completas y revisión adversarial.
- **Sin cambios:** `product/shared`, `product/server`, D1, protocolo, despliegue del Worker, diccionario compartido, cumpleaños, descubrimiento, archivado y unión.

## 4. Pruebas actuales

Este borrador no ejecuta suites ni declara PASS. Antes de tocar código, la tarea 0.2 registrará en E-021 las cifras de `npm test` de `product/app` y `product/shared`; al cerrar se compararán para demostrar que no se perdieron pruebas.
