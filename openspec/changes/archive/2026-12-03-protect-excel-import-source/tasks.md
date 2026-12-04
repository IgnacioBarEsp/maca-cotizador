## 1. Línea base y contrato

- [x] 1.1 Documentar la línea base de `#179` (`3a30373`), los casos de cancelación, reemplazo inválido/ilegible, lectura tardía y 0 filas válidas, y validar `openspec` estricto.

## 2. Implementación

- [x] 2.1 Unificar la fuente vigente en `product/app/src/ui/ImportScreen.tsx` (`SheetSource`, `reading`, `fileRequest`, `sourceVersion`) para conservar fuente previa al cancelar, invalidar de inmediato en reemplazo y descartar lecturas tardías.
- [x] 2.2 Implementar la vista aprobada «Corrige el archivo en Excel» para listas con 0 filas válidas (archivo y `Lista pegada`), conservando listas mixtas y paquete JSON completo dentro de `designContract.test.ts`.

## 3. Evidencia, revisión y cierre

- [x] 3.1 Ampliar `catalogImportFlow.test.ts` y crear recorrido reproducible en Edge (`test-excel-import-recovery.mjs` a `360×800` y `320×560`).
- [x] 3.2 Ejecutar Gemma 4 (`--orden` y descarga inmediata), revisión adversarial de Codex CLI en ambas mitades, corregir hallazgos, redactar `E-029`, completar cierre SDD y hacer commit.
