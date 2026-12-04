## 1. Línea base y contrato

- [x] 1.1 Documentar la línea base de `#171` (`3a30373`), registrar la variante A sin barra de marca del 2 de diciembre y validar `openspec` estricto.

## 2. Implementación

- [x] 2.1 Incorporar fotos demo en `product/app/assets/demo/` y retirar `BrandBar` de `Root.tsx`, `OrdersScreen.tsx` y `CatalogScreen.tsx`, reforzando los avisos de estado en `AjustesScreen.tsx`.
- [x] 2.2 Rediseñar `HomeScreen.tsx` conforme a Inicio A (`Desde un ramo`, `Por presupuesto`, `Ramo especial` en `64 px` / `48 px` según disponibilidad, «Pendientes» con conteo y «Ver todas» con etiqueta explícita de cotizaciones).

## 3. Evidencia, revisión y cierre

- [x] 3.1 Actualizar contratos (`settingsRoutes.test.ts`, `designContract.test.ts`, `test-settings-routes.mjs`), añadir `HomeScreen.test.ts` y crear recorrido Edge (`test-quote-entry.mjs` a `360×800` y `320×560` incluyendo las 4 combinaciones).
- [x] 3.2 Ejecutar Gemma 4 con `--orden` y descargar el modelo, documentar las revisiones de código y diseño, resolver la integración con #167 y verificar el retorno a la base en un índice aislado. Resultados en `E-032`.
