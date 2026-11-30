# Línea base: «Más» pasa a «Ajustes» (`reorganize-app-settings`)

## 1. Estado actual (main `be5cb31`, tras #123)

- **Barra.** `product/app/src/shell/Root.tsx` define `Tab = 'cotizar' | 'pedidos' | 'catalogo' | 'mas'` con 4 pestañas. La navegación es estado plano, sin router: cada pestaña conserva su vista interna.
  - `moreOpen` abre «Este teléfono y tu cuenta» desde la barra de marca.
  - Un aviso de pedido lleva a `pedidos`.
  - La etiqueta de regreso de una cotización abierta desde «Más» es `'Más'`.
- **«Más».** `product/app/src/ui/MoreScreen.tsx` muestra el título «Más» y 4 entradas genéricas (`ListItem`):
  - «Mis precios» abre `SettingsScreen`;
  - «Clientes» abre `ClientsScreen`;
  - «Cargar mi lista de Excel» abre `ImportScreen`;
  - «Este teléfono y tu cuenta» abre `DeviceScreen`, que guarda adentro la «Ayuda técnica».
- **«Mis precios».** `SettingsScreen.tsx` mezcla dos cosas:
  - los precios: hasta 10 `Factor`, con nombre libre, «tu costo ×» y cuál es el principal;
  - las reglas de la cotización: «Días de vigencia» y «Anticipo para reservar (%)».
- **Clientes.** `ClientsScreen.tsx` tiene lista, ficha, edición y alta. Su lista regresa con `BackBar label="Más"`.
- **Catálogo.** `CatalogScreen.tsx` tiene las pestañas Ramos y Flores e insumos y un `Fab` para agregar. No tiene menú «⋯» y no ofrece cargar el Excel.
- **Movimiento y vibración.**
  - `kit.tsx` expone `useReducedMotion()`, que solo lee la preferencia del teléfono (`AccessibilityInfo`).
  - `platform/haptics*.ts` vibra sin ninguna preferencia propia de la app.
- **Avisos de pedidos.** `order/notifications.ts` ya tiene estados `off`, `ready` y `denied`, pero no hay un lugar en Ajustes para apagarlos.
- **Textos con los nombres viejos:**
  - `deviceNotices.ts` (`setting: 'Mis precios'`);
  - `QuoteFlow.tsx`, el aviso «precios anteriores de «Mis precios»»;
  - `useSession.ts` y `kit.tsx`, la referencia a «Este teléfono y tu cuenta»;
  - las `BackBar` de `SettingsScreen`, `ImportScreen`, `DeviceScreen` y `ClientsScreen`.
- **Reglas visuales.**
  - `designContract.test.ts` vigila la receta, el precio final y la cuadrícula.
  - `theme.ts` aún define `type.label` y `type.eyebrow` en MAYÚSCULAS espaciadas y colores `rgba`. Su limpieza en toda la app va en #127.
- **Specs.**
  - `product-experience`: «Quoting first» fija `Cotizar, Pedidos, Catálogo and Más`; «Accessible and calm interaction» abre «Este teléfono y tu cuenta».
  - `product-maintenance`: «Avisos de mantenimiento» nombra «Mis precios».

## 2. Superficie tocada

- **App (`product/app/src`):**
  - `shell/Root.tsx`: 5 pestañas, la ruta de la barra de marca a «Tu cuenta y este teléfono» y las etiquetas de regreso;
  - `ui/MoreScreen.tsx`, que se reemplaza por la portada de Ajustes;
  - `ui/SettingsScreen.tsx` (título «Precios y descuentos», sin vigencia ni anticipo) y una pantalla nueva «Reglas de tus cotizaciones»;
  - `ui/ClientsScreen.tsx`, como raíz de pestaña;
  - `ui/CatalogScreen.tsx` (menú «⋯» con «Cargar desde Excel») y `ui/ImportScreen.tsx` (asistente de 3 pasos con listón);
  - `ui/DeviceScreen.tsx` («Tu cuenta y este teléfono») y una pantalla «Ayuda»;
  - una pantalla nueva «Preferencias» y un módulo `platform/preferences*.ts`;
  - `ui/kit.tsx` y `platform/haptics*.ts`, que pasan a obedecer las preferencias;
  - `ui/art.tsx`, con los íconos de Clientes y Ajustes;
  - `deviceNotices.ts`, `QuoteFlow.tsx` y `useSession.ts`, por los nombres nuevos;
  - las pruebas: `designContract.test.ts`, `vocabulary.test.ts` y pruebas nuevas de preferencias y de la portada.
- **Documentación:**
  - `docs/residencia/ux/07-contrato-visual.md`: las reglas anti-slop y el orden de la app;
  - la evidencia E-019;
  - el plan de backlog, si cambia una fecha.
- **Sin cambios:** `product/shared`, `product/server`, D1, la sincronización y el modelo de datos.

## 3. Pruebas actuales

Antes de tocar código se registran las cifras de `npm test` de `product/app` y de `product/shared` en la rama, como base de E-019.
