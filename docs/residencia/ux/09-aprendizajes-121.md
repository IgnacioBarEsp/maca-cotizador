# Lo que aprendimos diseñando Precios y descuentos (#121)

Del 28 al 30 de noviembre de 2026 hubo:
- 12 versiones de prototipo (v3.1 a v3.12);
- unas 30 variantes;
- dos ampliaciones del arnés ([#150](https://github.com/IgnacioBarEsp/maca-cotizador/issues/150) y [#152](https://github.com/IgnacioBarEsp/maca-cotizador/issues/152)).

Al final Ignacio eligió lo más simple:
- la lista E1;
- G1, la versión llana que propuso Gemini;
- los precios con su porcentaje real.

Los cambios que salieron de aquí están en el [protocolo 08](08-protocolo-de-diseno.md) y en [#154](https://github.com/IgnacioBarEsp/maca-cotizador/issues/154).

## Cronología corta

| Ronda | Qué se probó | Qué pasó |
|---|---|---|
| v3.1–v3.5 | La lista: hojas, porcentajes, regla, tabla, D2 y E1 | Ignacio llegó a E1 dibujándola él. Nació el protocolo 08 |
| v3.6 | Calculadora con línea de propósito y «Hoy tu "Al 80 %"…» | «Cada pantalla se explica sola» y «un botón con alma». Nació la prueba en frío (#150) |
| v3.7–v3.8 | H1–H3: listón, moño, botón oscuro | El botón oscuro le ganaba a la respuesta. Nació el primer vistazo (#152) |
| v3.9 | L1–L3: la etiqueta que cuelga del moño | L1 pasó las dos pruebas |
| v3.10 | M1–M3: frases con la cuenta, del dibujo de Ignacio | M3 pasó las dos pruebas, con más texto |
| v3.11 | G1–G2: la crítica de Gemini | G1, la más calmada, «falló» el primer vistazo |
| S1 | Una síntesis | Falló la prueba en frío, dio SKIP dos veces e Ignacio la detuvo |
| v3.12 | E1, G1 y los porcentajes reales | Lo elegido. La prueba local «reprobó» el primer vistazo de las dos pantallas, incluida E1, ya aprobada y programada |

## Por qué batallamos

1. **El problema era un dato, no la falta de una herramienta.** «Al 80 %» con × 1.80 sobre × 2.60 es en realidad el 69 %. Renombrarlo resolvía el origen. En cambio:
   - diseñamos una calculadora;
   - la cargamos de texto para explicar el error («Hoy tu "Al 80 %" es × 1.80, en realidad el 69 %»).
2. **La prueba en frío imaginaba a una desconocida.** Su prompt decía «nunca has visto esta aplicación ni te explicaron nada». Las usuarias son las floristas de MACA:
   - conocen su Excel (costo × factor), sus precios y las otras pestañas;
   - Ignacio las acompaña.

   Cada ronda agregaba frases para resolver dudas que ellas no tienen, como «¿qué es × 2.60?» o «¿de dónde salen $200?». Eso es justo lo que criticó Gemini: convertir el cálculo en un problema de primaria.
3. **El primer vistazo se volvió un concurso de tamaño.** Exigir que el protagonista se viera antes que todo:
   - empujó números de 46 a 62 px;
   - reprobó pantallas tranquilas que muestran primero el título o la foto, como E1, G1 o Ajustes del iPhone.

   El problema real que la prueba debía atrapar era otro: un botón oscuro y ancho que le gana a la respuesta.
4. **Las pruebas de un modelo local mandaban sobre el criterio.** gemma-4-12b cambia de respuesta con la misma imagen y a veces se queda sin tokens (SKIP). Aun así:
   - decidía las rondas;
   - el hook pedía repetirla en cada ajuste;
   - el gate de archivo exigía PASA.

   El proyecto ya dice que un escáner es una señal para investigar. Estas pruebas también.
5. **Había reglas que chocaban entre sí:**
   - «0 líneas de ayuda», «se explica sola a quien no la conoce» y «se explica con un dato» producían frases-dato que en el fondo eran ayuda.
   - «Una línea de propósito en las herramientas»: Gemini y G1 mostraron que el título basta.
   - «3 tamaños además del título», contado al pie de la letra: E1, ya aprobada, usa más, y en S1 el nombre se encogió a 17 px solo para cumplir.
   - «Un solo momento dorado» más «un botón con alma» trajo cintas, moños y etiquetas nuevos en cada ronda. Al final ganó el gesto que la casa ya tenía: la fila dorada.
   - «Prototipo con alternativas A, B y C» en cada ronda: unas 30 variantes y cansancio.
   - «Forma de calcular» seguía en el protocolo como ejemplo de patrón cuando ya se había quitado.
6. **Cada falla agregó reglas y ninguna quitó otra.** #150 y #152 nacieron a mitad de la batalla y solo sumaron requisitos.

## Lo que sí funcionó y se queda

- **El paso 0:** «lo que se edita es un factor» llevó a «costo ×» y a E1.
- **La prueba en frío como señal:** encontró que «× 2.60» solo no se entendía, y de ahí salió «costo ×» en la lista. También mostró que el botón debe decir a dónde va.
- **Las capturas** a 360 × 800 con `?solo=`.
- **«Una acción, un efecto»:** el botón solo agrega.
- **Una segunda opinión externa (Gemini),** sin apego al diseño:
  - una referencia callada que se toca para cambiarla;
  - una sola regla;
  - ninguna línea de propósito;
  - el número subrayado para escribirlo exacto (WCAG 2.5.7);
  - un botón ligero.
- **Partir de la familia de Ajustes,** como E1 y G1.

## Lo que cambió en el arnés el 30 de noviembre

| Antes | Después |
|---|---|
| El paso 0 empezaba por el modelo mental | Primero pregunta: «¿se arregla corrigiendo un dato o un nombre?» |
| La prueba en frío con una desconocida | Una florista del taller que conoce su Excel y la app, pero no esta pantalla |
| Primer vistazo: el protagonista se ve primero | Solo falla si la acción se ve antes que lo importante. Que el título o la foto se vean primero está bien |
| 3 tamaños de texto además del título | Los tamaños de la pantalla aprobada más parecida (E1, la ficha de la clienta), sin inventar nuevos |
| Un momento dorado, y un botón con alma | Los gestos dorados que ya existen en la casa; nada nuevo por pantalla sin razón |
| Alternativas A, B y C en cada ronda | 2 o 3 solo en la primera ronda, una de ellas «lo más simple de la casa», con una crítica externa. Después de 3 rondas sin acuerdo se ponen lado a lado lo más simple y la mejor variante |
| Línea de propósito permitida en herramientas | El título dice para qué sirve. Una línea solo si el título no alcanza |
| El gate exigía PASA; un FALLA era Major | Se registra el veredicto real. Un FALLA en un diseño que Ignacio eligió se anota «aceptado por Ignacio» y sigue |
| 12 elementos contando cada fila y la barra de pestañas | La barra no cuenta. Una lista que crece cuenta como un elemento, con 3 piezas por fila como máximo. Lo destapó la primera pantalla diseñada con el arnés nuevo (Clientes, 134-A) |
| El modelo se quedaba sin tokens | Más margen y un reintento si no devuelve JSON. El veredicto del primer vistazo lo calcula el código |

## La prueba: una pantalla nueva con el arnés nuevo (30 de noviembre)

Para comprobar el arnés, Claude diseñó sin ayuda la lista de Clientes de 134-A: tres alternativas en una sola ronda, con personas ficticias. **Ignacio aprobó A, lo más simple de la casa, en la primera ronda.** Después se corrieron sobre las mismas capturas el arnés anterior (el de main antes de #154) y el nuevo, con el mismo modelo local, el mismo propósito, la misma acción y el mismo orden esperado.

### La misma pantalla, con los dos arneses

| La lista A, la aprobada | Arnés anterior | Arnés nuevo |
|---|---|---|
| Zonas que vio primero | El título, la lista y la barra de abajo | Las mismas, en 2 de 2 corridas |
| Prueba en frío | Entiende: la lista de clientas, y el «+» agrega | Entiende lo mismo |
| Primer vistazo | **FALLA:** el título se ve antes que los nombres | **PASA:** la acción no le gana a lo importante |
| Lo que habría seguido | Otra ronda para agrandar los nombres o restarle peso al título | Aprobada en la primera ronda |

**El ojo vio lo mismo con los dos arneses; lo que cambió fue la regla.** El anterior reprobó las tres alternativas por igual, así que no distinguía entre ellas. El nuevo aprueba A y B y reprueba C, donde las palabras doradas sí le ganan a los nombres. M1 (v3.10), con su botón ancho y oscuro, falla con los dos arneses porque el botón se ve primero. El nuevo no dejó pasar el problema real.

### El proceso, antes y después

| | Antes: la calculadora de #121, arnés de #150 y #152 | Después: la lista de Clientes, arnés de #154 |
|---|---|---|
| Rondas hasta la aprobación | 7 (v3.6 a v3.12); 12 versiones en todo #121 | 1 |
| Alternativas | Unas 13 de la calculadora, unas 30 en #121 | 3 |
| Crítica externa | En la sexta ronda, cuando Ignacio trajo la de Gemini | En la primera ronda (`glm-4.6v-flash`, local) |
| Lo que se aprobó | Lo más simple (G1) y corregir el dato | Lo más simple de la casa (A) |
| Adornos nuevos | Listón, moño que late, etiqueta que cuelga, cinta y moño que se amarra | Ninguno: se reutilizó el moño de la ficha |
| Texto para explicar | Línea de propósito, «Hoy tu…» y las frases de M3 | Ninguno |
| Tamaño del dato principal | De 46 a 62 px | 19.5 px, el de E1 |
| Corridas sin respuesta (SKIP) | 2 de 8 en esta sesión | 0 de 8 |
| Veredicto sobre lo que Ignacio eligió | FALLA (E1 y G1 en v3.12) | PASA (A, 2 de 2 corridas) |
| Reglas contradictorias que salieron a la luz | Ninguna: solo se sumaban | Una: el presupuesto de 12 contra las listas que crecen. Se aclaró |

### Límites de esta prueba

- **No es un experimento controlado.** La lista es un problema más sencillo que la calculadora, así que parte de la diferencia en rondas viene de ahí.
- **El modelo varía entre corridas.** H1 pasó el primer vistazo esta vez porque el modelo vio primero el número. Por eso las pruebas son señales y quien decide es Ignacio.
- **La persona del taller es más benévola que una desconocida.** El riesgo es aflojar de más. C y M1 siguen fallando, así que el arnés todavía distingue.
- **La duda «¿qué son las coronitas doradas?» se repitió con los dos arneses.** Se confirma con MACA en la sesión planeada, no con texto en la pantalla.

## Las piezas de la casa no hacen una pantalla de la casa (9 de diciembre de 2026)

Ignacio comparó dos pantallas que usan las mismas piezas de la casa: filas, líneas finas y el precio en serif.
- **Ejemplo, la ficha de la clienta:** clara, coherente y con una sola tipografía. Los botones no necesitan explicación: a primera vista se sabe qué es la pantalla y qué se puede hacer.
- **Contraejemplo, el detalle del pedido:** tiene ruido, discrepancias visuales y varios tipos de letra. A primera vista no se sabe qué es ni qué hacer.

Las dos habían pasado el contrato de diseño y la prueba en frío. La diferencia se ve al medir la primera pantalla a 360 × 800:

| | Ficha de la clienta | Detalle del pedido |
|---|---|---|
| Estilos de letra, como los ve el ojo | 4 | **6** |
| Líneas divisorias | 0 | **8** |
| Acciones | 11 | 8 |
| Bloques de texto | 21 | 19 |
| Títulos: el de la pantalla y los de sección | 1 | **3** |
| Contrato de diseño | Pasa | Pasa |
| Prueba en frío | Pasa | Pasa |
| Vara | PASA | **FALLA:** pasa el umbral en 3 medidas |

### Por qué pasó el arnés

1. **El contrato revisa vocabulario, no gramática.** Prohíbe cajas, píldoras y mayúsculas, y exige el margen de 20 y las filas de la casa. Una pantalla armada solo con piezas de la casa lo pasa aunque esté saturada.
2. **El presupuesto de 12 elementos estaba escrito, pero nadie lo medía.** Contado a ojo, el detalle «cabía».
3. **La prueba en frío da falsos positivos en las pantallas con datos.** El modelo lee el título y los datos y acierta el propósito aunque la pantalla sea ruido. El protocolo incluso decía que esas pantallas «suelen pasar solas».
4. **La vara se citaba por nombre.** Nadie había sacado de las 6 capturas lo que tienen en común.

### Lo que cambió en el arnés (#214)

| Antes | Después |
|---|---|
| El presupuesto se contaba a ojo | `npm run design:noise` mide los estilos, las líneas, las acciones, los textos y los títulos de la primera pantalla |
| «Una pantalla con datos propios suele pasar sola» la prueba en frío | En esas pantallas la prueba en frío no basta y manda la vara |
| La vara se citaba por nombre | Sus 6 pantallas dan el umbral: estilos 5, líneas 4, acciones 11, textos 21 y títulos 1. Pasarlo en 2 medidas o más es FALLA |
| El gate pedía la prueba en frío y el primer vistazo | Desde el 10 de diciembre de 2026 también pide la fila «Vara» en los changes `ui` |

Con la vara, 57 de los 94 pasos del recorrido de la ola 1 (#208) salen FALLA, sobre el umbral. Clientes sale con 0 de 8, y todo el flujo de pagos (F-07) y el de preparar y entregar (F-09) salen FALLA. Esa lista guía el rediseño de flujos de la fase C de #127, que empieza por Pedidos.

### Lo que la vara no hace

- **No dice si una pantalla se entiende.** Mide ruido. La ficha de la clienta llega al umbral en acciones y textos y es la mejor de la app; una pantalla vacía de sentido pasaría. Por eso la pantalla se sigue juzgando por su composición contra las 6 capturas, y quien decide es Ignacio.
- **Se calibró con una sola exportación de la app, con datos de prueba.** Si cambian las pantallas de la vara, el comando avisa, y recalibrar se anota como decisión. Una lista larga con datos reales puede pasar el umbral por sus filas; eso se revisa con Ignacio y no se recorta la lista.
- **Todavía no se comparó con el juicio de Ignacio pantalla por pantalla.** La revisión de los flujos en la fase C de #127 dirá cuántas FALLA son ruido de verdad y cuántas pantallas buenas castiga.
