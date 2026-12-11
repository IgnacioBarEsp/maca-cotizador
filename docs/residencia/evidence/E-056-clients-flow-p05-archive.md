# E-056 — Clientas P-05 B

El 10 de diciembre de 2026 se cerró el [cambio #250](../../../openspec/changes/archive/2026-12-11-redesign-clients-flow/design.md#evidencia-local). Los recorridos de Clientas y de Pedidos se repitieron en Edge, a 360 × 800 y a 320 × 640, con personas y teléfonos ficticios. La revisión web sigue el alcance de [E-037](E-037-house-notices-cards-and-pills.md) y [E-039](E-039-app-soul-foundations.md).

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Revisión visual | PASS · Edge | Se cotejaron capturas de la búsqueda, la hoja, sus avisos y la ficha con la estructura B de la ronda 1, los tokens y los patrones de 08. El aviso del «+», añadido tras la segunda revisión, se miró a 360 px y a 320 px con el texto al 200 %. |
| Elegido por delegación | P-05 B | [P-05](../ux/11-galeria.md#pantallas), registrada por el orquestador tras las críticas locales de gemma-26b (B) y GLM-4.7 (C). C dejaba crear repetidas y unirlas después, que es 134-C. |
| Huecos y distancia | PASS | Agregar vive donde termina la búsqueda. Cada aviso va bajo su campo y la acción, en el único botón de la hoja. |
| Alcance de los patrones | PASS | Hoja corta de dos datos con un solo botón de contorno. Sin cajas, fichas ni cinta. |
| Símbolos | PASS | «+» agrega. El rojo marca solo un teléfono a medias o un guardado fallido; un teléfono que ya es de alguien va en tinta. |
| Familia | PASS | Crema plana, serif para nombres, sans para datos, verbos y la nota. |
| Teclado, foco, nombres y roles | PASS · Edge | El foco llega al campo que falta, los avisos viven en regiones habladas, Escape cierra sin guardar y los objetivos miden 48 px. Nombre, teléfono y nota también miden 48 px al escribir (antes 41, 23 y 26). |
| Texto ampliado | PASS · Edge | A 320 × 640 con el texto al 200 %, sin desplazamiento lateral ni palabras partidas, también con 300 px menos de alto. |
| Toques | PASS · medidos | Caso usual 4 y largo 13 en el recorrido automatizado (antes 4 · 15). Una clienta nueva, 7 hasta cotizar. Fichas repetidas: 0. |
| Estados vacío, de error y de guardado | PASS · Edge | Hoja vacía, guardando, guardado fallido, teléfono a medias, repetido o con un «+» de más, y dueña que llega antes de guardar. |
| Bloqueo y cambio de cuenta | PASS · Edge, simulado | `test-lock-sheets.mjs`: ocho ventanas no se ven ni reciben el foco con la app bloqueada, y lo escrito vuelve. Si la cuenta se desconecta, lo escrito no vuelve. La fase y la cuenta se cambian en la fixture; no se esperaron cinco minutos ni se usó una cuenta real. |
| Lector de pantalla, Android 15 y Galaxy S21 | SKIP | Sin medir. El teclado sobre las hojas, la hoja abierta con el teclado ya arriba, TalkBack y el texto al 200 % pasan al lote de pruebas en el S21, [#254](https://github.com/IgnacioBarEsp/maca-cotizador/issues/254). |
| Pruebas de regresión | PASS | Vitest: App 675 pruebas en 60 archivos, con el contrato de flujos al día, y Shared 116 en 12. TypeScript sin errores. En Edge, los 18 recorridos de la app: `test-clients-flow` (15 de 15), `test-lock-sheets` (3 de 3), `test-client-relationships` (21 de 21) y los de Pedidos, Cotizar, Catálogo, Precios y Ajustes. |
| Rollback | PASS | Una copia aislada de la base `5e0e175` pasó 643 pruebas en 57 archivos. El cambio no añade campos guardados. |

## Revisión adversarial

| Revisión | Hallazgos | Cierre |
|---|---|---|
| Primera, código y diseño, contexto limpio, sobre `50c6eb6` | 0 Blocker, 3 Major, 6 Minor, 3 Question | M1, la hoja quedaba sobre el bloqueo; M2, un teléfono incompleto creaba una repetida; M3, en Android el teclado podía tapar la hoja. Corregidos en `0f24bf6`; M3, en código y sin confirmar en un teléfono. Cinco Minor corregidos y uno explicado en el diseño. |
| Segunda, sobre las correcciones, contexto limpio, en `2c8e4b9` | 0 Blocker, 0 Major, 5 Minor, 1 Question | Minor 1, 3 y 5 corregidos y el 2 corregido en el alta, en `d5ccc5a`: lo escrito va atado a la cuenta, un «+» de más ofrece la ficha, se leen los guiones largos y la prueba guardiana cierra sus huecos. El 4 depende del teléfono y va en [#254](https://github.com/IgnacioBarEsp/maca-cotizador/issues/254). |

**Aceptado.** Al editar el teléfono de una ficha que ya existe, un «+» de más no avisa: ahí no nace otra ficha. Una ficha antigua con un número internacional corto conserva «Escribir» y «Llamar», porque no se distingue de uno real. El selector «¿Para quién es?» sigue creando solo con el nombre; es F-01. La hoja de compartir, la cámara y el selector de fotos son ventanas del sistema y no se cierran al bloquearse la app.

Las correcciones de `d5ccc5a` son posteriores a la segunda revisión. Las respaldan sus pruebas, que fallan sin ellas en el caso de la cuenta, no una tercera lectura. Las capturas y los informes se conservan fuera del repositorio.
