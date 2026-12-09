# Tareas: `app-soul-foundations` (#208)

- [x] 1. Crear el change OpenSpec `app-soul-foundations`: propuesta, TLDR, línea base, diseño, tareas y deltas de `product-experience` y `product-orders`. Validarlo en modo estricto.
- [x] 2. Esperar la fusión de #204 e integrar `main` en la rama. Se integró con el merge `6ef9d6d`, no con rebase, porque la rama ya estaba publicada.
- [x] 3. Agregar `keepTogether`, `formatShopDate` y `formatShopTime` en `catalog/format.ts`, con sus pruebas. Usarlas en cada texto de A-03 y A-04, y acortar los textos de D2.
- [x] 4. Llevar al margen de 20 el texto de `OrderDisclosure`, `PaperRow` de Apartar, «Usar anticipo» y `ConfirmWindow` (A-05).
- [x] 5. Agregar `EditableUnderline` en `kit.tsx` y usarlo en la ficha de la clienta y en la del ramo (A-07).
- [x] 6. Quitar `type.label`: «Total» y «Tu clave secreta» pasan a `type.small` (A-08).
- [ ] 7. Cambiar los nombres de A-10: «Armando» y «Empezar a armar», el regreso con el título real, las comillas «» y el singular.
- [ ] 8. Hacer los arreglos de pantalla de D8: A-14 a A-17, A-19, A-21, A-22 y A-24 a A-26.
- [ ] 9. Reemplazar `GOLD_DRAWINGS.bow` por el moño rediseñado y medir el largo del trazo en `RibbonStitch`.
- [ ] 10. Extender `designContract.test.ts` y `vocabulary.test.ts` con las reglas de esta ola y sus mutaciones negativas. Ejecutar Vitest y `tsc`.
- [ ] 11. Recorridos de Edge a 360 × 800 y 320 × 560 de las pantallas tocadas, sin desbordamiento horizontal ni cifras solas. Guardar las capturas de antes y después en `E-039/`.
- [ ] 12. Correr la prueba en frío y el primer vistazo sobre las capturas a 360 × 800.
- [ ] 13. Revisión adversarial de las dos mitades, código y diseño, y corrección de los Blockers y Majors.
- [ ] 14. Redactar E-039 con la autoauditoría del paso 5. Capturar el assessment de deuda y pasar `debt:check`, `sdd:ready:archive --run-local` y los checks del constructor.
