# Línea base de Inicio de Cotizar sin barra de marca

El corte parte de `3a30373` (`origin/main`), DoR 13/13 en `#171`, tras la elección del 2 de diciembre de 2026 sobre la variante A sin barra de marca.

- `product/app/src/shell/Root.tsx`: monta `BrandBar` como prop `header` en `HomeScreen`, `OrdersScreen` y `CatalogScreen` para abrir «Tu cuenta y este teléfono» y mostrar el estado de guardado (`saveStatus`).
- `product/app/src/ui/HomeScreen.tsx`: muestra `<Eyebrow>Nueva cotización</Eyebrow>`, tarjetas blancas con sombra e ilustraciones programáticas/cajas vacías para las tres modalidades, secciones separadas `Por responder` / `Vencidas` / `Borradores` y botón «Tus cotizaciones».
- `product/app/src/ui/AjustesScreen.tsx`: ya lista «Tu cuenta y este teléfono» con `status.label`, pero solo muestra aviso superior si `api.failed.length + api.conflicts.length > 0` (no ante `needs_password`, `revoked` o `update_required`).
- Las pruebas del corte pasan 477 Vitest + 9 Node en App y 107 en Shared. [Evidencia E-032](../../../../docs/residencia/evidence/E-032-quote-entry-without-brand-banner.md).
