# Tareas

## 1. Gate, diseño y documentación

- [x] 1.0 `npm run sdd:ready:propose -- --issue 649` PASS 13/13 (21 dic 2026); artefactos SDD created sin tocar producto.
- [x] 1.1 Revisar el contrato único `sizes118` (base `id:null` + variantes), la proyección `fromModel117` y la recuperación de escritor v1.17 antes de codificar; hallazgos en `design.md` y `product/shared/src/domain/sizes118.ts` (pruebas de app y Workerd en `sizes118.test.ts`).
- [x] 1.2 Actualizar `docs/residencia/ux/10-flujos.md` y `product/app/src/flows/registry.ts` con la tira, toques, acciones con Deshacer y reversión de F13/F14; `npx vitest run src/flows` en verde (11/11).
- [x] 1.3 Confirmar P-134 y la revisión visual de `brownfield-baseline.md` (cuatro preguntas literales) con antes/después ficticios a 360×800, 390 y 1280, día y noche y 200 %: QA independiente #649 PASS con captura local `TEMP/maca-v118-audit-01a29aa9/catalogo-independiente-capturas` (6 vistas / 24 pantallas, día/noche reales 360/390/1280, 0 cortes/desborde/JS; CSS/portal revalidado en 360/390 al 100 % y 200 %).
- [x] 1.4 NO tocar producto, Cotizar, Apartar ni otros worktrees antes de la revisión de esta propuesta: solo se editaron superficies de catálogo/insumos/compras/ramos y el contrato compartido; no se editaron archivos de Cotizar/Apartar/Agenda/Pedidos.

## 2. Contrato único y datos/Worker

- [x] 2.1 Crear el contrato compartido `sizes118` (lectura tolerante, proyección sobre `fromModel117`, selección visible, ocultar/desocultar, normalización y recuperación) con referencias tipadas base/variante y clave canónica sin colisión de alias: `product/shared/src/domain/sizes118.ts` y 8 pruebas en `product/app/src/catalog/sizes118.test.ts`.
- [x] 2.2 Integrar `sizes118` en la proyección de Cotizar (`bouquet-size117.ts`) sin quitar tallas de la lectura histórica; el tamaño base `id:null` se puede ocultar y resolver en cotizaciones/pedidos previos (`fromModel117`, `visibleSizes118`, pruebas de `forSize117`/`pricedSize117`).
- [x] 2.3 Actualizar los escritores v1.17 (`modelFields`, `modelInputOf`, `bouquetForm117`/guardado de ramo) para preservar `sizes118` al reconstruir `variants` y emitir desocultar explícito; conservar `recipe`, `sizeName`, `multiplier` y `recipe117` (pruebas de formulario/escritor y `modelFields`).
- [x] 2.4 Añadir guarda de compatibilidad en `product/server/src/sync.ts` que recupera ocultos si un escritor legado omite `sizes118`, poda refs inexistentes, evita alias duplicados y garantiza al menos un tamaño visible sin inventar receta; sin campo raíz nuevo ni migración (validación `WHOLE.model` rechaza todo oculto).
- [x] 2.5 Cubrir Workerd/D1: crear/editar desde v1.18, guardado legado con base y variante ocultos, recuperación, desocultar explícito, rechazo de contrato todo oculto/malformado, reintento idempotente y duplicado en `product/server/test/sizes118.test.ts`; la suite Workerd completa (`58` archivos, `793` pruebas) conserva permiso, revisión, desconexión, alias, `shelf117` y la pausa #615 (`presentation-hold621` en verde).

## 3. F13 · Flores e insumos, conteo y Compras (Web v1.18)

- [x] 3.1 Portar lista de Flores/Follaje/Insumos con filtro por tipo, buscador fijo, agrupación, «Costo por revisar» derivado, cubetas de existencias (vacía/poca/llena/oro si falta) con nombre hablado y ficha con dibujo/temporada/foto reutilizando `saveMaterial117`/`materialForm117` (prueba montada de lista, filtro, cubeta y ficha; ficha con icono/color/temporada/sinónimos/nota/foto privada).
- [x] 3.2 Portar «En el taller» con −/+/número, agrupación para pedidos/lo demás, un solo «Guardar n cambios», Deshacer, rechazo/espacio/desconexión que conserva lo previo y bloqueo #615 de presentaciones, reutilizando `CountShelf117`/`savePurchases117`/`changeStock541` (pruebas montadas de agrupación, envío único, validación con foco y pausa de presentaciones).
- [x] 3.3 Portar Compras en una columna a <=850 px con filtros Hoy/Mañana/7 días/Todos/Fechas, enlace «En el taller», faltantes por pedido desplegables, marca de compra reversible y modo de descuento reversible con Deshacer, reutilizando `Purchases117`/`purchases117`/`shelfStore117` (prueba montada de marca/deshacer/modo/deshacer y CSS de una columna).
- [x] 3.4 Cubrir estados de carga, vacío dibujado, sin resultados, error, permiso, stale y 200 %/foco; sin datos ni fotos reales: cubiertos vacío/sin resultados/error/foco en pruebas montadas, stale/permiso/desconexión en Workerd y recorrido independiente #649 en 6 vistas / 24 pantallas (360/390/1280, día/noche, 200 %, 0 cortes/desborde/JS; fixture 390 noche guarda tamaño oculto y recarga IndexedDB real).

## 4. F14 · Administrar ramos y foto compartida (Web v1.18)

- [x] 4.1 Portar Administrar ramos con tarjetas, buscador + «Por flor», segmento Todos/Favoritos/Por revisar, conteo de tamaños por tarjeta, receta de libreta con dibujo y sin fila «Mi página» arriba (prueba montada de tarjetas, foto compartida, conteo de ocultos y filtros).
- [x] 4.2 Portar tamaños dibujados con precio/estado, renombrar/«+ Tamaño» en su lugar, ocultar/poner a la venta reversible con Deshacer, quitar con guardas y al menos un tamaño visible; base `id:null` incluido mediante `sizes118` (pruebas montadas de renombrar, añadir, ocultar/deshacer, rechazo de cero visibles y guardado con base oculta).
- [x] 4.3 Portar panel «Añadir flores e insumos» lateral/derecho agrupado por tipo, suma por toque, −/+ y resaltado al cerrar; conservar recetas, referencias, duplicados y guardas de `saveBouquet117`/`saveModel` (pruebas montadas de panel abierto al sumar, foco de retorno y guardado; lógica de presentaciones conservada).
- [x] 4.4 Compartir la forma final de foto P-134 mediante pieza visual común `BouquetPhotoV118` (sin duplicarla ni editar Cotizar), reutilizando `photoKey`, KV privado, compresión <=400 KB y manejo de URL/carga con error que conserva borrador (foto privada conectada en `MaterialForm117` y `BouquetEdit117`; pruebas existentes de fotos privadas en verde).
- [x] 4.5 Verificar salida con confirmación de descarte, foco de retorno, 48 px, 20 px, 200 %, día/noche, movimiento reducido y teclado: confirmación de descarte, foco de retorno y ARIA cubiertos en pruebas montadas; QA independiente #649 PASS en 360/390/1280 día/noche y 200 %, panel «Añadir flores e insumos» con «Listo» clicable y foco de retorno (portal móvil, 100dvh, pie/safe-area); teclado Enter/Escape y clic 360/390 100/200 PASS.

## 5. Evidencia y cierre

- [x] 5.1 Ejecutar `npm --prefix product/app run typecheck`, Vitest dirigido y `npm --prefix product/server test`/Workerd; registrar solo resultados reales: typecheck app/server PASS; app Vitest `255` archivos / `3388` pruebas PASS; Workerd `58` archivos / `793` pruebas PASS; revalidado tras CSS/portal: typecheck app PASS y `catalogoV118.mounted.test.ts` 10/10 PASS.
- [x] 5.2 Ejecutar recorridos Edge ficticios a 360×800, 390×844 y 1280×850 en día y noche, 200 %, foco, rechazo, desconexión, duplicado y reversa; capturas ficticias sin datos reales: QA independiente #649 PASS 6 vistas / 24 pantallas (día/noche reales, 360/390/1280, 200 %, 0 cortes/desborde/JS), fixture 390 noche con tamaño oculto persistente tras recarga IndexedDB real, panel «Listo» clic y retorno de foco; rollback Worker D1 PASS; capturas locales en `TEMP/maca-v118-audit-01a29aa9/catalogo-independiente-capturas` sin versionar.
- [x] 5.3 Ejecutar `npm run openspec:validate` (pin local) y `npm run residency:state:check -- --change portar-catalogo-insumos-taller-v118`; actualizar `readiness.json` con evidencia real de cada superficie (pendientes manuales declarados como pending).
- [x] 5.4 Revisión independiente de código y diseño, sin bloqueantes ni mayores. **Evidencia:** https://github.com/IgnacioBarEsp/maca-cotizador/issues/649#issuecomment-7933664112

Al verificar las tareas, ejecutar el gate con --run-local y archivar con OpenSpec local.
