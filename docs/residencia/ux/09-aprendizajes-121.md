# Lo que aprendimos diseñando Precios y descuentos (#121)

Del 28 de noviembre al 1 de diciembre de 2026 hubo:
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

## Lo que cambió en el arnés el 1 de diciembre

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
