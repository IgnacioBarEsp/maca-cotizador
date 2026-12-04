# Línea base de Proteger carga desde Excel

El corte parte de `3a30373` (`origin/main`), DoR 13/13 en `#179`, tras la aprobación de «Corrige el archivo en Excel» por Ignacio el 3 de diciembre de 2026.

- `product/app/src/ui/ImportScreen.tsx`: `text`, `fileName` y `fileError` se guardan por separado; si falla un archivo de reemplazo por tamaño o lectura, el texto y nombre previos permanecen activos y permiten abrir la revisión y cargar la lista anterior; una lista legible con 0 filas válidas muestra «Revisar el plan» genérico con «Continuar a la carga» desactivado.
- `product/app/src/platform/import-files.native.ts` y `product/shared/src/domain/catalog-import.ts`: selector nativo y analizador vigentes sin cambios.
- Las pruebas del corte pasan 477 Vitest + 9 Node en App y 107 en Shared. [Evidencia E-029](../../../../docs/residencia/evidence/E-029-protect-excel-import-source.md).
