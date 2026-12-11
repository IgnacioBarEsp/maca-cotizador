# E-051 — Precio P-03 A

El 10 de diciembre de 2026 se cerró el [cambio #241](../../../openspec/changes/archive/2026-12-11-redesign-price-flow/design.md#evidencia-local). Los recorridos del editor y de P-03 se repitieron en Edge a 360 × 800 y 320 × 640 con los datos ficticios del fixture `quote-editor`. La revisión web sigue el alcance de [E-037](E-037-house-notices-cards-and-pills.md) y [E-039](E-039-app-soul-foundations.md).

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Revisión visual | PASS · Edge | Se cotejaron las capturas de implementación con la estructura A de la ronda 1, los tokens y los patrones de 08, antes y después de la revisión adversarial. |
| Elegido por delegación | P-03 A | [P-03](../ux/11-galeria.md#pantallas), registrada por el orquestador tras las críticas locales de gemma-26b y glm-4.7-flash, que eligieron A. Los precios de la regla, el costo y el precio final quedan juntos y a la vista; elegir un precio cuesta 1 toque. |
| Huecos y distancia | PASS | El costo, los precios de la regla y el precio final caben en la primera pantalla. «Quitar» y «Deshacer» viven en la línea. «Motivo» va bajo los precios, así elegir uno no los mueve bajo el dedo (regla 10). |
| Alcance de los patrones | PASS · con Minor aceptado | Fila con check de tinta para elegir uno entre pocos precios, sin divisores; interruptor para «Precios de temporada». El rótulo del interruptor pesa más que «Tamaño» y «Motivo» (Minor 5, ver abajo). |
| Símbolos | PASS | El check significa elegido, en los precios y en Motivo y Tamaño; el lápiz marca lo editable y el rojo de la casa lo que quita. |
| Familia | PASS | Crema plana, serif para nombres y cifras, sans para verbos, como la ficha del ramo y Catálogo. |
| Teclado, foco, nombres y roles | PASS · Edge | Grupo radio «Precios de tu regla» e interruptor con sus roles. «Deshacer» recibe el foco al quitar y lo devuelve al nombre de la línea; al vencer, el foco pasa a la línea que quedó en su lugar. Las flechas mueven el foco y Espacio elige (Minor 4, ver abajo). |
| Texto ampliado | PASS · Edge | A 320 × 640 con el texto al 200 % del navegador: sin desplazamiento lateral ni palabras partidas, objetivos de 48 px. |
| Toques | PASS · medidos | Caso usual 6 y largo 15 en el recorrido automatizado (antes 10; la ronda 1 estimaba 7 · 16). |
| Lector de pantalla y Galaxy S21 | SKIP | TalkBack, el texto al 200 % en Android y la prueba física quedan para el lote de APK, según E-037 y E-039. |
| Pruebas de regresión | PASS | Vitest, 629 pruebas en 56 archivos, con el contrato de flujos al día. TypeScript sin errores. Recorridos `test-quote-editor.mjs` (12 de 12) y `test-price-flow.mjs` (6 de 6) en Edge, sin errores ni avisos de consola. |
| Rollback | PASS | Una copia aislada de la base `a68ae5a` pasó 622 pruebas en 56 archivos. El cambio no añade campos guardados: un borrador con un precio de la regla elegido se reabre con el editor anterior con el mismo precio, fijo como antes. |

## Revisión adversarial

| Revisión | Hallazgos | Cierre |
|---|---|---|
| Código y diseño, contexto limpio, sobre `249ddbc` | 0 Blocker, 1 Major, 7 Minor, 3 Question | M1 corregido en `8d88fa2`: elegir un precio de la regla, incluso el que ya tiene el check, ya no congela el precio final; queda unido a su regla y sigue a la receta, y solo el precio escrito es fijo. Minor 1, 2, 3, 6 y 7 corregidos: varios «Deshacer» devuelven cada línea a su lugar, el foco no se pierde al vencer «Deshacer» ni con la receta plegada, se quitó un foco muerto y se dice «la varita». Q1 corregida: el check y la tarjeta coinciden con una promoción heredada. Q2 y Q3 respondidas en el diseño. |

**Minor aceptados.** El Minor 4, flechas que mueven el foco sin elegir, se conserva porque Motivo y Tamaño hacen lo mismo y elegir al recorrer cambiaría el precio y cerraría paneles; cambiarlo es una decisión para los tres grupos a la vez. El Minor 5, el peso del rótulo del interruptor, viene del `Toggle` compacto compartido con Catálogo; igualarlo es una decisión de familia para toda la app, no de P-03.

Las capturas de la implementación y de la revisión se conservaron en el lote privado de P-03. Ninguna corrección cambia el Worker ni el diccionario de datos.
