# Crítica de lo construido · P-39 (#380) · Tutoriales de Precios

Archivos revisados (solo lectura): `08-protocolo-de-diseno.md`, `ronda1.md`, `INFORME-GEMINI-371.md`, `INFORME-CRIT-371.md`, `prototipo-tutoriales.html`, las capturas de `ronda1-*.png` y las cuatro capturas reales (`real-ayuda-100.png`, `real-normal-100.png`, `real-soltar-100.png`, `real-descuento-200.png`).

---

## 1. Comparación con lo elegido (`ronda1.md` §6) y cierre de críticas anteriores

### ¿Lo construido cumple lo elegido en la ronda 3?
**En estructura general, sí; en datos, palabras y dos casos prometidos, queda a medias:**
- **Cumplido:**
  - `Ayuda` incorpora la sección `Volver a ver` con `Bienvenida ›` y `Cómo sale el precio ›`, y excluye `Club Florece` (`real-ayuda-100.png`).
  - No hay aviso inicial al entrar ni foto decorativa arriba; la leyenda superior muestra `Con tu ramo «Ramo ficticio» · te cuesta $200` (`real-normal-100.png`, `real-soltar-100.png`).
  - La explicación vive **dentro de la fila elegida** en `priceSelected` (`#F1E5C3`), sin filo lateral (`gold` ni `line`) y sin negritas en el cuerpo, pegada justo encima de la regla graduada (`real-normal-100.png`, `real-soltar-100.png`, `real-descuento-200.png`).
  - Al soltar la regla, el texto pasa al resultado corto con `Entendido` (`#4A6D8C`, `blue`) y no guarda automáticamente: abajo aparecen `Guardar precios` (contorno) y `Descartar cambios` (`real-soltar-100.png`).
  - Al 200 %, `reveal` sube la fila activa y mantiene juntos en pantalla el nombre, los datos, la explicación y la regla graduada (`real-descuento-200.png`).
- **Desfases frente a lo elegido en `ronda1.md` (§2 y §6):**
  1. **Falta `Cambiar` junto a `Con tu ramo «Ramo ficticio» · te cuesta $200`:** `ronda1.md` (§2 y §4) especifica que con ramo propio (`Con tu ramo «…»`) aparece `Cambiar` (48 px) para abrir en su lugar hasta 5 ramos con costo, y que `Cambiar` solo desaparece cuando no hay ramos y se usa `Ramo de demostración`. En `real-normal-100.png` y `real-soltar-100.png` dice `Con tu ramo «Ramo ficticio»` centrado, sin `Cambiar` (o bien se capturó con un solo ramo sin probar el selector en línea de la ronda 3).
  2. **Las filas siguen llamándose `Al 100 %`, `Al 69 %`, `Al 67 %` con `costo × 1.80` en vez de nombres de florista y `−31 %`:** `ronda1.md` (§0 y §2) apoya toda la prosa en nombres (`Normal`, `Mayoreo`) y en `al 69 % −31 %`. Al interpolar el nombre literal de la fila real (`Al 100 %`, `Al 69 %`), resultan frases duras como *«Te cuesta $200 y Al 100 % lo multiplica por 2.6»* y *«Al 100 % lo das en $520; Al 69 % le baja 31 %»*, además de la contradicción matemática cuando `Al 69 %` se mueve a `costo × 1.85` en `real-soltar-100.png` ($370 ya es 71 % de $520, pero el título sigue diciendo `Al 69 %`).
  3. **Faltan capturas reales de tres estados comprometidos en `ronda1.md` §2/§6:** selector `Cambiar` con lista en su lugar, vista **sin cuenta** abierta desde `Ayuda › Cómo sale el precio` (sin regla y con `Entendido` en el primer toque), y la línea viva en `Calcular porcentaje` (o confirmación de que se descartó según §5 Q8 vs. §2 viñeta 5).

### Estado de cada Blocker y Major de `INFORME-GEMINI-371.md` e `INFORME-CRIT-371.md`

| Crítica original | Severidad | Estado en las capturas reales |
|---|---|---|
| **GEMINI Blocker 1** · Desfase del paso 1 al entrar (`b1`) | Blocker | **Atendido** por decisión explícita de `ronda1.md` §6: no hay aviso al entrar para respetar la regla 8. |
| **GEMINI Blocker 2** · Aviso lejos de la regla y recorte al 200 % | Blocker | **Atendido:** la explicación está entre los datos de la fila y la regla graduada; en `real-descuento-200.png` (200 %) fila, texto y regla caben completos en el área visible (`y=76..636`). |
| **GEMINI Blocker 3 / CRIT Major 2** · Foco y región viva `polite` al soltar | Blocker / Major | **Parcialmente verificable en imagen:** `real-soltar-100.png` muestra un anillo de foco negro (`#101010`) alrededor de la regla graduada (`y=373..422`), señal de que el foco **permanece en la regla** al soltar y no salta al aviso. Falta confirmar en código/lector que `aria-live="polite"` anuncia solo al soltar y no en cada tick, y corregir el estilo del anillo de foco (ver Minor 3). |
| **GEMINI Major 1** · Quitar tutorial de `Club Florece` y dejar dato fijo | Major | **Atendido en `Ayuda`** (`real-ayuda-100.png` solo lista `Bienvenida` y `Cómo sale el precio`); no hay captura de la ficha de clienta para verificar el texto fijo del beneficio. |
| **GEMINI Major 2** · Cubrir el precio base (`× 2.60`) y `Calcular porcentaje` | Major | **Parcial:** la primera fila (`real-normal-100.png`) ya explica de dónde salen los `$520` (`$200 × 2.6`), pero no hay captura de `Calcular porcentaje` (y `ronda1.md` se contradice entre §2 viñeta 5 y §5 pregunta 8). |
| **GEMINI Major 3 / CRIT Minor 7** · Palabras de florista (sin fórmulas secas ni «la regla») | Major | **Parcial (regresión por nombres de fila):** se adoptaron *«lo das en»*, *«te quedan»* y *«Desliza para cambiarlo»*, pero al concatenar `Al 100 %` y `Al 69 %` como sujetos gramaticales vuelve la jerga de porcentajes/factores (*«y Al 100 % lo multiplica por 2.6»*, *«Al 100 % lo das en $520; Al 69 % le baja 31 %»*) y convive con `Vendes en` / `ganas` en la línea superior (ver Major 2). |
| **GEMINI Major 4 / CRIT Major 4** · Sin foto arriba y sin hoja corta para elegir ramo | Major | **Parcial:** la foto decorativa desapareció; la lista en su lugar bajo `Cambiar` no aparece en ninguna captura real (ver Major 1). |
| **GEMINI Major 5 / CRIT Major 1** · Uso sin cuenta: no marcar visto solo y dar `Entendido` sin regla | Major | **No verificable en las 4 capturas:** falta captura de Precios sin cuenta abierto desde Ayuda (ver Question 1). |
| **CRIT Major 3** · Dos dorados (`priceSelected` + filo `gold` de `Notice`) | Major | **Atendido:** al integrar el texto dentro de la fila `priceSelected` sin borde lateral, no chocan dos dorados. |

---

## 2. Revisión por captura: las cuatro preguntas de `08`, 200 %, 48 px y regla 5 (dorado)

### A. `real-ayuda-100.png` (360 × 800, 100 %)
1. **¿Huecos muertos o acciones lejos de lo que mueven?** No en `Volver a ver` (las dos filas navegables están agrupadas bajo su subtítulo). El botón `Revisar que todo guarde bien` sigue inmediatamente bajo `Versión 0.6.1 · Web` (`y=429..485`), sin caer al fondo tras un hueco.
2. **¿Algún patrón está fuera de su alcance?**
   - El moño dorado bajo `Ayuda` (`y=132..148`, `#C9A227`) **sí está en su alcance** (tabla 3: *«Bajo el título de Ajustes, Ayuda, Preferencias y Reglas»*).
   - **Fuera de alcance / Regla 2 y Regla 4:** hay **3 divisores** para solo **2 filas** (`Bienvenida` y `Cómo sale el precio`, en `y=281, 329, 377`), cuando la regla 2 exige *«Divisores solo entre 4 filas iguales o más»*. Además, `Revisar que todo guarde bien` es un **botón lleno** (`#2E4A63`, 57 px de alto) en una pantalla que ya tiene otras acciones (`Bienvenida ›`, `Cómo sale el precio ›`), rompiendo la regla 4 (*«Lleno solo en la única acción de una pantalla de utilidad, como la clave»*) y la tabla 3 (*«Botón de contorno a lo ancho»*).
3. **¿Algún símbolo significa dos cosas?** No. Los chevrones `›` indican navegación en ambas filas y el moño corona `Ayuda`.
4. **¿Se siente de la misma familia?** A medias: tipografía, crema y moño sí; el botón lleno oscuro y las rayas en una lista de 2 filas desentonan frente a `Precios y descuentos`.
- **48 px:** `‹ Ajustes` (~48 px), `Bienvenida` (48 px entre divisores `281..329`), `Cómo sale el precio` (48 px entre `329..377`), botón (57 px) y pestañas (70 px, `730..800`): **cumplen 48 px**.
- **Regla 5 (dorado):** solo en el moño y su filete bajo `Ayuda` (`#C9A227`), acompañado de la forma del moño. Cumple.

### B. `real-normal-100.png` (360 × 800, 100 %)
1. **¿Huecos muertos o acciones lejos de lo que mueven?** Fila elegida (`y=145..354`), explicación (`y=232..291`) y regla graduada (`y=298..339`) forman un solo bloque compacto; no hay salto visual. Falta la acción `Cambiar` junto a `Con tu ramo «Ramo ficticio» · te cuesta $200` (`y=124..136`).
2. **¿Algún patrón está fuera de su alcance?**
   - `Fila en crema dorado` (`#F1E5C3`) se usa en su único lugar permitido (`Precios y descuentos`), aunque aquí sangra de borde a borde (`x=0..360`) con divisores completos entre solo 3 filas de precios + `+ Agregar precio`.
   - **Regla 7 rota en `Al 100 %`:** el nombre `Al 100 %` lleva subrayado (`y=192`), pero **no tiene el lápiz al final** (*«Editable es un subrayado fino con el lápiz al final»*), pareciendo un enlace web clásico.
3. **¿Algún símbolo significa dos cosas?** El subrayado sin lápiz en `Al 100 %` (y luego también en `Quitar` en las otras capturas) mezcla «nombre editable in situ» con «acción destructiva / enlace» (reglas 6 y 7).
4. **¿Se siente de la misma familia?** La paleta y jerarquía serif/sans sí, pero el texto concatenado *«Te cuesta $200 y Al 100 % lo multiplica por 2.6»* suena a plantilla mecánica y repite las mismas cifras que la línea inmediata superior (`Vendes en $520 · ganas $320` vs. `lo das en $520 y te quedan $320`, regla 8).
- **48 px:** la pista de marcas de la regla (`y=298..339`, ~42 px visuales más su contenedor táctil), las filas no elegidas (`y=355..425` = 70 px; `y=426..496` = 70 px), `+ Agregar precio` (~56 px) y `Calcular porcentaje ›` (~52 px) cumplen ≥ 48 px si el contenedor táctil de la regla incluye sus etiquetas `2.0 .. 3.5`.
- **Regla 5 (dorado):** solo `priceSelected` (`#F1E5C3`) en la fila activa, reforzado por la regla graduada abierta (no lleva el estado solo por color). La aguja central de la regla es tinta/gris (`#778487`/`#2E4A63`), sin meter un segundo dorado. Cumple regla 5.

### C. `real-soltar-100.png` (360 × 800, 100 %)
1. **¿Huecos muertos o acciones lejos de lo que mueven?** `Queda en $370 y te quedan $170.`, `Entendido`, la regla graduada y `Quitar` viven dentro de la fila activa (`y=216..477`). Abajo, `Guardar precios` (`y=605..660`) y `Descartar cambios` (`y=688..700`) quedan visibles encima de la barra de pestañas sin hueco muerto.
2. **¿Algún patrón está fuera de su alcance?**
   - **Tabla 3 rota:** `Botón de contorno a lo ancho` (`Guardar precios`) está acompañado inmediatamente debajo por otra acción (`Descartar cambios`, encajonada además entre dos divisores `y=669` y `y=717`), aunque la tabla 3 dice para botón de contorno a lo ancho: **«No: Junto a otro botón»**, y la regla 2 prohíbe divisores sueltos para una acción aislada.
   - **Regla 2 y anillo de foco crudo:** alrededor de la regla graduada aparece un rectángulo negro `#101010` (`y=373..422`, `x=20..339`), outline por defecto del navegador web fuera de los tokens de `08`.
3. **¿Algún símbolo significa dos cosas?** **Sí (reglas 6 y 7):** dentro de la misma fila activa, tanto el título `Al 69 %` (editable) como la acción `Quitar` (borrar fila) usan **el mismo subrayado de tinta sin lápiz**. Un mismo rasgo gráfico significa «renombrar» arriba a la izquierda y «eliminar» abajo a la derecha.
4. **¿Se siente de la misma familia?** La incoherencia entre el nombre `Al 69 %` y el valor recién movido (`costo × 1.85` → `$370` sobre `$520`, que es **71 %**, no 69 %) rompe la confianza en la cuenta justo en la pantalla que enseña de dónde sale el precio.
- **48 px — Falla en `Entendido` y `Quitar`:**
  - `Entendido` tiene texto en `y=340..352` (13 px). Entre el pie de `Queda en $370…` (`y=319`) y el borde superior de la regla (`y=373`) solo hay **54 px totales**; si el padding no absorbe todo ese hueco, su área táctil cae por debajo de 48 px, y pegado a una regla deslizable provoca toques accidentales.
  - `Quitar` tiene texto en `y=440..453` (14 px). Entre el borde inferior de la regla (`y=422`) y el fin de la fila (`y=477`) hay **55 px totales** (`18 + 14 + 23`): solo cumple 48 px si tiene `minHeight: 48` explícito; visualmente se ve comprimido contra la regla y el divisor.
  - `Descartar cambios` mide **48 px exactos** entre divisores (`y=669..717`), pero queda a solo 12 px de la barra de pestañas (`y=729`).
- **Regla 5 (dorado):** solo `priceSelected` (`#F1E5C3`) en la fila elegida. Cumple.

### D. `real-descuento-200.png` (360 × 800, texto al 200 %)
1. **¿Huecos muertos o acciones lejos de lo que mueven?** `reveal` coloca la fila `Al 69 %` arriba (`y=76..636`) y mantiene juntos título, `Vendes en $360`, `ganas $160`, `costo × 1.80`, las 6 líneas de explicación, la regla graduada y `Quitar`. Debajo asoma `Al 67 %` (`y=651..724`), indicando que sigue habiendo lista.
   - **Recorte fantasma en cabecera (`y=56`):** justo debajo de `‹ Ajustes` (`y=21..50`) y encima del divisor `y=75`, asoma una hilera de píxeles cortados (`y=56, x=27..133`, `#C4C3CB`) de contenido desplazado que se cuela bajo una cabecera fija de `‹ Ajustes` sin máscara limpia o con altura insuficiente al 200 %.
2. **¿Algún patrón está fuera de su alcance?** Mismos dos subrayados sin lápiz (`Al 69 %` y `Quitar`).
3. **¿Algún símbolo significa dos cosas?** Mismo conflicto de subrayado entre `Al 69 %` y `Quitar`.
4. **¿Se siente de la misma familia?** El bloque activo respira bien al 200 %, pero **la barra de pestañas inferior (`y=730..800`, 70 px) sigue con etiquetas diminutas (~11 px) sin escalar al 200 %**, exactamente la `Question` advertida en `INFORME-GEMINI-371.md` (§4.4).
- **200 % y 48 px:**
  - Todo el texto del contenido principal escala al 200 % sin truncarse ni solaparse (salvo el residuo de 1 px bajo `‹ Ajustes` en `y=56`).
  - La pista de la regla graduada (`y=532..572`, 41 px con números `1.0 .. 2.5` a ~11 px sin escalar al 200 %) conserva etiquetas pequeñas difíciles de leer para alguien que activó texto al 200 %.
  - `Quitar` al 200 % (`y=593..620`, con aire desde `572` hasta `636` = 64 px) sí alcanza holgadamente ≥ 48 px si el contenedor usa `minHeight: 48`.
- **Regla 5 (dorado):** solo `priceSelected` (`#F1E5C3`) en la fila elegida. Cumple.

---

## 3. Hallazgos clasificados (con regla de `08` y arreglo concreto)

### Blockers

1. **Blocker · Contradicción matemática y jerga mecánica al usar `Al 100 %` / `Al 69 %` como nombres dentro de la explicación (`real-normal-100.png`, `real-soltar-100.png`, `real-descuento-200.png`)**
   - **Regla de `08`:** Regla 8 (*«Palabras de florista, pocas. Una idea por línea, ninguna línea de ayuda y nada repetido»*) y Paso 0 / `ronda1.md` §0 (*la florista no piensa en factores ni porcentajes*).
   - **Problema:** La explicación interpola el título por defecto `Al 100 %` y `Al 69 %` dentro de la oración (*«Te cuesta $200 y Al 100 % lo multiplica por 2.6»*, *«Al 100 % lo das en $520; Al 69 % le baja 31 %»*). Peor aún: en `real-soltar-100.png`, tras deslizar la regla a `costo × 1.85` (`$370` sobre `$520`, que es **71 %**), el encabezado de la fila **sigue llamándose `Al 69 %`**, enseñándole una cuenta falsa en pleno tutorial. Además, la fila dice arriba `Vendes en $520 · ganas $320` y un renglón abajo repite `lo das en $520 y te quedan $320` con verbos distintos para el mismo número.
   - **Arreglo concreto:**
     1. Usar por defecto nombres de florista (`Normal`, `Mayoreo`, `Promoción`, como en `ronda1.md`) o, si el nombre de la fila coincide con el patrón automático `Al N %`, actualizarlo dinámicamente con el porcentaje real (`Al 71 %`) o no repetirlo como sujeto gramatical en la frase (ej. *«Con el precio base en $520, aquí bajas 31 %: lo das en $360 y te quedan $160. Desliza para cambiarlo»*).
     2. Unificar el vocabulario entre el subtítulo de la fila y la explicación (usar siempre `lo das en` / `te quedan` o `vendes en` / `ganas`, y evitar repetir en la explicación el par de cifras que ya está escrito 8 px arriba cuando no añade operación).

### Majors

2. **Major · Falta `Cambiar` junto a `Con tu ramo «…»` (o se muestra «Con tu ramo» sobre un ramo ficticio no elegible) (`real-normal-100.png`, `real-soltar-100.png`)**
   - **Regla de `08`:** Sección 4, punto 6 (*«Se programa solo lo elegido»* en `ronda1.md` §2 y §6) y Regla 8 (veracidad del dato).
   - **Problema:** `ronda1.md` establece dos estados claros: si tiene ramos con costo, dice `Con tu ramo «Nombre» · te cuesta $X` acompañado de la acción `Cambiar` (48 px) que despliega hasta 5 ramos en línea; si no tiene ramos, dice `Ramo de demostración · te cuesta $X` sin `Cambiar`. Las capturas dicen `Con tu ramo «Ramo ficticio» · te cuesta $200` centrado y **sin `Cambiar`**, dejando sin evidencia el selector en línea elegido en la ronda 3 (y llamando «tu ramo» a un ramo ficticio si solo hay cero o uno).
   - **Arreglo concreto:** Mostrar `Cambiar` (alineado a la derecha, `minHeight: 48`, color `blue`, tipografía `button`) siempre que la florista tenga 2 o más ramos con costo —y capturar ese estado abierto para la evidencia de #380—; cuando no tenga ramos reales, mostrar `Ramo de demostración · te cuesta $200` sin decir `Con tu ramo`.

3. **Major · Un mismo subrayado sin lápiz significa dos cosas opuestas: «renombrar fila» (`Al 69 %`) y «borrar fila» (`Quitar`) (`real-normal-100.png`, `real-soltar-100.png`, `real-descuento-200.png`)**
   - **Regla de `08`:** Regla 6 (*«Un símbolo, un significado. En una pantalla, cada forma dice una sola cosa»*) y Regla 7 (*«Editable es un subrayado fino con el lápiz al final, solo en lo que se cambia seguido»*).
   - **Problema:** En la fila abierta, `Al 100 %` / `Al 69 %` tiene un subrayado de tinta sin ícono de lápiz ni color `clientEditable` (`#7D8A96`), y abajo a la derecha `Quitar` usa el mismo estilo de texto subrayado en tinta (`#2E4A63`).
   - **Arreglo concreto:** En el nombre editable de la fila, aplicar el patrón exacto de la regla 7 (subrayado fino en `clientEditable` `#7D8A96` con el lápiz al final). En `Quitar`, quitar el subrayado y darle tratamiento de acción de texto (`button` 15.5 px peso 700 sin subrayar, en `danger` `#9B2C2C` o `blue` `#4A6D8C` según corresponda, con `minHeight: 48`).

4. **Major · Objetivos táctiles apretados junto a la regla (`Entendido` y `Quitar`) y etiquetas de la regla sin escalar al 200 % (`real-soltar-100.png`, `real-descuento-200.png`)**
   - **Regla de `08`:** Sección 1, Mínimos innegociables (*«objetivo táctil 48, contraste de texto 4.5:1 y de controles 3:1, legible con el texto al 200 %»*).
   - **Problema:**
     - En `real-soltar-100.png`, entre el texto `Queda en $370…` (`y=319`) y la regla (`y=373`) hay solo 54 px para alojar `Entendido` y sus márgenes; y entre la regla (`y=422`) y el borde inferior (`y=477`) hay 55 px para `Quitar`. Si su `Pressable` no tiene `minHeight: 48` real (o si se solapa con el gesto de arrastre de la regla), falla el mínimo de 48 px.
     - En `real-descuento-200.png`, los números de escala de la regla (`1.0`, `1.5`, `2.0`, `2.5`, `y=562..572`, 11 px) y las etiquetas de la barra de pestañas (`y=730..800`, 11 px) **no escalan con el 200 %**, quedando ilegibles para baja visión.
   - **Arreglo concreto:** Garantizar `minHeight: 48` y separación vertical ≥ 8 px respecto al área sensible de la regla tanto en `Entendido` como en `Quitar`; escalar con `fontScale` las marcas numéricas de la regla (mostrando menos marcas al 200 %, p. ej. mínimo, actual y máximo, para que no choquen) y permitir que las etiquetas de pestañas crezcan o verificar su piso de legibilidad en Expo nativo.

5. **Major · Botón lleno en `Ayuda` y divisores fuera de la regla de 4 filas en `Ayuda` y `Precios` (`real-ayuda-100.png`, `real-soltar-100.png`)**
   - **Regla de `08`:** Regla 2 (*«Divisores solo entre 4 filas iguales o más»*), Regla 4 (*«Texto o contorno. Lleno solo en la única acción de una pantalla de utilidad, como la clave»*) y Tabla 3 (*«Botón de contorno a lo ancho: No junto a otro botón»*).
   - **Problema:**
     - Al agregar `Volver a ver` con 2 filas en `Ayuda` (`real-ayuda-100.png`), `Revisar que todo guarde bien` dejó de ser la única acción de la pantalla pero sigue pintado como botón **lleno** `#2E4A63`, y la sublista de solo **2 filas** (`Bienvenida`, `Cómo sale el precio`) tiene **3 divisores**.
     - En `real-soltar-100.png`, `Descartar cambios` aparece encerrado entre dos divisores horizontales (`y=669` y `y=717`) justo debajo del botón de contorno `Guardar precios`.
   - **Arreglo concreto:** En `Ayuda`, cambiar `Revisar que todo guarde bien` a botón de **contorno** (`1.5px solid ink` sobre `cream`) y quitar los 3 divisores de la lista de 2 filas de `Volver a ver` (agrupar con aire y altura de fila ≥ 48 px). En `Precios`, quitar los divisores alrededor de `Descartar cambios` para que quede como acción de texto limpia en `blue` (`#4A6D8C`) de 48 px.

### Minors

6. **Minor · Recorte de 1 px de contenido desplazado bajo `‹ Ajustes` al 200 % (`real-descuento-200.png`)**
   - **Regla de `08`:** Sección 1, Mínimos (*«legible con el texto al 200 %»*) y Regla 2 (limpieza de superficie `cream`).
   - **Problema:** En `real-descuento-200.png`, en `y=56` (`x=27..133`), asoman píxeles grises (`#C4C3CB`) del título o leyenda desplazados por `reveal` debajo de la barra superior `‹ Ajustes`.
   - **Arreglo concreto:** Asegurar `overflow: hidden` y fondo `cream` opaco con `paddingBottom` limpio en la barra fija de `‹ Ajustes` (o ajustar el offset de `scrollToReveal` para que el título desplazado no quede a medio cortar en la costura del header).

7. **Minor · Anillo de foco web negro (`#101010`) sobre la regla graduada (`real-soltar-100.png`)**
   - **Regla de `08`:** Sección 1, Tokens (`ink` `#2E4A63` / `blue` `#4A6D8C`, nunca negro puro `#101010`) y Regla 2 (*«Sin cajas»* salvo foco accesible con token de la casa).
   - **Problema:** Al soltar la regla en Web (`real-soltar-100.png`, `y=373..422`), el navegador dibuja un `outline` rectangular negro `#101010` pegado a las marcas `1.0` y `2.5`. Conservar el foco en la regla es **correcto** (cierra el Blocker 3 de accesibilidad), pero el anillo debe mostrarse con `:focus-visible` y con token `ink` o `blue` y holgura interior.
   - **Arreglo concreto:** Cambiar `outline` en Web a `:focus-visible` (para no pintarlo tras arrastre táctil/ratón, solo con teclado/lector) usando `2px solid #2E4A63` (`ink`) y `border-radius: 6px` con `padding` horizontal para no pisar los trazos extremos.

### Questions

8. **Question · ¿Se implementó o se descartó la línea viva en `Calcular porcentaje` y cómo se comporta `Precios` sin cuenta desde `Ayuda › Cómo sale el precio`?**
   - **Regla de `08`:** Sección 4, punto 6 (*«Se programa solo lo elegido»*).
   - **Duda:** `ronda1.md` promete en §2 (viñetas 5 y 7) tanto la línea viva en `Calcular porcentaje` como la vista de solo lectura sin cuenta abierta desde `Ayuda` (con `Entendido` al tocar la fila y sin marcar el tutorial editable como visto), mientras que §5 Q8 dice que `Calcular porcentaje` no lleva paso propio. Ninguno de esos dos estados viene en las cuatro capturas reales.
   - **Arreglo concreto:** Alinear el texto de `ronda1.md` (§2 vs. §5 Q8) con lo realmente construido y adjuntar las capturas/pruebas de `sin cuenta desde Ayuda` y `selector Cambiar con ≥ 2 ramos` antes de archivar #380.
