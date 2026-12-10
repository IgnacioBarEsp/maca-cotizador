# E-043: un solo sistema de diseño

Issue: [#216](https://github.com/IgnacioBarEsp/maca-cotizador/issues/216). Change: `consolidate-design-system`. Fecha: 9 de diciembre de 2026.

## Qué cambió

Un agente que diseñaba una pantalla cargaba 7 capas de reglas. Ahora carga una: [08 Sistema de diseño](../ux/08-protocolo-de-diseno.md), con tokens, diez reglas, patrones con su alcance y cómo se diseña. 07, 09 y las reglas privadas R1 a R28 quedan como historia, con un aviso en su primera línea.

| Capa | Antes | Después |
|---|---|---|
| `08-protocolo-de-diseno.md` | 167 líneas | 104 líneas, 10 reglas, tabla de patrones «Sí» y «No» (96 al proponer; la revisión adversarial agregó tokens, detalles de la casa y dos patrones) |
| «Design gate» de las instrucciones y sus espejos | 23 líneas con su título, 6 pasos | 7 líneas con su título: 4 de texto que remiten a 08 |
| Regla por ruta `ui-design` | 5 instrucciones | 3 |
| `GATE` del hook | 10 líneas, con la prueba en frío | 5 líneas, sin la prueba en frío |
| Hook `Stop` | Bloqueaba el turno sin prueba en frío | Retirado; ningún `decision: 'block'` |
| Gate de archivo | Filas «Prueba en frío» y «Primer vistazo» | Changes `ui` desde el 9 dic: la tabla «Revisión visual» con las cuatro preguntas respondidas y la elección de Ignacio, sin «pendiente»; los anteriores conservan su regla, y sin fecha `created:` válida el gate falla |
| Skill de revisión adversarial | «including the cold-open test» | «using its four questions and minimums» |
| `07` y `09` | Fuentes activas | «Histórico; no se usa para diseñar» |

## Las 8 contradicciones

| Tema | Resolución en 08 | Estado |
|---|---|---|
| Superficies: papel y panel `softGold` contra crema plana | Regla 2, crema plana. El delta de `product-experience` quita las tarjetas de papel y el panel crema dorado de los tres requisitos que citaban 07 | Resuelta |
| Botón: lleno, contorno o nada | Regla 4: texto o contorno; lleno solo en la única acción de una pantalla de utilidad, como la clave; nunca sola al fondo. El delta modifica también «Confirmations, secondary actions and warnings keep the house look»: deja de exigir los botones llenos, las líneas sobre las filas de acción y el aviso en dorado | Resuelta |
| Serif en filas que navegan | Regla 3: la serif nombra, también el paso o la fila que lleva a otro lugar | Resuelta |
| Moño y listón | Regla 5 y filas «Moño» y «Listón de conversión» de la tabla: el moño corona Ajustes y marca un logro o una relación; el listón vive en la ficha de la clienta; ninguno adorna una pantalla de trabajo | Resuelta |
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
6. **Resuelta:** el listón `ribbonFill` de la ficha de la clienta tiene su fila «Listón de conversión» en la tabla 3.
7. **Avisos y filas de acción (líneas 218 a 225 y 894):** exigen el aviso en `goldText` y una línea arriba y abajo de cada grupo de filas. Chocan con las reglas 2 y 5; la spec ya no lo exige (delta, M2 de la revisión).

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

La revisión adversarial encontró más. Se corrigieron y se capturaron de nuevo:
- las horas no seguían la casa; ahora dicen «1:00 p. m.»;
- la hora iba en negrita, y la cifra de la fila en `heading` en vez de `title`;
- la barra usaba 11 px y el «+» 22 px, que no son tokens;
- en B, los turnos tenían la letra de la acción «+ Venta en tienda» y la entrega de la 1:00 p. m. estaba en «Por la mañana»;
- en C, ⌄ decía «cambiar de día» y «desplegar»; lo plegado ahora se abre con «Ver»;
- «Hoy ⌄» medía 33 px de alto; ahora mide 48.

| Revisión visual | A | B | C |
|---|---|---|---|
| ¿Huecos muertos o acciones lejos? | No; «Venta en tienda» junto al título del día | Sí en un día largo: la venta al final queda lejos del título | No |
| ¿Patrón fuera de alcance? | No; divisores entre 6 filas iguales | No; una venta en tienda crea un pedido que entra a la lista del día (F-06b), así que el «+» agrega una fila igual a las demás | No |
| ¿Un símbolo con dos significados? | No | No | No; ⌄ solo cambia de día |
| ¿Misma familia que Clientes y Precios? | Sí | Sí | Sí; la hora de «Sigue» en `bigPrice` es la cifra protagonista |
| Elegido por Ignacio | Pendiente | Pendiente | Pendiente |

Recomendada: A, porque resuelve con valores y no mueve el esqueleto. La elección de Ignacio no bloquea este change.

## Revisión adversarial

Se hizo desde un contexto limpio, con sus dos mitades, código y diseño. Encontró 0 Blockers, 3 Majors, 9 minors y 3 preguntas. Los Majors y los minors se corrigieron en este change.

| Hallazgo | Corrección |
|---|---|
| M1. El gate buscaba palabras sueltas: rechazaba la tabla de E-043 y aceptaba «Elegido por Ignacio: pendiente», prosa o respuestas vacías | El gate lee la tabla «Revisión visual»: pide una elección sin «pendiente» y una fila con respuesta para cada pregunta. Hay pruebas con la tabla de E-043, con «pendiente», con prosa y con celdas vacías |
| M2. «Confirmations, secondary actions and warnings keep the house look» seguía exigiendo botones llenos, líneas en las filas de acción y avisos dorados | Cuarto requisito modificado en el delta |
| M3. A 08 le faltaban tokens (`blue`, `goldText`, `clientEditable`, `button`) y los detalles de la casa; la Agenda salió con «13:00» | 08 fija el papel de esos tokens y nombra los detalles de la casa; el prototipo se corrigió |
| m1. La tabla de la Agenda no era del todo honesta | Prototipo y tabla corregidos, arriba |
| m2. `gold` da 2.15:1 sobre crema | 08: el dorado nunca lleva solo un estado; el texto dorado usa `goldText` |
| m3. `DESIGN_WORDS` no veía «ícono» ni «menú» y saltaba con «tarjeta» y «se ve» | Bordes con `\p{L}` y bandera `u`; vocabulario de 08; pruebas en los dos sentidos |
| m4. El hook seguía escribiendo `.claude/design-gate.json`, que solo leía el modo retirado | Ya no guarda estado. Las entradas `stop` de `.claude/settings.local.json` y `.codex/hooks.json` son locales y no hacen nada; quitarlas le toca a Ignacio |
| m5. `docs/residencia/README.md` presentaba 07 como norma | El índice nombra 08 y deja 07 como historia; 08 queda a dos saltos de `README.md` |
| m6. El delta atribuía a 08 que la tarjeta de la clienta es la norma | El requisito ahora dice qué piezas conserva de esa tarjeta |
| m7. Choques dentro de 08: `priceSelected`, serif contra `strong`, lleno contra contorno y el listón sin fila | Corregidos en las tablas 1 y 3 y en las reglas 3 y 4 |
| m8. Sin fecha `created:` el gate aplicaba en silencio la regla vieja | Falla con un error explícito |
| m9. «5 de texto» | Son 4 |
| Q1. ¿La ventana de la casa necesita fila? | Sí: fila «Ventana de la casa» y mención en la regla 10 |
| Q2. ¿Una venta en tienda es una fila más del día? | Sí (F-06b); respondido en la tabla de la Agenda |
| Q3. ¿«Hoy ⌄» llega a 48 px? | No llegaba; el prototipo ya mide 48 |

## Validaciones

- `npm run design:test`: 19 de 19, con los casos negativos de «reglas del repositorio», «tarjeta» y «se ve».
- `npm run residency:state:test`: 32 de 32, con los dos caminos del gate, la tabla de E-043, «pendiente», prosa, celdas vacías y la fecha que falta.
- `npm run openspec:validate`, `npm run project-os:check` y `project-os sync --check`: ver `readiness.json` del change.
- El conteo de líneas de 08 y del «Design gate» está en la tabla de arriba.
