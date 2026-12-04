## Why

El 2 de diciembre de 2026 Ignacio aprobó la variante **A** de «Inicio de Cotizar» y pidió: (1) retirar la barra de marca (`BrandBar`) de las pestañas principales para que el trabajo abra directamente en su contenido, (2) mostrar «Por presupuesto» y «Ramo especial» con fotos en miniatura de `48 × 48 px` mientras dicen «Muy pronto» y que adopten el tamaño completo de «Desde un ramo» (`64 × 64 px`) de forma independiente al habilitarse, y (3) renombrar el acceso al historial de «Tus cotizaciones» a «Ver todas» debajo de «Pendientes».

Issue de origen [#171](https://github.com/IgnacioBarEsp/maca-cotizador/issues/171).

## What Changes

- Retirar `BrandBar` de `Cotizar` (`HomeScreen.tsx`), `Pedidos` (`OrdersScreen.tsx`) y `Catálogo` (`CatalogScreen.tsx`) desde `Root.tsx`, conservando «Tu cuenta y este teléfono», el estado de guardado (`saveStatus`) y los avisos accionables (`needs_password`, `revoked`, `update_required`, pendientes/conflictos) en `AjustesScreen.tsx`.
- Rediseñar `HomeScreen.tsx` conforme a la variante **A** aprobada:
  - Título directo `¿Qué vamos a cotizar hoy?` sin `Eyebrow`, tarjetas blancas ni texto instructivo.
  - Filas planas separadas por líneas delgadas con las fotos demo locales (`product/app/assets/demo/demo-rosas-rojas.webp`, `demo-tulipanes.webp`, `demo-silvestres.webp`): las modalidades habilitadas (`Desde un ramo` y opcionalmente `Por presupuesto` / `Ramo especial` cuando exista manejador) usan foto `64 × 64 px`, altura `>= 72 px`, tipografía `22/28` y chevrón; las futuras («Muy pronto») son filas estáticas de foto `48 × 48 px`, título `18/24` y texto «Muy pronto» sin abrir flujo ni aviso.
  - Bloque «Pendientes» con encabezado, conteo real total y hasta 3 filas resumidas (con estado, cliente, fecha abreviada e importe) abriendo la cotización correspondiente.
  - Acceso «Ver todas» (`accessibilityLabel="Ver todas las cotizaciones"`) abriendo `QuoteHistoryScreen` sin filtro previo y fila «Agregar mis ramos» cuando el catálogo está vacío.
- Actualizar contratos de rutas/diseño (`settingsRoutes.test.ts`, `designContract.test.ts`, `test-settings-routes.mjs`), agregar pruebas unitarias (`HomeScreen.test.ts`) y crear recorrido reproducible en Edge (`product/app/scripts/test-quote-entry.mjs`).

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-experience`: retira la barra de marca de las pestañas principales manteniendo Cuenta y los avisos accionables en Ajustes; actualiza «Cotizar» con fotos en las modalidades («Muy pronto» en `48 px` y disponibles en `64 px`), sección «Pendientes» y acceso «Ver todas».
- `product-quoting`: actualiza la apertura del historial desde «Cotizar → Ver todas» y la presentación de cotizaciones pendientes en «Pendientes».

## Impact

Superficies declaradas de documentación e interfaz (`product/app/assets/demo/*`, `product/app/src/shell/Root.tsx`, `product/app/src/ui/{HomeScreen,OrdersScreen,CatalogScreen,AjustesScreen}.tsx`, pruebas y `test-quote-entry.mjs`). Sin cambios en `product/shared`, esquema de almacenamiento ni Worker.

La evidencia se registrará en [E-032](../../../../docs/residencia/evidence/E-032-quote-entry-without-brand-banner.md). El retroceso consiste en revertir `HomeScreen.tsx` y la prop `header` de `Root.tsx`, `OrdersScreen.tsx` y `CatalogScreen.tsx`.
