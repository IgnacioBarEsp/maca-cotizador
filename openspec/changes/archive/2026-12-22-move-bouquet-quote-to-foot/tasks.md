## 1. Gate y propuesta

- [x] 1.1 `npm run sdd:ready:propose -- --issue 351`: PASS 13 · FAIL 0 (14 dic), tras enriquecer #351 y sumarlo al Project.
- [x] 1.2 Ronda 1 con tres variantes a 360 × 800, cuatro preguntas y elección por delegación: P-33 en `docs/residencia/ux/11-galeria.md`.

## 2. App

- [x] 2.1 `RamoScreen.tsx`: contorno al pie, ⋮ con la ventana de la casa, descripción a la vista, «Agregar otro tamaño» con nombres, «Agregar flor o insumo» aparte.
- [x] 2.2 `art.tsx`: ícono `menu` (⋮).
- [x] 2.3 `flows/registry.ts` y `10-flujos.md`: F-01, F-11 y F-11b; los toques no cambian.

## 3. Evidencia

- [x] 3.1 Vitest app `--pool=threads`: 1248/1248; `npx vitest run src/flows` verde; `tsc --noEmit` app sin errores.
- [x] 3.2 Edge: `test-bouquet-sheet.mjs` PASS, `test-catalog-flow.mjs` 9/9, `test-lock-sheets.mjs` 3/3, `test-quote-editor.mjs` 12/12. Capturas `docs/residencia/ux/propuestas/ficha-ramo/ficha-ramo-real-*.png` al 100 y 200 %.
- **Sin hacer, cancelada al cerrar (21 dic).** 3.3 Revisión adversarial de otro asiento, con sus dos mitades (código y diseño). **Motivo:** No quedó registro de esa revisión. #416 rehízo la pantalla.
- **Sin hacer, cancelada al cerrar (21 dic).** 3.4 Crítica externa de diseño sobre las capturas de ronda 1. **Motivo:** No quedó registro de esa crítica. #416 rehízo la pantalla.

## Cierre administrativo (21 de diciembre de 2026)

Ningún requisito se sincronizó: la ficha del ramo tiene otro pie y otras confirmaciones desde #416 (`product/app/src/ui/RamoScreen.tsx`).

La puerta de archivo no pasa y no se cambió ningún `pending` de `readiness.json`: falta evidencia que nunca se tomó.
Se cierra por D-067, con las tareas sin hacer escritas como tales.
