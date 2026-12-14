# Crítica externa de diseño · P-42 (#348 / #383) y ventana al 200 % (#381)

Revisión externa en modo de solo lectura sobre los artefactos autorizados de `docs/residencia/ux/propuestas/P-42/`.

---

## 1. Elección de variante (A vs. B vs. C)

1. **A es la mejor elección para esta ronda** (dejando C únicamente como evolución posterior para las vistas de lista cuando se diseñe su panel propio).
2. **B se descarta**: conservar una barra inferior móvil a `1280 × 800` contradice Apple HIG, Material 3 y las leyes de Jakob y Fitts en escritorio (recorrido excesivo del puntero y mirada arriba a la izquierda).
3. **C es prematura hoy**: su barra dorada de fila activa en `Pedidos` colisiona semánticamente con `"Pagado"` en dorado, rompe la cinta de pie del detalle y descompensa el ritmo frente a vistas de una sola columna (`Cotizar`, `Ajustes`).
4. **Apple HIG** (Sidebar), **Material 3** (Navigation Rail / Drawer compacto) y apps premiadas de lectura enfocada (**iA Writer**, **Things 3**, **Mela**) trasladan primero la navegación al lateral izquierdo manteniendo una columna contenida (`~680–760 px`).
5. **A** corrige de inmediato el defecto real en pantalla ancha sin alterar flujos ni inventar patrones a medias, dejando listo el riel que C reutilizará cuando se resuelva maestro-detalle.

---

## 2. Hallazgos sobre la variante A y arreglos concretos

### [Blocker] Colisión del riel con la columna de 720 px entre 1024 y 1160 px
- **Evidencia**: En `p42-real-cotizar-1280.png` y `p42-real-pedidos-1280.png`, la columna de `720 px` se centra respecto al ancho total de la ventana (`(1280 − 720) / 2 = 280 px` libres por lado) y el riel flota dentro de ese margen izquierdo ocupando desde `x ≈ 60 px` hasta `x ≈ 185–205 px` (más ancho que en `ronda1-a-1280.png` por la incorporación de íconos). Entre `1024 px` y `1160 px`, el margen izquierdo disponible cae a `152–220 px` (`(1024 − 720) / 2 = 152 px`): el riel invade la columna central o se pega a su texto sin calle de separación.
- **Arreglo concreto**: Reemplazar el centrado sobre `100vw` con riel flotante en el margen por una rejilla de tres pistas desde `1024 px`:
  `grid-template-columns: minmax(208px, 1fr) minmax(0, 720px) minmax(24px, 1fr);`
  Donde los `208 px` mínimos de la pista izquierda corresponden a `16 px` de margen exterior + `168 px` de riel + `24 px` de calle mínima (`gutter`). A partir de `1160 px` (`1fr ≥ 220 px`), la columna de `720 px` queda **exactamente centrada** en el viewport (paridad total con P-36); entre `1024` y `1159 px`, la pista izquierda sostiene sus `208 px` y desplaza suavemente la columna unos píxeles a la derecha sin solaparse jamás.

### [Major] Desalineación vertical entre el primer ítem del riel y el título (`H1`)
- **Evidencia**: Como el riel no tiene fondo propio ni línea divisoria vertical (comparte el lienzo crema con la página), la alineación horizontal superior es el único anclaje estructural entre riel y contenido. Tanto en `ronda1-a-1280.png` como en `p42-real-cotizar-1280.png` (`¿Qué cotizamos hoy?`) y `p42-real-pedidos-1280.png` (`Hoy`), `Cotizar` arranca `~16–22 px` por debajo de la línea superior de mayúsculas (`cap-height`) del `H1`, produciendo un escalón visual que hace ver el riel descolgado.
- **Arreglo concreto**: Alinear el borde superior óptico (`cap-height` / centro del ícono) de `Cotizar` exactamente con el `cap-height` del `H1` de la columna principal (p. ej., si el `H1` inicia a `32 px` del borde superior y cada fila del riel mide `44 px` de alto con `12 px` de relleno superior interno, aplicar `padding-top: 20px` al contenedor del riel). Mantener además `position: sticky; top: 0; align-self: start` para que el riel permanezca visible al recorrer listas largas.

### [Major] Ancho del riel indefinido, margen izquierdo muerto y caja clicable corta
- **Evidencia**: A `1280 px` quedan `~60 px` vacíos a la izquierda del riel, pero las pestañas no muestran una caja interactiva de ancho uniforme para ratón (`:hover` / `:focus-visible`). Frente al Sidebar de Apple (`200–240 px`) o al Rail apilado de Material 3 (`80 px`), MACA solo tiene cinco rótulos de una palabra (máximo 8 caracteres, sin jerarquía anidada): `240 px` sobraría y `80 px` forzaría rótulos apilados pequeños de teléfono.
- **Arreglo concreto**: Fijar el ancho del riel en **`168–180 px`** (con `16–24 px` de margen izquierdo y `24–32 px` de calle mínima hacia la columna). Hacer que cada pestaña ocupe el **100 % del ancho del riel (`168–180 × 44 px`)** como superficie clicable (`padding-inline: 12px`, `gap: 10px` entre ícono de `20 px` y rótulo, `border-radius: 8px`, `4px` de separación vertical entre filas) con estado `:hover` sutil (`rgba(tinta, 0.04)`).

### [Major] Marca de la pestaña elegida con bajo peso periférico y roce visual con el ícono
- **Evidencia**: En teléfono (`p42-real-cotizar-360.png`), el trazo horizontal de tinta se ancla al borde físico de una barra blanca separada del lienzo. Al girarlo 90° sobre el fondo crema abierto en `p42-real-cotizar-1280.png` y `p42-real-pedidos-1280.png`, aparecen dos problemas que el prototipo sin íconos (`ronda1-a-1280.png`) no mostraba:
  1. La barrita vertical (`~2.5 × 24 px`) compite en altura y grosor con el borde izquierdo del ícono de línea contiguo (`| 📄 Cotizar`, `| 📅 Pedidos`), generando tartamudeo gráfico.
  2. Desde la visión periférica (mirando la columna de `720 px`), una línea aislada de `2.5 px` sin superficie de fila apenas destaca la sección activa.
- **Arreglo concreto**: Sin introducir dorado (reservado a estados como `"Pagado"`), dar a la fila activa completa (`168–180 × 44 px`, `border-radius: 8px`) un **baño muy leve de tinta (`rgba(tinta, 0.06–0.08)`)**, anclar la barra vertical de `3 px` (`height: 24–28 px`) al borde izquierdo de esa fila dejando `12–14 px` de aire hasta el ícono, asegurar `font-weight: 600` en tinta plena para el rótulo activo y diferenciar el ícono activo (trazo pleno o relleno suave) frente al gris secundario de las pestañas inactivas.

### [Minor] Deriva entre el prototipo de ronda 1 y la implementación real (íconos)
- **Evidencia**: `ronda1-a-1280.png` probó un riel solo tipográfico con barra alta (`~56 px`), mientras que la app real (`p42-real-*-1280.png`) renderiza ícono + texto y barra corta (`~24 px`), añadiendo `~30 px` de ancho efectivo al riel.
- **Arreglo concreto**: Conservar los íconos de la app real (aceleran el escaneo y mantienen paridad con `360 px`), pero actualizar la documentación/prototipo de A con ese ancho real (`168–180 px`) como base de la prueba entre `1024` y `1160 px`.

### [Question] Orden de tabulación (`Tab`) y semántica `<nav>` desde 1024 px
- **Duda**: En navegadores de pestañas de React Native / Expo Web, la barra inferior suele renderizarse en el DOM *después* de la vista activa. Si a `≥ 1024 px` solo se reubica visualmente mediante estilos, el teclado recorrerá todo `<main>` antes de alcanzar el riel superior izquierdo (incumpliendo WCAG 2.4.3 Focus Order).
- **Arreglo concreto**: Confirmar que desde `1024 px` el contenedor `<nav aria-label="Principal">` anteceda a `<main>` en el orden de foco del DOM y muestre anillo `:focus-visible` de `2 px` en tinta.

---

## 3. Ventana de confirmación con texto al 200 % (`p381-ventana-360-200.png`, #381)

### ¿Se lee bien al 200 %?
**Sí dentro de la tarjeta, pero con defectos importantes de ancho y aislamiento respecto al fondo:**
- **Lo que cumple**: Ningún texto de la ventana se corta ni se monta. El mensaje (`"Lo de este teléfono no pasa a tu cuenta: 1 clienta."`) y las dos opciones (`"Seguir sin cuenta"` en tinta y `"Borrar de este teléfono y entrar"` en rojo destructivo) envuelven completas dentro de los `360 × 800 px` con buen contraste e interlineado.
- **[Major] Ancho estrecho y asimétrico (`~264 px` pegado a `x = 20 px`) que provoca ruido de fondo**: Al dejar `~76 px` descubiertos a la derecha sobre un velo (`scrim`) muy claro, el formulario inferior se cuela en la lectura — `"test"` queda alineado exactamente en la misma línea base que `"clienta."` (`"clienta.   test"`), mientras `"Crear"` y `"cuenta"` asoman pegados a los bordes superior e inferior. Además, desperdiciar `64 px` de ancho disponible fuerza líneas de 2–3 palabras (10 líneas totales) e infla la altura de la tarjeta.
  - **Arreglo**: Darle ancho simétrico de diálogo móvil centrado (`left: 16px; right: 16px`, `width: calc(100% - 32px)` = `328 px` en vista de `360 px`, `max-width: 360px`) y oscurecer el velo a `rgba(0, 0, 0, 0.40–0.45)`. Con esos `64 px` extra el texto gana respiración horizontal, ahorra 1–2 líneas de altura y desaparece el choque visual con `"test"`.
- **[Minor] Separación insuficiente entre el aviso y la primera acción**: Existe filete divisor entre `"Seguir sin cuenta"` y `"Borrar de este teléfono y entrar"`, pero no entre `"clienta."` y `"Seguir sin cuenta"`, dejando la primera acción demasiado pegada al cuerpo del mensaje.
  - **Arreglo**: Añadir un filete divisor superior de `1 px` encima de `"Seguir sin cuenta"` (o ampliar la separación vertical previa al bloque de acciones a `20–24 px`).
- **[Minor, en la pantalla de fondo]** El control segmentado `Iniciar` / `Crear` bajo el velo recorta las letras verticalmente al 200 % por altura fija; conviene cambiarlo a `min-height` con `padding-block` fluido.

### ¿Tapar su control al subir para caber es aceptable?
**Sí, es completamente aceptable — y correcto por accesibilidad — siempre que la ventana adopte geometría y comportamiento de diálogo modal de confirmación.**
- **Justificación**:
  1. Se trata de una confirmación destructiva bloqueante (decidir qué ocurre con `1 clienta` local antes de entrar), no de un popover contextual de edición en vivo: una vez pulsado el botón, la usuaria no necesita ver el control disparador para tomar la decisión.
  2. **WCAG 1.4.4 (Resize Text 200 %)** y **1.4.10 (Reflow)** priorizan que el mensaje completo y ambas acciones quepan sin recorte dentro del viewport. **WCAG 2.4.11 (Focus Not Obscured)** tampoco se vulnera porque el foco activo debe trasladarse y atraparse *dentro* de la ventana de confirmación (devolviéndolo al control original si elige `"Seguir sin cuenta"`).
  3. Tanto **Apple HIG** (las alertas y confirmaciones en ancho compacto se centran sobre un velo tapando la interfaz subyacente, en vez de mantener anclaje tipo popover) como **Material 3** (Confirmation Dialog centrado sobre scrim) cubren el control que las invocó en pantallas de `360 px`.
- **Condición visual**: Hoy tapar el control se percibe como accidente únicamente porque la tarjeta conserva el ancho angosto (`~264 px`) y la alineación izquierda de un menú anclado, cortando por la mitad `"Iniciar"` arriba y `"cuenta"` abajo. Al centrarla a `calc(100% - 32px)` sobre un velo de `0.40–0.45` (con `max-height: calc(100dvh - 32px)` y `overflow-y: auto` como red de seguridad para pantallas de `320 × 560`), cubrir el control disparador se lee como un diálogo modal intencional y limpio.
