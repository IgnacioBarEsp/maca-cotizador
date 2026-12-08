# Tareas: `catalog-tabs-grid` (#120)

- [x] 1. Crear el change OpenSpec `catalog-tabs-grid` (`proposal.md`, `design.md`, `tasks.md`, `readiness.json` y deltas de `product-catalog` y `product-experience`) y validarlo en modo estricto.
- [x] 2. Agregar `photoKey` opcional a `material` en `product/shared/src/domain/dictionary.ts` y `product/app/src/catalog/repository.ts`, con pruebas unitarias. Mostrar las fotos existentes en la cuadrícula y conservar su llave al editar la ficha.
- [x] 3. Implementar Catálogo B en `product/app/src/ui/CatalogScreen.tsx`: cabecera fija, botón «+» directo, pestañas accesibles «Ramos» e «Insumos», paginador horizontal con dos `FlatList` de columnas parejas, conservación de scroll, utilidades al final («Cargar desde Excel» y disponibilidad) y dos puntos al pie.
- [x] 4. Extender `product/app/src/ui/designContract.test.ts` (y actualizar `catalogImportFlow.test.ts`) para proteger el contrato visual de Catálogo B con mutaciones negativas.
- [x] 5. Ejecutar pruebas y typecheck de app (Vitest + Node + tsc), Shared y Worker.
- [x] 6. Ejecutar el recorrido corregido a 360 × 800 y 320 × 560, incluido gesto táctil horizontal, regreso de ficha, foco web, cambio de columnas y texto al 200 %. Regenerar las cinco capturas con fotos demo versionadas.
- [x] 7. Redactar `docs/residencia/evidence/E-034-catalog-tabs-grid.md` con autoauditoría del paso 5, inventario antes/después y preguntas abiertas, y agregar la entrada a `docs/residencia/evidence/README.md`.
