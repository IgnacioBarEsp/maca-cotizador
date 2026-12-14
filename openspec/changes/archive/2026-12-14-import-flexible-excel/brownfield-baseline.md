# Línea base

- `ImportScreen` recibe CSV, TSV y texto, con pegado y un flujo separado para paquetes JSON.
- `src/platform/import-files.native.ts` abre el selector del teléfono. En la pantalla se abre el selector web.
- `src/catalog/xlsx.ts` ya lee la primera hoja como texto tabulado. El lector flexible de `product/shared` prepara encabezados y filas para el importador de catálogo.
- F-11 y P-04 A fijan el selector, el plan, las filas por corregir y «Deshacer». [Flujos](../../../../docs/residencia/ux/10-flujos.md) · [Galería](../../../../docs/residencia/ux/11-galeria.md)
