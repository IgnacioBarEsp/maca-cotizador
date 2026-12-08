# Tareas: `large-text-one-line` (#190)

- [x] 1. Crear el change OpenSpec `large-text-one-line` (propuesta, TLDR, línea base, diseño, tareas, readiness y delta de `product-experience`) y validarlo en modo estricto.
- [x] 2. Agregar `product/app/src/ui/textScale.ts` con `useTextScale`, `cappedSize`, `LARGE_TEXT` y `ONE_LINE_MAX_SCALE`; usarlo en Catálogo en lugar de su sonda propia y en `OrderWizard` para la constante.
- [x] 3. Limitar a 1.2× las etiquetas de `BottomNav` en `kit.tsx`, en Android y en la web.
- [x] 4. Apilar los modos de Cotizar en `HomeScreen.tsx` con `fontScale ≥ 1.5`, con la foto y el chevron arriba y el título a todo el ancho, y pasar sus textos a `rem` en la web.
- [x] 5. Apilar el total de `QuoteShareScreen.tsx` con `fontScale ≥ 1.5`, limitar el precio a 1.2× y pasar «Total», la vigencia y el precio tachado a `rem` en la web.
- [x] 6. Limitar a 1.5× el título «Catálogo» en `CatalogScreen.tsx`.
- [x] 7. Extender `designContract.test.ts` con la regla de #190 y sus mutaciones negativas, y `HomeScreen.test.ts` con el apilado. Ejecutar Vitest con `--pool=threads` y `tsc`.
- [x] 8. Agregar `scripts/large-text.mjs` y el texto al 200 % en 320 × 560 y 360 × 800 a los recorridos de Cotizar, la vista previa y Catálogo. Pasar a compuerta el WARN de Catálogo y guardar las capturas en `E-035/`.
- [x] 9. Correr la prueba en frío y el primer vistazo sobre las capturas a 360 × 800.
- [x] 10. Revisión adversarial de las dos mitades, código y diseño, y corrección de los Blockers y Majors.
- [ ] 11. Redactar E-035 con la autoauditoría del paso 5, capturar la deuda que quede y pasar `debt:check`, `sdd:ready:archive --run-local` y los checks del constructor.
