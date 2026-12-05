# Línea base de la ficha del ramo

El corte parte de `origin/main` (`3a30373`), con 107 pruebas en Shared y 477 Vitest + 9 Node en App.

- `RamoScreen.tsx` abre `InsumoPicker` en otra pantalla para agregar, reemplazar o elegir alternativas de una línea, usa `Chips` para «Se cuenta en» y selector de tamaño, muestra `Eyebrow` («Receta» y «Tamaños») y `PriceBox` (`color.softGold`), y envuelve receta y tamaños en tarjetas `Card`.
- `designContract.test.ts` espera `kit.recipeCard` en `RamoScreen.tsx`.
- [Evidencia E-026](../../../../docs/residencia/evidence/E-026-bouquet-sheet-in-place.md).
