Originating issue: [#40](https://github.com/IgnacioBarEsp/maca-cotizador/issues/40), que también resuelve [#41](https://github.com/IgnacioBarEsp/maca-cotizador/issues/41), [#42](https://github.com/IgnacioBarEsp/maca-cotizador/issues/42) y la herramienta de importación de [#43](https://github.com/IgnacioBarEsp/maca-cotizador/issues/43).

Dependencias: [#32](https://github.com/IgnacioBarEsp/maca-cotizador/issues/32), cerrada por el PR #106.

Plan maestro afectado: Residencia MACA 2026 ([plan de cierre](../../../../docs/residencia/05-backlog-and-hours.md#plan-de-cierre-d-043)).

## Why

No existe código de producto. El catálogo es la base del cotizador, y el plan de cierre (D-043) lo pone primero. El spike del ADR-001 ya probó el protocolo, el servidor y el cliente; el producto los toma como punto de partida en lugar de reescribirlos.

## What Changes

- **`product/shared`:** el protocolo v1 portado del spike y el dominio del producto: aritmética racional exacta, costo y precios de referencia, y la validación del diccionario de `setting`, `material` y `model` (D-044).
- **`product/server`:** el Worker portado del spike, con la validación del diccionario, las deltas de la sección 8 del modelo que usan esas entidades (entidades nuevas, límites de tamaño, página de pull, `uid` en el vínculo y siembra de `setting`) y su suite en `workerd`.
- **`product/app`:** la app Expo SDK 57 con el almacén cifrado, el vínculo, el bloqueo y la sincronización del spike, y las pantallas del catálogo: materiales, modelos con receta, variantes y alternativas, factores e importación.
- **Importación:** la lectura del listado de insumos vive en `product/shared` y la usa una pantalla de la app, probada con un archivo ficticio (diseño, decisión 5).
- **CI:** un workflow que corre las pruebas de `product/` en cada PR que lo toque.
- **Documentación:** el diccionario, si el código necesita precisarlo; evidencia E-012; backlog, historia y guías. El diseño registra lo que cambió al implementar: navegación propia en lugar de Expo Router, la importación en la app y la prueba en el S21, que pasa al bloque del cotizador.

## Capabilities

### New Capabilities

- `product-foundation`: base de la app y del servidor: almacén cifrado, vínculo con lista permitida, bloqueo, sincronización con validación del diccionario y CI de producto.
- `product-catalog`: catálogo de materiales, adicionales y modelos con recetas, y su importación.

### Modified Capabilities

- Ninguna.

## Impact

- **Código:** carpeta nueva `product/`, con dependencias fijadas exactamente y lockfiles.
- **CI:** workflow nuevo `product.yml`.
- **Superficies (D-042):** `ui`, `auth-security`, `backend-api` y `data-migration-sync`, además de las de siempre.
- **Rollback:** revertir el PR; no hay despliegue ni datos reales.
- **No objetivos:** cotizador, pedidos y nota; despliegue y cuentas de MACA; carga del catálogo real; cambiar el ADR-001 o las reglas de D-035.
