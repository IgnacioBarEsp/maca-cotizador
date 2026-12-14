# Verificación de la ronda 2 · P-39 (PR #387) · Tutoriales de Precios

Archivos revisados (solo lectura): `tarea-gemini-ronda2.md`, `INFORME-GEMINI-380-real.md`, `ronda1.md`, `ronda1-b1.png`, `ronda1-bramo.png`, las 14 capturas `ronda2-real-*.png`, `docs/residencia/ux/08-protocolo-de-diseno.md` y la fila P-39 «ronda 2» de `docs/residencia/ux/11-galeria.md`.

**Veredicto general:** **0 Blockers · 3 Majors · 2 Minors · 1 Question.** El Blocker matemático/verbal de #380, la limpieza de `Ayuda`, los objetivos táctiles de `48 px` con `≥ 8 px` de aire en `Entendido` y `Quitar`, y el `reveal` limpio al 200 % quedaron bien resueltos. Quedan tres Majors acotados (dos de mínimos innegociables de accesibilidad de `08` —contraste `3.08:1` en cifras de la regla sobre `#F1E5C3` y regla sin escalar al 200 % con anillo de foco cortando `50` y `100` en `Calcular porcentaje`— y uno por el lápiz de edición separado `134–161 px` del subrayado).

---

## 1. ¿Quedó resuelto cada Blocker, Major y Minor aceptado?

| Hallazgo en `INFORME-GEMINI-380-real.md` | Decisión en `11-galeria.md` | Estado en `ronda2-real-*.png` |
|---|---|---|
| **Blocker 1** · Contradicción matemática y jerga al interpolar `Al 100 %` / `Al 69 %` en la oración | Aceptado | **Resuelto.** En `normal-100/200.png` dice *«Te cuesta $200 y aquí lo vendes en 2.6 veces eso: $520. Desliza para cambiarlo.»*; en `descuento-100/200.png`, *«Aquí es 31 % menos que tu primer precio, que es $520: lo vendes en $360…»*; y al soltar en `1.85` (`soltar-100/200.png`), *«Ahora es 29 % menos que tu primer precio: lo vendes en $370.»*. Usa el mismo verbo (`vendes`), no repite `ganas` y ya no enseña un porcentaje falso. *(Ver Minor 2 para una repetición residual en `Calcular porcentaje`.)* |
| **Major 3 (galería: Major 2)** · Mismo subrayado sin lápiz para renombrar (`Al 69 %`) y borrar (`Quitar`) | Aceptado con `[Local]` | **Parcial (mitad resuelta, mitad fallida → Major 2 abajo).** `Quitar` perdió el subrayado y pasó a acción de texto en `blue` peso 700 (se elimina la ambigüedad destructiva). Pero el subrayado de `Al 100 %` / `Al 69 %` termina con la palabra (`x=20..93`) mientras el lápiz (`12 × 12 px`, sin escalar al 200 %) flota `134–161 px` a la derecha, pegado a `costo × 2.60`; y en `Calcular porcentaje` (`Al 79 %`) sigue habiendo subrayado sin lápiz. |
| **Major 4 (galería: Major 3)** · `48 px` + `8 px` de aire en `Entendido` y `Quitar`, y cifras de la regla al 200 % | Aceptado | **Resuelto en `Precios`; pendiente en `Calcular porcentaje` (→ Major 1 y Major 3).** En `soltar-100.png`, `Entendido` (`y=343..391`, `48 px`) guarda `8 px` con la regla (`y=399..446`) y `Quitar` (`y=456..504`, `48 px`) guarda `10 px`; al 200 % (`soltar-200.png`) ambos disponen de `64 px` y las cifras `1.0 .. 2.5` escalan (la regla sube de `48` a `61 px`). En cambio, en `calcular-200.png` la regla sigue en `48 px` sin escalar sus números. |
| **Major 5 (galería: Major 4, parte `Ayuda`)** · Quitar botón lleno y divisores de 2 filas en `Ayuda` | Aceptado con acción de texto | **Resuelto.** En `ayuda-100.png` y `ayuda-200.png`, `Volver a ver` es etiqueta `muted`, `Bienvenida ›` y `Cómo sale el precio ›` van en serif sin divisores y con paso vertical `≥ 50 px` (100 % y 200 %), y `Revisar que todo guarde bien` pasó a acción de texto —mejor solución que el contorno porque `Ayuda` es pantalla de utilidad con tres acciones (tabla 3). |
| **Minor 6** · Píxeles cortados bajo `‹ Ajustes` con `reveal` al 200 % | Aceptado | **Resuelto.** En `normal-200.png`, `descuento-200.png` y `soltar-200.png` la fila `priceSelected` arranca limpia en `y=56` bajo `‹ Ajustes`. |
| **Minor 7** · Anillo de foco negro `#101010` en la regla | Aceptado | **Resuelto en `Precios`; con regresión en `Calcular porcentaje` (→ Major 1).** En `soltar-100/200.png` el anillo `:focus-visible` usa `ink` (`#2E4A63`), borde redondeado y envuelve `x=20..339` sin pisar marcas. En `calcular-100/200.png` mide `x=29..330` y corta por la mitad el `50` y el `100`. |

---

## 2. ¿Los rechazos están bien justificados según `08`?

1. **No renombrar automáticamente las filas `Al N %` al mover la regla (dentro del Blocker):** **Bien justificado** (Paso 0 y Regla 9). El nombre de cada fila pertenece a la florista; al sacar el nombre de la frase explicativa y mostrar el porcentaje real calculado (*«Ahora es 29 % menos…»*), desaparece la contradicción sin mutar en silencio su etiqueta.
2. **Major 1 (`Cambiar` ya existía con ≥ 2 ramos; las capturas previas tenían 1 solo ramo):** **Bien justificado en conducta** (Regla 8: con un solo ramo no hay nada que cambiar y ocultar `Cambiar` evita un control inútil). Las nuevas capturas `cambiar-100.png` y `cambiar-200.png` confirman la lista en su lugar con 5 ramos a `48 px` por fila (`y=212, 260, 308, 356, 404` entre centros al 100 %, y `~48 px` en filas simples al 200 %) y `Listo` con `≥ 66 px` de altura disponible. *(Queda solo un ajuste visual menor de alineación en Minor 1 y fotografiar el estado cerrado con `Cambiar` visible en Question 1.)*
3. **Mantener `Descartar cambios` entre divisores bajo `Guardar precios` en `Precios` (rechazo parcial de Major 4):** **Bien justificado como límite de alcance del PR #387**, porque esa pieza viene de `#201 B` (elegida por Ignacio) y cambiarla aquí sería `[Global]`. Conviene, eso sí, dejar anotada esa excepción `[Local]` heredada de `#201 B` en `11-galeria.md` o en `#349`, porque bajo `08` vigente sí choca con la Regla 2 (divisores en 1 fila) y la Tabla 3 (contorno a lo ancho junto a otra acción).
4. **Tope `1.2×` en la barra de pestañas al 200 % (`Question`):** **Bien justificado.** Está documentado de forma global en `11-galeria.md` (`P-41` / `#190`) para que las 5 pestañas no se encimen ni se trunquen a `320–360 px`.

---

## 3. Problemas nuevos o pendientes en `ronda2-real-*.png` (360 × 800 y 200 %)

### Blockers

Ninguno.

### Majors

1. **Major · En `Calcular porcentaje`, el anillo `:focus-visible` parte por la mitad `50` y `100`, y las cifras de la regla no escalan al 200 % (`ronda2-real-calcular-100.png`, `ronda2-real-calcular-200.png`)**
   - **Regla de `08`:** Sección 1, Mínimos innegociables (*«Los mínimos no se rompen: margen, objetivo táctil, contraste y texto al 200 % son accesibilidad»*) y Regla 2 (limpieza visual sin bordes pisando datos).
   - **Problema:**
     - El anillo `:focus-visible` en `ink` abarca `x=29..330`, mientras las etiquetas extremas `50` y `100` se extienden de `x=20` a `x=344`: los trazos verticales del foco tachan literalmente el `50` (entre `5` y `0`) y el `100` (entre `10` y `0`) tanto al 100 % (`y=284..331`) como al 200 % (`y=610..657`).
     - Al 200 % (`calcular-200.png`), la regla de `Calcular porcentaje` sigue midiendo `48 px` de alto con cifras `50 .. 100` de ~11 px sin escalar, a diferencia de la regla de `Precios y descuentos` (`soltar-200.png`), que sí creció a `61 px` con números al 200 %.
   - **Arreglo concreto:** Unificar la regla de `Calcular porcentaje` con la de `Precios y descuentos`: llevar el contenedor del anillo `:focus-visible` a `x=20..340` con holgura interior para que `50` y `100` queden completos dentro del borde, y escalar con `fontScale` sus cifras al 200 % (ocultando marcas intermedias como `60`, `70`, `90` desde `1.6×` si chocan con el valor central `79`).

2. **Major · El lápiz de edición queda huérfano a `134–161 px` del subrayado (pegado a `costo × 2.60` al 100 %), no escala al 200 % y falta en `Calcular porcentaje` (`ronda2-real-normal-100/200.png`, `descuento-100/200.png`, `soltar-100/200.png`, `calcular-100/200.png`)**
   - **Regla de `08`:** Regla 7 (*«Editable es un subrayado fino con el lápiz al final»*), Regla 4 (*«La acción… vive junto a lo que mueve»*), Regla 6 (*«Un símbolo, un significado»*) y Sección 1 Mínimos (*texto/ícono al 200 %*).
   - **Problema:**
     - La nota `[Local]` de `11-galeria.md` dice que el campo ocupa el ancho de la fila, pero **el subrayado visible solo cubre la palabra** (`x=20..93` en `normal-100.png`; `x=20..166` en `normal-200.png`). Entre el final del subrayado y el lápiz (`x=227..238` al 100 %; `x=327..338` al 200 %) hay `134–161 px` vacíos. Al 100 %, el lápiz queda a solo `15 px` de `costo × 2.60` y a `134 px` de `Al 100 %`, sugiriendo falsamente que al tocar ahí se escribe el factor.
     - El ícono del lápiz mide `12 × 12 px` tanto al 100 % como al 200 % (no escala con el título de `36 px`) y usa `ink` (`#2E4A63`) mientras el subrayado usa `#5A6F81`.
     - En `Calcular porcentaje` (`calcular-100/200.png`), `Al 79 %` conserva un subrayado partido bajo `79 %` **sin lápiz**.
   - **Arreglo concreto:** Pegar el lápiz inmediatamente al final del texto subrayado (`marginLeft: 6`, como en la regla 7, o bien extender la línea fina hasta el lápiz sin acercarlo a `costo × 2.60`), escalar el lápiz con `fontScale` (`14 px` → `~22 px` al 200 %) en el mismo tono del subrayado (`#5A6F81` / `muted` `#5E6873`, que sí cumple `≥ 3:1` sobre `#F1E5C3`, donde `clientEditable` `#7D8A96` bajaría a `2.81:1`), y agregar el lápiz con subrayado continuo al campo `79 %` de `Calcular porcentaje`.

3. **Major · Contraste de texto bajo el mínimo de `4.5:1` sobre `priceSelected` (`#F1E5C3`): cifras de la regla a `3.08:1` y acciones `blue` a `4.34:1` (`ronda2-real-normal-100/200.png`, `descuento-100/200.png`, `soltar-100/200.png`)**
   - **Regla de `08`:** Sección 1, Mínimos innegociables (*«contraste de texto 4.5:1 y de controles 3:1»*).
   - **Problema:**
     - En `Precios y descuentos`, las cifras de la regla (`1.0`, `1.5`, `2.0`, `2.5`, `3.0`, `3.5`) se pintan en `#778487` sobre `priceSelected` (`#F1E5C3`), lo que da **3.08:1** (incumple `4.5:1` tanto al 100 % como al 200 %; en `Calcular porcentaje`, en cambio, las cifras usan `#646D77` sobre `cream` y sí alcanzan `4.67:1`).
     - `Entendido` y `Quitar` usan `blue` (`#4A6D8C`) sobre `priceSelected` (`#F1E5C3`): ese par da **4.34:1** (`blue` da `4.90:1` sobre `cream`, pero sobre `#F1E5C3` cae por debajo de `4.5:1` a `15.5 px` bold al 100 %, que es texto normal según WCAG).
   - **Arreglo concreto:** Usar `muted` (`#5E6873`) en las cifras de la regla de `Precios y descuentos` (**4.52:1** sobre `#F1E5C3`), y usar `ink` (`#2E4A63`, **7.31:1**) —o un tono azul de acción oscurecido a `≥ 4.5:1` cuando el fondo es `priceSelected`— para `Entendido` y `Quitar`.

### Minors

4. **Minor · Leyenda y `Listo` centrados en `Precios`, fuera del eje izquierdo (`x=20`) elegido en el prototipo (`ronda2-real-cambiar-100.png`, `ronda2-real-cambiar-200.png`, `ronda2-real-entrar-100/200.png`)**
   - **Regla de `08`:** Sección 4, punto 6 (*«Se programa solo lo elegido»*), Regla 3 (*«La serif nombra: títulos, ramos…»*) y Regla 4 (proximidad en el mismo eje).
   - **Problema:** En el prototipo elegido (`ronda1-b1.png`, `ronda1-bramo.png`), `Con tu ramo «…» · te cuesta $600` se alinea a `x=20` y `Cambiar` / `Listo` va a la derecha en la misma línea. En las capturas reales, ambos textos están centrados en dos renglones, rompiendo el eje izquierdo único (`x=20`) del resto de la pantalla. Además, en la lista abierta (`Ramo Atardecer · $600`…), la fila elegida solo se distingue por el check `✓` en el extremo derecho (`x=331`) sin cambio de peso ni serif en el nombre del ramo.
   - **Arreglo concreto:** Alinear la leyenda a la izquierda (`x=20`) con `Cambiar` / `Listo` a la derecha en la misma fila (envolviendo debajo a la izquierda al 200 % si no cabe).

5. **Minor · Repetición consecutiva de `$410.80` en `Calcular porcentaje`, divisor suelto y botón truncado en el pliegue al 200 % (`ronda2-real-calcular-100.png`, `ronda2-real-calcular-200.png`)**
   - **Regla de `08`:** Regla 8 (*«nada repetido»*), Regla 2 (*«Divisores solo entre 4 filas iguales o más»*) y Tabla 1 (`Sans button 15.5, peso 700`).
   - **Problema:** Debajo de `Vendes en $410.80 · ganas $210.80`, la línea del tutorial arranca diciendo `Lo vendes en $410.80: 21 % menos que tu primer precio.`, repitiendo el mismo verbo y monto a 7 px de distancia. Al 200 % (`calcular-200.png`), esas 3 líneas empujan el botón `Agregar «Al 79 %» con × 2.054` (que además lleva un divisor suelto encima en `y=666` y tipografía serif en vez de `Sans button`) hasta cortar `con × 2.054` contra la barra de pestañas (`y=675..728`).
   - **Arreglo concreto:** Acortar la línea viva en `Calcular porcentaje` a lo que añade (*«Es 21 % menos que tu primer precio ($520).»*), ahorrando un renglón al 200 % para que el botón inferior quepa completo; si el divisor suelto y la serif del botón de `Calcular porcentaje` son previos a #387, quitar el divisor o anotarlos en `#349`.

### Questions

6. **Question · Cierre con `Entendido` en `Calcular porcentaje` y dos capturas de estado faltantes (`Cambiar` plegado y modo sin cuenta desde `Ayuda`)**
   - **Regla de `08`:** Sección 4, punto 6 (evidencia visual completa de lo elegido).
   - **Duda:**
     1. En `ronda2-real-calcular-100/200.png` la regla ya tiene foco en `79 %`, pero la línea del tutorial no muestra `Entendido`. Si la florista abre `Calcular porcentaje` antes de deslizar una fila en `Precios`, ¿aparece `Entendido` al soltar su regla para poder cerrar el aviso?
     2. Faltan dos capturas reales en el juego de evidencia: el encabezado de `Precios` con ≥ 2 ramos **antes** de tocar `Cambiar` (todas las demás capturas usan el catálogo de 1 ramo sin `Cambiar`), y la vista **sin cuenta** abierta desde `Ayuda › Cómo sale el precio` (que `11-galeria.md` anota como cubierta solo por prueba unitaria).
   - **Arreglo concreto:** Verificar que soltar la regla en `Calcular porcentaje` también permita cerrar con `Entendido` (usando la misma marca `firstRun`), y sumar esas dos capturas (`ronda2-real-con-cambiar-100.png` y `ronda2-real-sin-cuenta-100.png`) al script de evidencia antes de fusionar #387.
