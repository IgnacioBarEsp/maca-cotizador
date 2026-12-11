# E-059 — Ajustes P-07 «C en Ajustes»

El 11 de diciembre de 2026 se cerró el [cambio #256](../../../openspec/changes/archive/2026-12-11-redesign-settings-undo/design.md#evidencia-local). «Quitar fecha», «Descartar cambios», «Borrar …» y «Quitar aviso» ahora tienen «Deshacer» en su lugar, y «Restaurar fechas de México» desaparece porque las de México solo se apagan. Los recorridos de Ajustes se hicieron en Edge, a 360 × 800 y a 320 × 640, con datos ficticios. La revisión web sigue el alcance de [E-037](E-037-house-notices-cards-and-pills.md) y [E-039](E-039-app-soul-foundations.md).

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Elegido por delegación | P-07 C en Ajustes | [P-07](../ux/11-galeria.md#pantallas), registrada por el orquestador tras la crítica local de gemma-4-26b sobre 13 capturas. |
| Revisión visual | PASS · Edge | Capturas a 360 × 800 y 320 × 640 cotejadas con la maqueta C de la ronda 2. Las fechas van al final del tablero, con un interruptor por fecha y la hoja corta para la propia. |
| Huecos y distancia | PASS | La lista crece hacia abajo; cada «Deshacer» queda donde estaba lo que se quitó. |
| Alcance de los patrones | PASS | Hoja corta de dos datos y un botón de contorno; el interruptor con nombre en sans es el de Preferencias. Rompe la regla 1, una tarea por pantalla, por la aprobación de «Ajustes A». |
| Símbolos | PASS | Un solo dorado, el moño. El interruptor siempre es «te avisa». Rojo solo en «Borrar …». |
| Familia | PASS | La fila general usa la serif y el dato de las demás; sin cajas ni botón lleno. |
| Vuelta atrás en su lugar | PASS · Edge y Vitest | «Quitar fecha», «Descartar cambios» de Precios, «Borrar …» y «Quitar aviso» ofrecen «Deshacer» en la línea que cambió. «Deshacer» de una fecha propia solo aparece mientras la lista tiene lugar. |
| Precios y reglas nunca se borran | PASS · Vitest | Quitar el aviso de un ajuste rechazado solo quita el aviso; el motor compartido no borra la ficha `setting`. La prueba fallaba antes de la corrección. |
| Texto ampliado | PASS · Edge | A 320 × 640 con todo el texto al 200 %, sin desplazamiento lateral ni palabras partidas. Los títulos de 28 px se detienen en 130 % en todas las pantallas; una prueba revisa que ninguno quede sin tope. |
| Teclado, foco, nombres y roles | PASS · Edge | El foco va a «Deshacer» y los objetivos miden 48 px. |
| Toques | PASS · medidos | F-14: 4 (antes 5). F-12: 3 hasta «Calcular porcentaje». F-16: 2. |
| Estados de error | PASS · Vitest y Edge | Escritura cortada en cada paso, también en cada caso de la versión anterior; clave dañada; 30 fechas propias; dos «Deshacer» con un solo lugar; lista llena con «Deshacer» abierto; dos avisos de una ficha; bloqueo; cambio de cuenta y app recargada con «Deshacer» abierto. |
| Pruebas de regresión | PASS | Vitest: App 777 en 61 archivos tras la ronda 3 y la fusión con `main` en `7ca944e`, con el contrato de flujos en verde; Shared 125; pruebas de scripts 9. TypeScript sin errores. Las pruebas nuevas de fechas fallan 4 veces con el código de `7959e9d`. |
| Rollback | PASS | Las fechas viven en una sola clave nueva, `maca-special-dates-v2`; `maca-special-dates-v1` queda como copia para la versión anterior. El código de `main` en `b1174c2` leyó 37 fechas escritas por esta versión, vio 30, cambió el nombre de una propia y guardó. La vuelta conservó las 37, «Navidad del taller» el 20 de diciembre, la apagada apagada y el nombre nuevo. |
| Recorrido en Edge tras las rondas 2 y 3 | Pendiente | El recorrido P-07 en Edge es anterior a las correcciones de la segunda y la tercera revisión. Orquestador lo repite antes del PR; `test-catalog-tabs.mjs` ya espera 36.4 px. |
| Barra de estado, TalkBack, teclado sobre la hoja y aviso real en el Galaxy S21 | SKIP | Sin medir en un teléfono. Pasan al lote de pruebas en el S21, [#254](https://github.com/IgnacioBarEsp/maca-cotizador/issues/254). |

## Revisión adversarial

| Revisión | Hallazgos | Cierre |
|---|---|---|
| Primera, código y diseño, contexto limpio | 0 Blocker, 2 Major | Corregidos, con pruebas de dos avisos de una ficha y de Precios con todo el texto al 200 %. |
| Segunda, sobre las correcciones, contexto limpio | 0 Blocker, 0 Major, 5 Minor | Corregidos en `4866a62` y `7959e9d`: tope en todos los títulos y su decisión anotada, «Deshacer» solo con lugar, las fechas de México tras la versión anterior y «Quitar aviso» sin borrar precios ni reglas. Cada corrección de código tiene una prueba que fallaba antes. |
| Tercera, de Orquestador sobre `7959e9d` | 0 Blocker, 3 Major, 4 Minor | Corregidos en `fc9b2bc` y `344fd31`: todas las fechas en una sola clave nueva, con la copia para la versión anterior y su sello; «Deshacer» que no acepta en falso; tope en Agenda con su prueba; F-14, F-16 y la galería al día. Cada caso de las fechas corta la escritura en cada paso. |

**Aceptado.** Quitar una fecha propia y cerrar la app pierde el «Deshacer»: son un nombre y un día. Cerrar la cuenta todavía no borra las fechas del teléfono; lo resuelve [#222](https://github.com/IgnacioBarEsp/maca-cotizador/issues/222), que debe vaciar las dos claves de fechas. Límite anotado: si la versión anterior quitó una fecha de México que nunca recibió, no se puede saber; vuelve apagada solo si la copia muestra que restauró las de México.

Las correcciones de la tercera revisión las respaldan sus pruebas; Orquestador repite Edge antes del PR. Las capturas y los informes se conservan fuera del repositorio.
