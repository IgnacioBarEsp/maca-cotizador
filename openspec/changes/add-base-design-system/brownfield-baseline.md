# Brownfield baseline

- `product/app/src/ui/theme.ts` en `main` (aacec1ad): un solo tema claro, botón de 56, radios 6/12/14/18, `fieldLine` y movimiento de prensa de 120 ms.
- `product/app/src/ui/kit.tsx`: `Button`, `Field`, `SearchBox`, `ConfirmWindow`, `Empty` y `Notice`; `useReducedMotion` une la preferencia del sistema y la de MACA.
- `product/app/src/ui/sheet.tsx`: el único `Modal`; `sheet.test.ts` falla si otro archivo abre una ventana sin él.
- Íconos propios en `art.tsx`; sin Lucide. Sin modo Noche.
- Lote 1 abierto en otra sesión (`OrderDetail`, `saveStatus`, formato de importes, acceso y precios): este change no toca esos archivos.
