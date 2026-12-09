# Tareas: `house-confirmations-and-rows` (#201)

- [x] 1. Crear el change OpenSpec `house-confirmations-and-rows` (propuesta, TLDR, línea base, diseño, tareas, readiness y delta de `product-experience`) y validarlo en modo estricto.
- [x] 2. Agregar a `kit.tsx` `ConfirmWindow`, `ActionRow`, `ActionRows` y `TextAction` (movida desde `InsumoScreen.tsx`), y pasar el `Notice` warn a una línea sin fondo.
- [x] 3. Usar la ventana en la ficha del ramo para salir con cambios y para borrar, con «Borrar este ramo» y «Quitar» en texto rojo y el foco devuelto al cerrar.
- [x] 4. Pasar a filas los `Button` secondary y danger de Ajustes, Tu cuenta y este teléfono, Cargar desde Excel, Precios y descuentos, pagos por revisar, cancelación del pedido, Pedidos, conversión a pedido y «Olvidé mi clave».
- [x] 5. Extender `designContract.test.ts` con la regla de #201 y sus mutaciones negativas, y actualizar las pruebas de componentes. Ejecutar Vitest con `--pool=threads` y `tsc`.
- [x] 6. Actualizar los recorridos de Edge que nombran «Salir sin guardar», recorrer la ficha del ramo, Tu cuenta, la cancelación y Precios en 360 × 800 y 320 × 560, y guardar las capturas en `E-036/`.
- [x] 7. Correr la prueba en frío y el primer vistazo sobre las capturas a 360 × 800.
- [x] 8. Revisión adversarial de las dos mitades, código y diseño, y corrección de los Blockers y Majors.
- [x] 9. Redactar E-036 con la autoauditoría del paso 5, capturar el assessment de deuda y pasar `debt:check`, `sdd:ready:archive --run-local` y los checks del constructor. La excepción `debt-a16598c0c5c8` sigue vigente por el defecto del constructor anotado en E-036.
- [x] 10. Ronda 2 de Tu cuenta: prototipo A/B/C, elección de A por Ignacio, sección sin `Card`, variante `outline` en el kit, contrato con tres mutaciones más y recorrido de Ajustes que comprueba el contorno.
