# E-043: un solo sistema de diseño

Issue: [#216](https://github.com/IgnacioBarEsp/maca-cotizador/issues/216). Change: `consolidate-design-system`. Fecha: 9 de diciembre de 2026.

## Qué cambió

Un agente que diseñaba una pantalla cargaba 7 capas de reglas. Ahora carga una: [08 Sistema de diseño](../ux/08-protocolo-de-diseno.md), con tokens, diez reglas, patrones con su alcance y cómo se diseña. 07, 09 y las reglas privadas R1 a R28 quedan como historia, con un aviso en su primera línea.

| Capa | Antes | Después |
|---|---|---|
| `08-protocolo-de-diseno.md` | 167 líneas | 96 líneas, 10 reglas, tabla de patrones «Sí» y «No» |
| «Design gate» de las instrucciones y sus espejos | 23 líneas con su título, 6 pasos | 7 líneas con su título: 5 de texto que remiten a 08 |
| Regla por ruta `ui-design` | 5 instrucciones | 3 |
| `GATE` del hook | 10 líneas, con la prueba en frío | 5 líneas, sin la prueba en frío |
| Hook `Stop` | Bloqueaba el turno sin prueba en frío | Retirado; ningún `decision: 'block'` |
| Gate de archivo | Filas «Prueba en frío» y «Primer vistazo» | Changes `ui` desde el 9 dic: una fila «Revisión visual» con las cuatro preguntas y «Elegido por Ignacio»; los anteriores conservan su regla |
| Skill de revisión adversarial | «including the cold-open test» | «using its four questions and minimums» |
| `07` y `09` | Fuentes activas | «Histórico; no se usa para diseñar» |

## Las 8 contradicciones

| Tema | Resolución en 08 | Estado |
|---|---|---|
| Superficies: papel y panel `softGold` contra crema plana | Regla 2, crema plana. El delta de `product-experience` quita las tarjetas de papel y el panel crema dorado de los tres requisitos que citaban 07 | Resuelta |
| Botón: lleno, contorno o nada | Regla 4: texto o contorno; lleno solo si es la única acción de una pantalla de utilidad; nunca sola al fondo | Resuelta |
| Serif en filas que navegan | Regla 3: la serif nombra, también el paso o la fila que lleva a otro lugar | Resuelta |
| Moño y listón | Regla 5 y fila «Moño» de la tabla: corona Ajustes y marca un logro o una relación; nunca adorna una pantalla de trabajo | Resuelta |
| Editable: subrayado, lápiz o los dos | Regla 7: subrayado fino con el lápiz al final. El issue proponía solo subrayado (decisión 3), pero #208 se fusionó antes con subrayado y lápiz en toda la app; 08 sigue el código y la spec vigentes (deriva registrada) | Resuelta |
| Presupuesto: 12 elementos o 4 a 6 | 08 no fija un conteo global; la regla 8 pide pocas palabras. Los límites de 12 que quedan son de pantallas concretas en las specs y los vigila `designContract.test.ts` | Resuelta |
| Dónde se captura: hoja o globo | Reglas 9 y 10, y filas «Globo anclado» y «Hoja corta»: el globo es para leer y la hoja para capturar de 2 a 4 datos (decisión 2 por omisión) | Resuelta; la elección A, B o C de la pantalla 2 sigue con Ignacio |
| Pruebas: señales o compuertas | `design:cold-open` es diagnóstico opcional; ni el hook ni el gate lo exigen | Resuelta |

## Auditoría de `designContract.test.ts`

No se cambió ninguna prueba ni pantalla (alcance 8). Estas aserciones contradicen 08 y van a la fase C de #127:

1. **Comentario de cabecera (líneas 1 a 3):** cita 07 y el «panel crema dorado».
2. **Clientes (cerca de la línea 368):** exige serif en `note` dentro de `['listName','profileName','note','historyName']`. Choca con la regla 3 y con la nota local de la ficha (decisión 5).
3. **`boxedButtons` (líneas 189 a 201):** deja pasar el botón lleno `primary` en cualquier pantalla, contra la regla 4. Usos:
   - Pedidos, «Recuperar en una cotización»;
   - Compartir cotización, 4 botones;
   - Ajustes, «Guardar fecha»;
   - Ayuda, Importar y Reglas de tus cotizaciones;
   - Ajustes, «Guardar precios».
4. **El FAB del kit con `variant="gold"`:** choca con la regla 5 y con el alcance del «+».
5. **Pregunta:** el estilo `day` de Pedidos sale en serif de 51 px. Es un título, pero 51 no es token (`display` es 28/33).
6. **Pregunta:** el listón `ribbonFill` de la ficha de la clienta, frente al alcance del patrón de la cinta.

## Prueba de antes y después

La misma tarea de la pantalla 2 (anotar lo que falta cobrar desde el detalle del pedido) se rehízo a la primera con el sistema nuevo. El tablero y sus capturas están en la carpeta privada `docs/residencia/private/diseno/arreglo-arnes/`. La elección A, B o C sigue con Ignacio.

## Ronda 1 de la Agenda

Es la primera pantalla diseñada solo con 08 (alcance 11). Los prototipos y las capturas a 360 × 800 están en la carpeta privada `docs/residencia/private/diseno/agenda-ronda-1/`, con datos ficticios.

- **Paso 0:** se arregla en parte con valores. El título «Hoy» sale a 51 px (no es token), «Liquidado» compite con las cifras que piden algo y «Venta en tienda» vive sola en una barra al fondo.
- **Modelo mental** (`order/agenda.ts`, [E-025](E-025-list-title-filters.md)): la florista abre Pedidos para saber qué sale hoy, a qué hora o en qué turno, a dónde, y si falta cobrar al entregar.
- **A, la lista de hoy:** los mismos datos con los valores corregidos; es la versión más simple de la casa.
- **B, por turno:** la lista partida en «Por la mañana» y «Por la tarde», con «+ Venta en tienda» al final.
- **C, lo que sigue:** la próxima entrega arriba y el resto debajo; lo entregado se pliega.

Antes de mostrarlas se corrigieron cuatro fallas de las cuatro preguntas:
- el punto dorado de «Pagado» salía de su alcance, que es la cinta;
- en C, la cifra de «Sigue» no decía «falta»;
- en B, el turno «Mañana» chocaba con el filtro «Mañana», que es el día;
- B y C ponían divisores entre grupos de 3 filas.

| Revisión visual | A | B | C |
|---|---|---|---|
| ¿Huecos muertos o acciones lejos? | No; «Venta en tienda» junto al título del día | No; la venta al final de la lista queda lejos en un día largo | No |
| ¿Patrón fuera de alcance? | No | Duda: «+» agrega una fila igual a las demás, y una venta en tienda nace entregada | No |
| ¿Un símbolo con dos significados? | No | No | No |
| ¿Misma familia que Clientes y Precios? | Sí | Sí | Sí; «Sigue» en `bigPrice` es la cifra protagonista |
| Elegido por Ignacio | Pendiente | Pendiente | Pendiente |

Recomendada: A, porque resuelve con valores y no mueve el esqueleto. La elección de Ignacio no bloquea este change.

## Validaciones

- `npm run design:test`: 17 de 17, con el caso negativo de «reglas del repositorio».
- `npm run residency:state:test`: 29 de 29, con los dos caminos del gate (change nuevo con «Revisión visual» y change anterior con su regla).
- `npm run openspec:validate`, `npm run project-os:check` y `project-os sync --check`: ver `readiness.json` del change.
- El conteo de líneas de 08 y del «Design gate» está en la tabla de arriba.
