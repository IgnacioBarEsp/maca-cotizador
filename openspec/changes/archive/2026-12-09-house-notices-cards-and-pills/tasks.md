# Tareas: `house-notices-cards-and-pills` (#204)

- [x] 1. Crear el change OpenSpec `house-notices-cards-and-pills` con propuesta, TLDR, línea base, diseño, tareas y delta de `product-experience`, y validarlo en modo estricto.
- [x] 2. Llevar la ventana de la casa a la ficha del insumo (salir con cambios y borrar) y a la conversión a pedido (salir sin guardar), con `BackCopy` en el kit, tres mutaciones en el contrato y los recorridos de Catálogo y de la conversión (`fc7d923`).
- [x] 3. Pasar `Notice` info, ok y error a la línea de la casa y retirar el estilo `notice`.
- [x] 4. Pasar las 5 `Card` a secciones sobre el crema, con la receta del pedido en renglones `plain`, y retirar `Card` y `recipeCard` del kit.
- [x] 5. Cambiar `Tag` por `StateText`, llevar «Práctica» a la línea del pedido, usar la tarjeta de Catálogo B en «Desde un ramo», convertir `ListItem` y `OrderStatus`, y retirar `RamoCard.tsx`.
- [x] 6. Extender `designContract.test.ts` con las reglas de D5 y sus mutaciones negativas, actualizar las pruebas de componentes y ejecutar Vitest con `--pool=threads`, las pruebas de Node y `tsc`.
- [x] 7. Recorrer en Edge, a 360 × 800 y 320 × 560, Tu cuenta, Pedidos, el detalle del pedido, «Olvidé mi clave», «Desde un ramo» y los avisos, y guardar las capturas en `E-037/`. A 320 × 560 solo hay captura de Pagos; el resto y «Olvidé mi clave» quedan SKIP en E-037.
- [x] 8. Correr la prueba en frío y el primer vistazo sobre las capturas a 360 × 800. Ignacio aceptó las dos FALLA de las ventanas y eligió C en la ronda del pie de la receta (D6).
- [x] 9. Hacer la revisión adversarial de las dos mitades, código y diseño, y corregir los Blockers y Majors.
- [x] 10. Redactar E-037 con la autoauditoría del paso 5, guardar el assessment de deuda y pasar `debt:check`, `sdd:ready:archive --run-local` y los checks del constructor.
