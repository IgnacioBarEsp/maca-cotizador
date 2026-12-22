# Línea base (brownfield)

- Base: `main` `c8eb86f9` (21 de diciembre de 2026), con el canon v1.18 registrado (D-064, P-134) y la base web de #643 integrada. Esta propuesta parte de esa base; no incluye producto hasta su revisión.
- Fuente visual: HTML final v1.18 elegido por Ignacio (P-134) y recortes saneados privados de los flujos 3, 8, 18 y 20; la fuente y los recortes son privados y no se versionan ni enlazan. v1.17 es la línea base de lo construido; las piezas en tránsito no son canon nuevo. `docs/residencia/ux/08-protocolo-de-diseno.md` v2 y `docs/residencia/ux/11-galeria.md` (P-134) rigen la revisión de diseño.
- DoR de #649: `npm run sdd:ready:propose -- --issue 649` PASS 13/13 (21 dic 2026). Issue abierto; sin datos ni fotos reales.

## UI real v1.17 que se reemplaza

### F13 · Flores e insumos, conteo y Compras

- `product/app/src/ui/Materials117.web.tsx`: lista de materiales agrupada por tipo con buscador y vista agrupada/por separado (`usePresentationView117`), sin filtro por tipo ni cubetas de existencias; muestra glifo de stock/costo pendiente y abre `MaterialForm117.web.tsx`.
- `product/app/src/ui/MaterialForm117.web.tsx`: ficha con nombre, tipo, unidad, paquete, costo, presentaciones, temporada, sinónimos, nota, foto y precio de temporada; gestiona presentaciones pendientes y papelera de presentaciones (#615/#609). Conserva el patrón `MaterialForm` y los campos ya existentes del modelo `material` (`icon`, `color`, `family`, `seasonPriceCents`, `seasonUntil117`, `costChecked117`, `presentations`, `photoKey`). El costo por revisar se deriva de costo pendiente/`costChecked117` y presentaciones sin precio; no hace falta un flag nuevo.
- `product/app/src/ui/CountShelf117.web.tsx` y `Purchases117.web.tsx`: el conteo y las compras viven en hojas/paneles; `CountShelf117` ya rechaza filas con presentación por la pausa vigente y valida cantidades entre 0 y 99,999 con hasta dos decimales; `Purchases117` maneja periodos, faltantes, pedidos desplegables, modo y recuento por fila, con grid de dos columnas en el teléfono.
- `product/app/src/order/shelfStore117.ts` y `purchases117.ts`: `loadPurchases117`/`savePurchases117` y `changeStock541` ya escriben `setting/global.shelf117` con revisión, autor, permiso de catálogo, alias `stockAliases117`, historial de cambios (`changeStock541`) y rechazo de revisiones obsoletas. `product/server/src/sync.ts` protege `shelf117` por revisión y aplica la pausa de presentaciones (#615).
- En v1.17 no existen cubetas dibujadas, la pantalla de conteo «En el taller» con «Guardar n cambios» ni el filtro por tipo del canon; Compras aún se parte en dos columnas a <=850 px. El costo, existencias, faltantes, apartados y la pausa de presentaciones ya tienen contrato real y se reutilizan sin cambiar reglas ni precios.

### F14 · Administrar ramos

- `product/app/src/ui/Bouquets117.web.tsx` y `BouquetEdit117.web.tsx`: listado con tarjetas, búsqueda, favoritos, ficha y edición de ramo en hojas; la receta usa filas con controles de cantidad/presentación; los tamaños se manejan con chips y diálogos (`sizeDialog`, `dropSize`, `renameSize`). No hay receta de libreta, tarjetas dibujadas de tamaño, panel lateral de flores agrupado con contador por toque ni ocultación reversible por tamaño. La foto usa `photoKey`, `useBouquetPhotos117`, `usePhotoDraft`/`PhotoField`, compresión <=400 KB y KV privado (`images.ts`), con forma de arco v1.17; P-134 pide la forma final compartida (foto instantánea con cinta kraft) también en Cotizar.
- `product/app/src/catalog/bouquets117.ts`, `bouquetForm117.ts` y `repository.ts`: `beginBouquet117`/`bouquetInput117` representan el tamaño base como `id: null` (label `sizeName ?? 'Normal'`) y las variantes con `id`, `label`, `multiplier` y receta opcional `recipe117`. `saveBouquet117`/`saveModel` validan receta, nombres únicos, duplicados, referencias de materiales/presentaciones/colores y bloquean quitar un tamaño referenciado por cotizaciones con `quoteReferencesRemovedSize`. `modelFields` y `recordFields` reconstruyen `variants` con solo `id`, `label`, `multiplier` y `recipe117`; cualquier clave extra se pierde si ese escritor guarda.
- `product/shared/src/domain/bouquet-size117.ts`: `fromModel117` proyecta un `Model` a `Bouquet117` con `sizes` (base `id:null` primero y variantes después), `forSize117`, `pricedSize117`; `workshopCatalog117.ts` valida los registros con `validateRecord` antes de proyectar y Cotizar/Editor consumen esa proyección. `bouquetSizeKey117(modelId, sizeId)` usa el alias `${modelId}:base` para `null`, susceptible de colisión con un `id` de variante `"base"`.

## Datos y compatibilidad real

- El diccionario compartido (`product/shared/src/domain/dictionary.ts`) valida `model` de forma estricta en la raíz: cualquier campo raíz desconocido produce `bad_fields:<campo>:desconocido` y `workshopCatalog117` rechaza el catálogo completo. `isVariant` valida solo `id`, `label`, `multiplier` y `recipe117` opcional, por lo que tolera claves extra dentro de cada variante. El escritor v1.17 reconstruye `variants` y descarta esas claves extra.
- El tamaño base (`id:null`) no tiene entrada en `variants`; por tanto un flag por variante no puede ocultarlo. Se requiere un contrato que nombre explícitamente el tamaño base y las variantes por identidad estable, no por etiqueta, y que no introduzca un campo raíz nuevo que rompa el lector v1.17 estricto.
- `setting/global.shelf117` guarda conteos por clave `materialId|unidad` (y clave de presentación de 3 partes cuando existe); `stockAliases117` es solo servidor y concilia alias. La pausa de presentaciones (#615) rechaza escrituras de presentaciones y filas de existencia con presentación; las filas legadas y ediciones legadas siguen permitidas. No hay que levantar esa pausa en esta fase.
- Cotizaciones y pedidos guardan snapshots de líneas/precios y referencias `modelId`/`variantId` (posiblemente `null`); ocultar un tamaño no debe tocar esos registros ni reescribir recetas históricas. Fotos privadas viven en KV con llave en el registro (`photoKey`) y nunca salen al público ni al prototipo.
- Sin migración nueva: los campos aditivos del contrato deben quedar tolerados por v1.17 y recuperables si un escritor legado los omite; el rollback debe seguir leyendo los datos previos y nuevos sin perder historial ni existencias.

## Tira y toques objetivo (se medirán en apply)

Las tiras se registran antes de codificar en `docs/residencia/ux/10-flujos.md` y `product/app/src/flows/registry.ts` (regla de flujo y `npx vitest run src/flows` en apply). Los conteos siguientes son objetivo de diseño; no se declaran PASS hasta el recorrido automatizado en Edge.

| Flujo | Tira (pasos) | Toques usual / largo objetivo | Reversión |
|---|---|---|---|
| F13a · Flores e insumos y ficha | Más → Flores e insumos → (filtro/buscar) → fila → ficha → Guardar → Cotizar refleja costo | 4 / 7 (con filtro, dibujo/temporada y foto) | Salir sin guardar conserva precio anterior; sin borrado directo |
| F13b · En el taller (conteo) | Más → Flores e insumos → Anotar lo que tengo → −/+/número → Guardar n cambios | 3 + ajustes / 7 (buscar, varias filas, Deshacer) | Deshacer revierte el lote guardado; rechazo conserva cantidades previas |
| F13c · Compras y modo | Más → Compras → periodo → faltante/pedido → marcar o anotar existencias → Guardar; Ajustes → modo de descuento | 2 / 6 (Fechas, desplegar pedido, recuento, cambiar modo y Deshacer) | Marca de compra y cambio de modo con Deshacer; recuento revierte por Deshacer o nuevo conteo |
| F14 · Administrar ramos | Más → Administrar ramos → tarjeta → ficha/editar → tamaño (renombrar/ocultar/poner a la venta/quitar o añadir) → receta (+ flores) → Guardar ramo → Cotizar este ramo | 3 hasta cotizar / 10 con ocultar, añadir flores y guardar; ocultar/poner a la venta 2 toques ida y vuelta | Deshacer en el aviso de ocultar/quitar; confirmar descarte; recetas y cotizaciones previas intactas |

## Revisión visual

| Revisión visual | Pregunta | Respuesta |
|---|---|---|
| Huecos: ¿Hay huecos muertos o acciones lejos de lo que mueven? | ¿Hay huecos muertos o acciones lejos de lo que mueven? | No: el buscador y el filtro quedan encima de la lista; el conteo edita en el renglón y «Guardar n cambios» queda al pie mientras haya cambios; «En el taller» y los filtros de Compras viven junto al dato; la receta, los tamaños y «+ Tamaño» viven en la ficha del ramo y el panel de flores se abre junto a la receta. Sin acciones al fondo tras un hueco. |
| Alcance: ¿Algún patrón está fuera de su alcance, y si lo está, se justificó? | ¿Algún patrón está fuera de su alcance, y si lo está, se justificó? | No se usan patrones fuera de alcance: la ventana de la casa confirma descartes; las hojas nacen de su control y devuelven foco; el panel lateral de flores es la estructura del canon P-134 (hoja/panel que entra desde la derecha en teléfono y queda junto a la receta en escritorio), justificada por la tarea de añadir varias flores sin cerrar y sin buscar de nuevo. Sin píldoras en el taller (08 v1.18). |
| Símbolo: ¿Algún símbolo significa dos cosas? | ¿Algún símbolo significa dos cosas? | No: la cubeta y su agua significan existencia frente a pedidos activos (vacía/poca/llena; oro y texto si falta), con nombre hablado que incluye cantidad y faltante; el círculo→estrella significa solo selección en listas; la casilla de compra significa solo pedido marcado; el dorado refuerza sin sustituir texto/leyenda; la forma de foto es la misma pieza compartida y no un segundo estado. |
| Familia: ¿Se siente de la misma familia que Clientes y Precios y descuentos? | ¿Se siente de la misma familia que Clientes y Precios y descuentos? | Sí: usa los tokens y roles de día/noche del kit v1.18 (papel, tinta, oro con significado, salvia, peligro), Caslon/Libre Franklin, rejilla de 4 px, radios 10/14/18/24, objetivos de 48 px, margen de 20 y las acciones/hojas de la casa; la forma de foto instantánea con cinta kraft es la pieza final P-134 compartida con Cotizar. |
| Elegido por Ignacio | HTML final v1.18 (P-134), canon vigente del 21 de diciembre de 2026 | Sin variantes nuevas; cada cambio visible conserva esta revisión y la crítica adversarial de diseño en apply. |

## Deriva y decisiones registradas

- Deriva conocida sin tocar aquí: `docs/residencia/ux/10-flujos.md` y `flows/registry.ts` aún describen P-106/P-107/P-108/P-109 con toques v1.17 y sin tiras de F13/F14; se corrigen en apply con los toques medidos.
- Sin D-NNN nueva: se aplica D-064/P-134 y el protocolo 08 v2; los campos `icon`/`color`/`family`/temporada ya existen en el diccionario y `shelf117`/`stockAliases117` ya están desplegados. No se levanta #615 ni se cambia el contrato de precios.
