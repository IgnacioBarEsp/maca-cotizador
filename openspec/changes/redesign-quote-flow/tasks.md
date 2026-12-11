# Tareas de redesign-quote-flow (#253)

## 1. Implementación

- [x] 1.1 Registrar la línea base, los deltas de `product-quoting` y `product-orders` y el diseño P-06 A con los ajustes de la ronda 2.
- [x] 1.2 Verificar qué avisa Android al compartir y escribir `enviada` al volver de la hoja.
- [x] 1.3 Agregar «No la mandé» con su transición en el dominio y el Worker, y «Ya la mandé».
- [x] 1.4 Hacer del botón el siguiente paso, con «Deshacer» en las respuestas y sin saltos por doble toque.
- [x] 1.5 Llevar ‹ a Cotizar o a la lista de origen después de enviar, y a la tarjeta al volver de «Apartar el pedido».
- [x] 1.6 Integrar P-05 (#250) y actualizar el registro de flujos, 10 Flujos, la galería y el contrato de diseño.

## 2. Evidencia

- [x] 2.1 Ejecutar TypeScript y Vitest: Shared 116 de 116, Worker 156 de 156 y App 676 de 676 en 60 archivos.
- [x] 2.2 Ejecutar en Edge el recorrido P-06 a 360 × 800 y 320 × 640 con texto al 200 %: 9 y 3 · 10 toques, cero errores de consola; y los recorridos que usan la tarjeta.
- [x] 2.3 Ejecutar OpenSpec estricto: válido.
- [ ] 2.4 Completar la revisión adversarial de código y diseño desde un contexto limpio.
- [ ] 2.5 Ensayar el rollback y ejecutar el gate de archivo.
