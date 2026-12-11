# Tareas de redesign-quote-flow (#253)

## 1. Implementación

- [x] 1.1 Registrar la línea base, los deltas de `product-quoting` y `product-orders` y el diseño P-06 A con los ajustes de la ronda 2.
- [x] 1.2 Verificar qué avisa Android al compartir y no afirmar nunca el envío.
- [x] 1.3 Agregar «No la mandé» con su transición en el dominio y el Worker, y «Ya la mandé».
- [x] 1.4 Hacer del botón el siguiente paso, con «Deshacer» en las respuestas y sin saltos por doble toque.
- [x] 1.5 Llevar ‹ a Cotizar o a la lista de origen después de enviar, y a la tarjeta al volver de «Apartar el pedido».
- [x] 1.6 Integrar P-05 (#250) y actualizar el registro de flujos, 10 Flujos, la galería y el contrato de diseño.
- [x] 1.7 Corregir la revisión adversarial: todo regreso de la hoja de Android es «no se sabe», la imagen no se borra antes de leerse, la fecha es la del toque y «No la mandé» sigue mientras nadie conteste.
- [x] 1.8 Corregir la segunda revisión: varios toques en «No la mandé» o «Ya la mandé» no escriben lo contrario, el regreso de la hoja no suena ni vibra y sale `expo-clipboard`.
- [x] 1.9 Corregir la tercera revisión: la aceptación sin conexión vale sobre un «No la mandé» ajeno, el pedido que la cuenta no tomó se conserva completo, los precios que cambiaron se revisan antes de enviar otra vez y «Sí, la mandé» deja la cotización como estaba.

## 2. Evidencia

- [x] 2.1 Ejecutar TypeScript y Vitest: Shared 116 de 116, Worker 164 de 164 y App 701 de 701 en 61 archivos.
- [x] 2.2 Ejecutar en Edge el recorrido P-06 a 360 × 800 y 320 × 640 con texto al 200 %: 9 y 3 · 10 toques, cero errores de consola; y los recorridos que usan la tarjeta.
- [x] 2.3 Ejecutar OpenSpec estricto: válido.
- [x] 2.4 Ejecutar en Edge el código de compartir de Android con la biblioteca contestando `CANCELED` (`test-quote-share-android.mjs`).
- [x] 2.5 Completar la revisión adversarial de código y diseño desde un contexto limpio, dos veces. Primera: 1 Blocker, 1 Major y 9 Minor. Segunda: 0 Blocker, 0 Major y 4 Minor. Tercera, solo de lectura: 2 Major, 4 Minor y 2 Question (design.md, «Revisión adversarial»).
- [x] 2.6 Llevar al lote propio lo que esta PC no puede probar. La hoja real, WhatsApp, el cierre por Android, el sonido, TalkBack y el 200 % en el S21 quedan en **SKIP**, sin medir, en [#254](https://github.com/IgnacioBarEsp/maca-cotizador/issues/254).
- [x] 2.7 Ensayar el rollback en una copia aislada de `3afb488`, con cotizaciones ya regresadas con «No la mandé», y ejecutar el gate de archivo ([E-057](../../../../docs/residencia/evidence/E-057-quote-flow-p06-archive.md)).
