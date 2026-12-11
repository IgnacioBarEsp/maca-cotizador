# Tareas de redesign-quote-flow (#253)

## 1. Implementación

- [x] 1.1 Registrar la línea base, los deltas de `product-quoting` y `product-orders` y el diseño P-06 A con los ajustes de la ronda 2.
- [x] 1.2 Verificar qué avisa Android al compartir y no afirmar nunca el envío.
- [x] 1.3 Agregar «No la mandé» con su transición en el dominio y el Worker, y «Ya la mandé».
- [x] 1.4 Hacer del botón el siguiente paso, con «Deshacer» en las respuestas y sin saltos por doble toque.
- [x] 1.5 Llevar ‹ a Cotizar o a la lista de origen después de enviar, y a la tarjeta al volver de «Apartar el pedido».
- [x] 1.6 Integrar P-05 (#250) y actualizar el registro de flujos, 10 Flujos, la galería y el contrato de diseño.
- [x] 1.7 Corregir la revisión adversarial: todo regreso de la hoja de Android es «no se sabe», la imagen no se borra antes de leerse, la fecha es la del toque y «No la mandé» sigue mientras nadie conteste.

## 2. Evidencia

- [x] 2.1 Ejecutar TypeScript y Vitest: Shared 116 de 116, Worker 157 de 157 y App 691 de 691 en 61 archivos.
- [x] 2.2 Ejecutar en Edge el recorrido P-06 a 360 × 800 y 320 × 640 con texto al 200 %: 9 y 3 · 10 toques, cero errores de consola; y los recorridos que usan la tarjeta.
- [x] 2.3 Ejecutar OpenSpec estricto: válido.
- [x] 2.4 Ejecutar en Edge el código de compartir de Android con la biblioteca contestando `CANCELED` (`test-quote-share-android.mjs`).
- [ ] 2.5 Completar la revisión adversarial de código y diseño desde un contexto limpio.
- [ ] 2.6 Ensayar el rollback y ejecutar el gate de archivo.
