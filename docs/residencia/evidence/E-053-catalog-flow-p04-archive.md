# E-053 — Catálogo P-04 A

El 10 de diciembre de 2026 se cerró el [cambio #245](../../../openspec/changes/archive/2026-12-11-redesign-catalog-flow/design.md#evidencia-local). Los recorridos de la carga desde Excel, la ficha del ramo y las pestañas de Catálogo se repitieron en Edge, a 360 × 800 y a 320 px de ancho, con un CSV ficticio de 12 filas. La revisión web sigue el alcance de [E-037](E-037-house-notices-cards-and-pills.md) y [E-039](E-039-app-soul-foundations.md).

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Revisión visual | PASS · Edge | Se cotejaron capturas nuevas de la carga, lo cargado y la ficha, ya con las correcciones de la revisión, con la estructura A de la ronda 1, los tokens y los patrones de 08. |
| Elegido por delegación | P-04 A | [P-04](../ux/11-galeria.md#pantallas), registrada por el orquestador tras las críticas locales de gemma-26b (B) y glm-4.7-flash (A); desempató la rúbrica de 08. La carga pasa de tres pantallas a una y lo que entró se ve marcado en el catálogo. |
| Huecos y distancia | PASS | La cifra de lo que entra y la fila por corregir con su razón caben en la primera pantalla. «Deshacer» y «Agregar» viven en la línea que nombran, y «Cotizar este ramo ›» junto al precio. |
| Alcance de los patrones | PASS | Un solo botón de contorno en el pie y acciones de texto en la línea. Sin cinta, porque la carga ya no es un formulario de pasos. Divisores solo con cuatro filas o más. |
| Símbolos | PASS | «Nuevo» es una palabra en tinta, no una etiqueta de color. El › marca lo que abre otra pantalla y el rojo, solo la razón de una fila por corregir. |
| Familia | PASS · con Minor aceptado | Crema plana, serif para nombres y cifras, sans para verbos. El nombre del archivo va en sans dentro de su frase (Minor 7, ver abajo). |
| Teclado, foco, nombres y roles | PASS · Edge | Nombres hablados distintos por fila («Agregar Gerbera», «Deshacer la carga de…»), «Nuevo» dentro de la etiqueta de la tarjeta, aviso en región viva y objetivos de 48 px. El selector cerrado sin aviso no deja muerto «Cargar desde Excel». |
| Texto ampliado | PASS · Edge, con una excepción | A 320 × 640 con el texto al 200 % del navegador, sin desplazamiento lateral. Solo el nombre del archivo, más ancho que la línea entera, se corta. «Deshacer» y «Agregar» no crecen con el texto (Minor 6, ver abajo). |
| Toques | PASS · medidos | Caso usual 3 y largo 9 en el recorrido automatizado (antes 8 · 21). El largo suma agregar la fila que quedó fuera y cotizar un ramo desde su ficha. |
| Estados vacío, de error y cancelado | PASS · Edge | `test-excel-import-recovery.mjs`: cancelar conserva el plan; un archivo de más de 2 MB o ilegible limpia el anterior; una lectura tardía se descarta; una lista sin filas válidas muestra «Corrige el archivo en Excel». |
| Lector de pantalla y Galaxy S21 | SKIP | TalkBack, el texto al 200 % en Android, el selector de archivos del teléfono y la prueba física quedan para el lote de APK, según E-037 y E-039. |
| Pruebas de regresión | PASS | Vitest: App 636 pruebas en 56 archivos, con el contrato de flujos al día, y Shared 116 en 12. TypeScript sin errores. En Edge, `test-catalog-flow.mjs` (8 de 8, sin errores ni avisos de consola), `test-excel-import-recovery.mjs`, `test-bouquet-sheet.mjs`, `test-catalog-tabs.mjs` y `test-price-flow.mjs`. |
| `test-quote-entry.mjs` | FAIL · ajeno a P-04 | Fallaba igual en `main` por la ruta previa de una foto, que aquí se corrige. Ya arranca y se detiene, también igual en `main`, porque espera el título «¿Qué vamos a cotizar hoy?» que #208 quitó de Cotizar. No cuenta como prueba de este cambio. |
| Rollback | PASS | Una copia aislada de la base `1213419` pasó 629 pruebas en 56 archivos. El cambio no añade campos guardados: los insumos cargados y los ramos se abren con la versión anterior. |

## Revisión adversarial

| Revisión | Hallazgos | Cierre |
|---|---|---|
| Código y diseño, contexto limpio, sobre `aecd912` | 0 Blocker, 1 Major, 8 Minor, 2 Question | M1 corregido en `be6b5af`: «Deshacer» quita solo lo que sigue igual a la hoja y sin ramo; lo editado después o usado en un ramo se queda activo y el aviso lo nombra. Minor 1 a 5 corregidos en el mismo commit: una carga detenida a medias también se marca y se deshace, el selector sin aviso no bloquea, «Guardar y cotizar» cotiza lo guardado, el nombre del archivo no se parte en su guion y «Nuevo» va en regular. Las dos preguntas se responden en el diseño. |

**Minor aceptados.** El Minor 6, el tamaño fijo de las acciones de texto, es del componente compartido y cambiarlo afecta a toda la app; conserva 48 dp. El Minor 7, el nombre del archivo en sans, se mantiene porque forma parte de una frase y no nombra una cosa del catálogo. El Minor 8, un ramo de otro dispositivo que aún no sincroniza y usa un insumo que aquí se quita, es el mismo riesgo que ya tiene «Borrar»; ese ramo avisa que la flor ya no está en el catálogo.

Las capturas y el informe de la revisión se conservan fuera del repositorio. Ninguna corrección cambia el Worker ni el diccionario de datos.
