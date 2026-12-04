## 1. Línea base

- [x] 1.1 Registrar la línea base de `RamoScreen`, App y Shared en E-026 y validar el change con OpenSpec estricto.

## 2. Implementación

- [x] 2.1 Rehacer `RamoScreen.tsx` bajo la alternativa A aprobada: nombre subrayado con lápiz y precio en tinta a la derecha, foto, receta en el lugar (3 filas y «Ver N más», búsqueda en el lugar sin resultados subrayados, unidades en `PaperRow plain`, stepper de la casa), filas de tamaños con multiplicador subrayado editable y precio calculado con `modelCost`, y «Otras opciones» en el lugar; retirar `InsumoPicker`, `Chips`, `Eyebrow` y `PriceBox`.

## 3. Evidencia y revisión

- [x] 3.1 Actualizar `RamoScreen.test.ts` (avisos de foto rechazada + paridad al centavo y tamaños) y `designContract.test.ts` (controles negativos contra `Chips`, `Eyebrow` y `InsumoPicker`), verificar App, Shared, `typecheck`, `export:web:local` y Edge 360 × 800 / 320 × 560.
- [x] 3.2 Ejecutar prueba en frío y primer vistazo con Gemma 4, revisión adversarial independiente (código y diseño), completar E-026 y preparar el cierre SDD.
