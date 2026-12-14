# 14 Gestos por plataforma: deslizar, mantener presionado y clic

**TLDR.** Hoy MACA tiene un solo deslizar (quitar un precio en `PriceEditor`) y un solo mantener presionado (editar el
nombre de un precio). Los dos repiten algo que ya se alcanza con un toque visible. La propuesta mantiene esa regla de
[08](08-protocolo-de-diseno.md): **un gesto es siempre un atajo, nunca la única vía.** Cada acción de fila tiene un
botón o un menú «Más» visible; el gesto de cada plataforma solo lo acelera.
1. Android (S21) y iPhone (Safari web): un gesto de atajo por fila, con «Deshacer» en lo destructivo.
2. Computadora: hover, cursor de mano, clic derecho y teclado, sin esconder nada tras el hover.
3. Se prueba en el S21 y en un iPhone real antes de programarse; nada de esto cambia un flujo (issue #357, con #353 y #346).

Es solo investigación y propuesta: no cambia código de producto. Cada punto de la tabla 4 pasa por 08 y la
[galería](11-galeria.md) antes de programarse.

## 1. Inventario de lo que existe (rama `main`, `product/app/src/ui`)

| Dónde | Gesto | Camino visible equivalente | Observación |
|---|---|---|---|
| `PriceEditor.tsx` (fila de precio) | Deslizar a la izquierda (`PanResponder`, más de 55 px) quita el precio | Botón «Quitar» de `PriceRuler.tsx` (`Tap`, etiqueta «Quitar …») | Sin «Deshacer» propio visible en esta fila. **Revisar** |
| `PriceEditor.tsx` | `onLongPress` sobre la fila edita el nombre | Tocar la fila la selecciona y el nombre pasa a ser un campo editable | Mantener presionado es solo atajo; el camino son 2 toques |
| `PriceRuler.tsx`, `FixedPriceScale.tsx` | Arrastrar (`PanResponder`) mueve el valor | Teclado en web (`onKeyDown`); estado anunciado con `AccessibilityInfo` | Gesto de trayecto: 2.5.1 pide alternativa de un solo toque o botones +/- |
| `CatalogScreen.tsx` | Deslizar entre los dos lados (comentarios D-11, R-06) | Pestañas tocables con flechas de teclado (`handleTabKeyDown`) | Bien: el gesto repite las pestañas |
| `kit.tsx` (`Tap`) | Barra espaciadora en `radio`; `onKeyDown` opcional | Es el camino de teclado | Sin `hover` ni cursor de mano declarados en `Tap` (grep de `hover|cursor`: nada) |
| `QuoteShareScreen.tsx`, `QuoteFlow.tsx`, `OrderKit.tsx` | `Escape` cierra hojas, flechas mueven la selección | Botones «Listo» y «Cancelar» | Teclado de escritorio ya parcial |
| «Quitar»/«Borrar» con `TextAction` | Solo toque | Ya son el camino visible: `DeliveryScreen`, `RamoScreen`, `ReferencePhotos`, `InsumoScreen`, `SpecialDateSheet` | Sin gesto: filas sin atajo |
| «Deshacer» | `UndoLine.tsx`, `CatalogScreen` (carga), `ClubFloreceCard`, `DeliveryScreen` | Línea con botón, no un aviso que se va | Es la base para lo destructivo |
| Reducir movimiento | `useReducedMotion` en `kit.tsx`; `PriceEditor` cambia el destello por un fondo fijo | n/a | Ya respetado |

No hay `clic derecho`, `onContextMenu`, `hover` ni `onHoverIn` en `src` (grep del 14 dic 2026).

## 2. Qué dicen las guías

Lo marcado **leído** se leyó en la página (WebFetch o el navegador integrado). Lo que no se pudo leer queda **por confirmar**.

- **WCAG 2.2, 2.5.1 Pointer Gestures (nivel A), leído.** Todo lo que se haga con un gesto de trayecto (deslizar) o de
  varios puntos debe poder hacerse con un solo toque o clic sin trayecto. Se exceptúan los gestos del sistema y los
  esenciales. El teclado solo no cumple esto. Es la base de «el gesto nunca es la única vía».
  <https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html>
- **NN/g, deslizar contextual, leído en resultados de búsqueda.** Pocos usuarios descubren estas acciones; conviene
  limitarlo a lo destructivo, no esconder acciones clave y pedir confirmación o dar «Deshacer».
  <https://www.nngroup.com/articles/contextual-swipe/>
- **Apple HIG, Gestures, leído (navegador integrado, 14 dic 2026).** Dar más de una vía para interactuar (voz, teclado,
  Switch Control): no asumir un gesto concreto. Un gesto personalizado debe ser descubrible, sencillo, distinto de otros
  y **no la única forma de una acción importante**. «Use shortcut gestures to supplement standard gestures, not
  replace them»: el ejemplo es el botón Atrás más el deslizar desde el borde. Evitar choques con los gestos del sistema,
  y indicar cuándo un gesto no está disponible. Sus tablas de gestos son de la página; no trae regla sobre mantener
  presionado en filas. <https://developer.apple.com/design/human-interface-guidelines/gestures>
- **Material 3, Gestures, leído (navegador integrado, 14 dic 2026).** Describe los tipos: toque; mantener presionado
  («acceder a funciones adicionales»; su ejemplo es **seleccionar** un elemento de lista); deslizar (cambiar entre
  vistas o «completar acciones»; su ejemplo es revelar acciones al deslizar un elemento); arrastrar y «recoger y mover»
  para reordenar; atrás predictivo en Android. **La página no dice nada de alternativas visibles ni de 48 dp:** esas dos
  reglas salen de WCAG 2.5.1, 08 y la guía de objetivos táctiles de Material, que no se leyó aquí. En Material,
  mantener presionado selecciona; nuestra regla de «hoja Más» difiere y se decide en la galería.
  <https://m3.material.io/foundations/interaction/gestures>
- **Chrome, deslizar para quitar, leído en resultados.** Empareja cada deslizar con su botón, que es la alternativa
  visible. <https://developer.chrome.com/docs/modern-web-guidance/guides/ui-behaviors/swipe-to-remove.md.txt>
- **MDN `contextmenu`, leído.** Se dispara con clic derecho o con la tecla de menú contextual; `preventDefault()` lo
  suprime; en Firefox, Mayús + clic derecho lo salta. No cubre el mantener presionado táctil.
  <https://developer.mozilla.org/en-US/docs/Web/API/Element/contextmenu_event>
- **MDN `@media (hover)`, leído.** Una pantalla táctil puede no tener hover: lo que dependa de hover necesita un
  estado por defecto utilizable, y el realce se aplica solo con `(hover: hover)`.
  <https://developer.mozilla.org/en-US/docs/Web/CSS/@media/hover>
- **Referentes de [13](13-referentes-apps.md).** Things 3: al deslizar una tarea aparecen sus acciones y la selección
  múltiple, sin ocupar espacio fijo. iA Writer: los gestos de borde repiten lo que también se alcanza con un toque
  visible. El propio 13 propone, para después del piloto, deslizar una fila de pedido para «Anotar pago», solo como
  atajo. **Las notas sobre estas apps salen de sus fichas en 13 (que citan fuentes públicas), no de haberlas usado:** no se abrió ninguna app ni se probó su gesto.

## 3. Reglas propuestas (se suman a 08, no la reemplazan)

1. **Camino visible primero.** Toda acción de fila tiene un botón o una entrada del menú «Más» (⋯) con objetivo de al
   menos 48 px; el gesto es el atajo. Esto es 08 y 2.5.1.
2. **Un solo deslizar por fila y solo hacia un lado.** Izquierda = lo destructivo (quitar o borrar), con «Deshacer» en
   la línea de abajo, no un diálogo. Nada de deslizar para cambiar de sección dentro de una fila (NN/g).
3. **Mantener presionado abre «Más acciones», no ejecuta.** Abre la misma hoja corta que el botón ⋯, con vibración
   corta si la plataforma la da. Excepción actual: `PriceEditor` edita el nombre; se alinea con esta regla al pasar por 08.
4. **Escritorio: nada vive solo en el hover.** El hover solo realza (fondo suave) y pone cursor de mano en lo tocable; se
   aplica con `(hover: hover)`. El clic derecho abre el mismo menú «Más» (`contextmenu`); la tecla de menú y
   `Mayús + F10` también (comportamiento del navegador; por confirmar en Safari). Teclado: Enter abre, `Supr` quita con
   «Deshacer», `Escape` cierra.
5. **Lo destructivo se revierte.** Quitar, borrar, duplicar o cambiar el acceso dicen cómo se deshacen (regla de
   `flow-design`): línea «Deshacer» o confirmación si no se puede revertir (borrar cuenta).
6. **Accesibilidad.** TalkBack y VoiceOver no ejecutan el deslizar: cada fila declara `accessibilityActions` con las
   mismas acciones (Quitar, Editar, Duplicar) además del botón. Con Reducir movimiento, el gesto no anima el recorrido:
   la fila desaparece y la línea «Deshacer» aparece sin desplazamiento. Objetivo de 48 px también para ⋯ y «Deshacer».
7. **Descubrimiento.** Una sola pista, la primera vez que hay una fila con gesto: la fila se desplaza unos 16 px y
   vuelve (solo con movimiento normal), y la ayuda de la app (`HelpScreen`) lo cuenta con la palabra del camino
   visible. Sin tutorial emergente. En escritorio el cursor de mano y el realce son la pista.

## 4. Propuesta por pantalla y acción

Acción visible = lo que existe o debe existir en todas las plataformas. Los gestos son atajos.

| Pantalla (fila) | Acción | Android (S21) | iPhone (Safari web) | Computadora | Camino visible | Señal de descubrimiento |
|---|---|---|---|---|---|---|
| Precios (`PriceEditor`) | Quitar | Deslizar a la izquierda | Deslizar a la izquierda (el gesto de atrás de Safari está en el borde: arrancar a más de 20 px) | Botón «Quitar»; `Supr` con la fila enfocada | «Quitar» del `PriceRuler` | Primera vez: pequeño desplazamiento; Deshacer |
| Precios | Editar nombre | Mantener presionado | Mantener presionado | Doble clic o Enter | Tocar la fila y escribir | Ayuda de la app |
| Precios | Cambiar valor | Arrastrar la regla | Arrastrar | Arrastrar o flechas | Botones − y + (**falta**, por 2.5.1) | Cursor de agarre |
| Insumos (`InsumoScreen`, catálogo) | Editar, duplicar, borrar | Mantener = hoja «Más»; deslizar a la izquierda = Borrar | Igual | Clic derecho = mismo menú; hover muestra ⋯ | Tocar la fila abre la ficha; «Borrar» ya existe en ella | Hover y mano |
| Ramo (`RamoScreen`, líneas) | Quitar línea, duplicar | Deslizar a la izquierda = Quitar | Igual | Hover con ⋯; clic derecho | «Quitar» (`TextAction`) | Mismo |
| Pedidos (`OrdersScreen`, agenda) | Abrir pedido | Toque en la fila (`Tap` «Ver pedido …», una sola acción) | Igual | Clic; hover y mano | La fila misma | Hover y mano |
| Pedido (`OrderDetail`) | Anotar pago | Hoy solo botón «Anotar pago» (atajo de deslizar a la derecha: idea de 13, después del piloto) | Igual | Botón | «Anotar pago» | Primera vez, si se hace |
| Clientes (`ClientList` en `ClientsScreen`) | Abrir ficha | Toque en la fila | Igual | Clic; hover y mano | La fila misma | Hover y mano |
| Ficha de cliente (`ClientRelationships`) | Editar canal o nota | Toque en el campo («Editar canal, …», «Agregar nota»); sin gesto ni acción de quitar | Igual | Clic | El campo mismo | n/a |
| Entregas (`DeliveryScreen`) | Quitar fecha o turno | Deslizar a la izquierda | Igual | Hover con «Quitar» a la vista | «Quitar» ya existe | Línea «Deshacer» |
| Fotos de referencia | Quitar foto | Mantener = Quitar | Igual | Clic derecho | «Quitar foto N» ya existe | Mano |
| Cambiar el acceso de una persona (`PeopleSection`) | Cambiar rol | Solo botón (cuenta: no se esconde) | Igual | Solo botón | «Cambiar acceso» | n/a |
| Borrar mi cuenta | Borrar | Nunca por gesto | Nunca por gesto | Nunca por atajo | Confirmación con contraseña | n/a |

Notas:
- La columna «Computadora» no inventa hover móvil: en teléfono nada depende de él.
- `OrdersScreen` y `ClientsScreen` se abrieron el 14 dic: sus filas solo abren el detalle o la ficha; no tienen duplicar, cambiar fecha ni quitar en la lista, así que no hay gesto que proponer ahí. Las filas del tipo «Anotar pago» quedan para después del piloto del 16 de dic, como dice 13.
- iPhone es web en Safari: el deslizar de borde de Safari (atrás) choca con un deslizar desde el borde; por eso el
  arranque de la fila va fuera de los 20 px del borde. Por confirmar en un iPhone real.

## 5. Evidencia y riesgos para cuando se programe

- **Pruebas:** un recorrido por plataforma con la tabla 4; `src/flows` verde; TalkBack en el S21 (acciones personalizadas)
  y VoiceOver en un iPhone; Reducir movimiento activo; objetivos de 48 px medidos.
- **Riesgos:** el deslizar choca con el desplazamiento vertical y con el gesto de atrás (mitigado con umbral
  `dx > dy × 1,5`, que ya usa `PriceEditor`); el clic derecho en Safari se debe confirmar; `accessibilityActions` en
  web de React Native Web necesita revisión.
- **Reversión:** al ser atajos, quitar uno no quita ninguna capacidad.
- **Fuera de alcance:** dibujar pantallas, elegir variante (va por la galería 11) y cambiar flujos.
