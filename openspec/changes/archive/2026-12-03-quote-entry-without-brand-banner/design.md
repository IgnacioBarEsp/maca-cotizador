## Context

`Root.tsx` montaba `BrandBar` sobre `HomeScreen`, `OrdersScreen` y `CatalogScreen`, ocupando ~136 px verticales en cada pestaña principal aunque `Ajustes → Tu cuenta y este teléfono` ya expone la cuenta y el estado de guardado (`saveStatus`). Además, `HomeScreen.tsx` todavía mostraba tarjetas blancas con ilustraciones de caja y un botón «Tus cotizaciones». El 2 de diciembre Ignacio eligió la variante **A sin barra de marca** (`#171`).

## Goals / Non-Goals

- **Goals:**
  - Retirar `BrandBar` de `Cotizar`, `Pedidos` y `Catálogo` conservando el acceso a Cuenta, los avisos de cambios pendientes/conflictos y las alertas de sesión (`needs_password`, `revoked`, `update_required`) en `AjustesScreen.tsx`.
  - Rediseñar `HomeScreen.tsx` según Inicio A: título `¿Qué vamos a cotizar hoy?`, las 3 modalidades con fotos demo (`64 × 64 px` disponible, `48 × 48 px` en «Muy pronto» no interactiva), sección «Pendientes» con conteo total y hasta 3 filas resumidas, y «Ver todas» (`accessibilityLabel="Ver todas las cotizaciones"`) abriendo el historial completo.
  - Soportar habilitación independiente de `Por presupuesto` (`#48`) y `Ramo especial` (`#49`) mediante prop opcional `availableWays`, verificando en pruebas las 4 combinaciones a `360×800` y `320×560`.
- **Non-Goals:**
  - Implementar los flujos de `#48` o `#49`, modificar `DeviceScreen` / `#174`, o cambiar los filtros de `QuoteHistoryScreen` (`#167`).

## Decisions

1. **Retiro limpio de `BrandBar` en pestañas principales sin perder visibilidad de sesión:** `Root.tsx` deja de renderizar `BrandBar` sobre las tres pestañas principales (preservando el logotipo en la pantalla de bienvenida/desbloqueo). `AjustesScreen.tsx` conserva «Tu cuenta y este teléfono» con `status.label` y muestra un `<Notice>` superior también cuando `status.needsAction` es verdadero sin avisos en fila (`needs_password`, `revoked`, `update_required`), conservando `<BowRule />` como único acento dorado.
2. **Fotos locales de demostración y tamaños por disponibilidad:** se incorporan `demo-rosas-rojas.webp`, `demo-tulipanes.webp` y `demo-silvestres.webp` en `product/app/assets/demo/` (activos ficticios generados por IA). `HomeScreen` define un arreglo de modalidades con `availableWays?: Partial<Record<'presupuesto' | 'especial', () => void>>`: cuando la modalidad tiene manejador (como `Desde un ramo`), se renderiza con `<Tap wide>` (`minHeight: 72`), foto `64 × 64`, título `22/28`, subtítulo/chevrón y `accessibilityLabel` iniciando por el nombre de la modalidad; cuando dice «Muy pronto», usa contenedor no interactivo (`minHeight: 48`), foto `48 × 48` y título `18/24`.
3. **Pendientes resumidos y acceso «Ver todas»:** las cotizaciones `enviada` (por responder), vencidas y `borrador` se ordenan por urgencia y fecha descendente en una única sección `Pendientes` con conteo real total y hasta 3 filas de resumen (`<= 3` datos visibles por fila). Debajo, «Ver todas» (`>= 48 px`, `accessibilityLabel="Ver todas las cotizaciones"`) abre `QuoteHistoryScreen` desde «Todas».

## Risks / Trade-offs

- **Pérdida de atajo superior si hay alerta de cuenta:** mitigado destacando `status.needsAction` con `<Notice>` al abrir `Ajustes` y en la fila «Tu cuenta y este teléfono».
- **Promoción simultánea de las 3 modalidades en 360×800:** `Screen` ya envuelve en `<ScrollView>`, y se verifican las 4 combinaciones en Edge sin recorte ni desborde horizontal.
- **Retroceso:** local en UI (`HomeScreen.tsx`, `Root.tsx`, `OrdersScreen.tsx`, `CatalogScreen.tsx`, `AjustesScreen.tsx`) sin cambios en datos compartidos ni Worker.
