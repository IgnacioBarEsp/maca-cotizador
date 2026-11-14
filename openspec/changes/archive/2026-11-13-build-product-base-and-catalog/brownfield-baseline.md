# Brownfield baseline — Base del producto y catálogo

## 1. Estado actual

- No existe código de producto. El spike del ADR-001 (`spikes/production-architecture/`) tiene el protocolo v1, el Worker con D1 y KV y el cliente Expo SDK 57, con datos ficticios y validados en el Galaxy S21 ([E-009](../../../../docs/residencia/evidence/E-009-production-architecture-spikes.md)).
- El [modelo de datos](../../../../docs/residencia/10-data-model.md) y los [criterios de aceptación](../../../../docs/residencia/11-acceptance-criteria.md) están aprobados (#32, #36, D-044). Su sección 8 lista lo que el producto cambia del spike.
- La deuda debt-822796e64295 pide revisar la auditoría de dependencias de Expo antes de instalar las de producto.

## 2. Superficie tocada

- Nuevo: `product/shared`, `product/server` y `product/app`, cada uno con su lockfile y versiones exactas.
- Nuevo: `.github/workflows/product.yml`.
- Nuevo: `docs/residencia/evidence/E-012-product-base-and-catalog.md`.
- Actualizados: sección 8 del modelo de datos (medición de CPU), backlog, historia, índices y guías.
- El change en `openspec/changes/build-product-base-and-catalog/` y dos specs nuevas al archivar.
- Externo: #40 a #43 en el Project.

## 3. Comportamiento objetivo

- La app abre en web y en Android con el catálogo funcionando, cifrado y sincronizado con el Worker.
- El Worker rechaza cualquier registro que rompa el diccionario.
- Los criterios CA-CAT-01 a CA-CAT-07 tienen pruebas que corren en el CI de cada PR.

## 4. Fuera de alcance

- Cotizador, clientes, pedidos, pagos, nota y recordatorios.
- Despliegue, cuentas de MACA y datos reales.
- Cambios al ADR-001, a las reglas de D-035 o al alcance.
