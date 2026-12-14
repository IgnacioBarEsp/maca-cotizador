# 15 Las nueve leyes de UX, pantalla por pantalla

**TLDR.** MACA cumple bien Jakob (cinco pestañas abajo), Miller (apartar se abre por secciones), Doherty (todo es
local y la foto tiene esqueleto) y el lado estético. Falla sobre todo en dos leyes: el estado que debe destacar
(Von Restorff) y el progreso del pedido (gradiente de meta). Los cinco hallazgos de más impacto sin otro PR van al
final. Ninguno cambia un flujo. Antes de programar, cada arreglo visible pasa por [08](08-protocolo-de-diseno.md) y la
[galería](11-galeria.md). Pedido de Ignacio del 14 dic 2026, a partir de un video corto sobre «9 leyes de UX».
Entra al pulido #349 y al recorrido #353.

- **Base:** las 30 pantallas «antes» del pulido ([índice](propuestas/pulido/antes/INDICE.md)), a 360 y 1280 de
  ancho. También el lote 1 ([`pulido/lote-1/`](propuestas/pulido/lote-1/)), el código de `product/app/src`,
  [10 Flujos](10-flujos.md), [13 Referentes](13-referentes-apps.md) y el recorrido cognitivo externo AG-353 de #353.
  Los números entre paréntesis son los de las capturas.
- **Severidad:** de 0 a 4, como en #353: 0 no es problema, 4 bloquea la tarea.
- **Tipo de arreglo:**
  - **Dato:** un nombre o un dato (regla 0 de 08).
  - **Lote:** entra a un lote de pulido de #349.
  - **Ronda:** pide una ronda de diseño con su P-NN.
- **Ya en curso:**
  - [PR #370](https://github.com/IgnacioBarEsp/maca-cotizador/pull/370): apartar desde la cotización y desde Pedidos.
  - [PR #371](https://github.com/IgnacioBarEsp/maca-cotizador/pull/371): tutoriales.
  - [PR #369](https://github.com/IgnacioBarEsp/maca-cotizador/pull/369) / #357: gestos.
  - #127: el alma de la app (movimiento, celebraciones, sonido).
  - #348: la pantalla ancha.
- **Límite:** las capturas son de la web. La vibración, el sonido y el alcance del pulgar se confirman en el S21.

## Tensión con 08, sin resolver aquí

Hick y Fitts piden un botón principal lleno, abajo. La regla 4 de 08 pide que la acción pese menos que el dato y viva
junto a lo que mueve, nunca sola al fondo después de un hueco. Las dos cosas se concilian así:
- **Pie fijo a lo ancho:** para el siguiente paso de una tarea, como «Empezar a armar» (11) o «Ver la cotización para
  enviar», que el PR #370 lleva al pie. El pie no deja hueco, porque está pegado al borde.
- **Junto a su dato:** el resto de las acciones.

Fitts mide distancia y tamaño, así que «junto a su dato» también lo cumple si el blanco es grande (48 px). No se
reescribe ninguna regla. Si un lote encuentra un caso que no encaja, se anota `[Local]` con su motivo.

## 1. Jakob: funciona como las apps que ya usa

**Ya cumple:**
- Cinco pestañas abajo con icono y nombre (01). Apple recomienda cinco como máximo.
- «‹ Pedidos» arriba para volver (11).
- Compartir con la hoja del sistema (F-05).
- Las listas se buscan por nombre o teléfono (F-10).
- «Deshacer» en la misma línea en lo que se borra, en 27 archivos de código (F-11, F-14, F-18).

**No cumple:**

| Pantalla | Sev | Qué pasa | Arreglo | Tipo | En curso |
|---|---|---|---|---|---|
| Pedidos, filtro (09, 10) | 3 | No hay «Anteriores» ni «Entregados». Toda agenda deja mirar atrás. | Añadir «Anteriores» al filtro del día | Ronda | — |
| Pedidos (08, 27) | 3 | No hay una entrada para apartar. | Fila «Apartar un pedido ›» | Ronda | PR #370 |
| Catálogo vacío (29) | 3 | «Tu catálogo del taller está en tu cuenta», con tres salidas. Parece que pide una cuenta. | Decir qué hay y dar una sola salida principal | Dato + Ronda | — (PR #371 lo descarta para tutorial) |
| Ajustes (19) | 2 | «Precios y descuentos» es la única fila sin `›`. | Poner `›` | Dato · Lote | — |
| Cotizaciones (06), agenda (10) | 2 | El `⌄` queda lejos del título partido; no se reconoce como filtro. | Pegar el `⌄` al título | Lote | — |

## 2. Hick: un botón principal por pantalla

**Ya cumple:**
- Cotizar ofrece tres entradas iguales (01): es la decisión misma, no ruido.
- El detalle del pedido tiene un solo botón lleno, «Empezar a armar» (11).
- La ficha del ramo tiene un solo contorno al pie, «Cotizar a partir de este ramo» (F-11b).
- La carga desde Excel tiene un único botón en el pie (F-11).
- El ⋮ guarda lo raro (P-33).

**No cumple:**

| Pantalla | Sev | Qué pasa | Arreglo | Tipo | En curso |
|---|---|---|---|---|---|
| Editor (03) y cotización pendiente (07) | 4 | No hay una acción principal: «Ver tarjeta» es texto suelto. | El siguiente paso, en contorno a lo ancho en el pie | Ronda | PR #370 |
| Detalle del pedido (11) | 2 | «Anotar pago» (contorno grande) y «Empezar a armar» (lleno) compiten cuando falta cobrar. | El pie dice el siguiente paso según el estado; «Anotar pago» queda junto a «Falta cobrar» como texto | Ronda | — |
| Catálogo vacío (29) | 3 | Hay «+», «Empezar uno aquí» y «Cargar desde Excel» a la vez. | Una principal; el resto, en texto | Ronda | — |
| Ramo especial (05) | 2 | «Seguir» gris no dice a qué sigue. | «Seguir a la cotización» | Dato · Lote | — |

## 3. Fitts: lo principal grande y al alcance del pulgar

**Ya cumple:**
- Las pestañas van abajo (`BottomNav` en `shell/Root.tsx`).
- `Screen` admite un pie fijo, que usan el detalle del pedido, el editor, la ficha del ramo, la del insumo, la
  carga desde Excel, el comprobante y Ramo especial.
- En el PR #370 el pie mide 48 px y se lee con el texto al 200 %.

Según Hoober, solo un tercio de la pantalla se alcanza sin esfuerzo con una mano: la parte de abajo. Arriba contra
abajo importa más que izquierda contra derecha.

**No cumple:**

| Pantalla | Sev | Qué pasa | Arreglo | Tipo | En curso |
|---|---|---|---|---|---|
| Editor (03) | 3 | «Ver la cotización para enviar» es texto pequeño en la esquina. | Pie a lo ancho de 48 px | Ronda | PR #370 |
| Pedidos (08) | 2 | «Venta en tienda» está sola al fondo, después de un hueco (regla 4). | Ponerla junto a la lista | Ronda | 13 Referentes, mejora 3 |
| Clientes, Catálogo (13, 15) | 1 | El «+» va arriba a la derecha, la zona más lejana del pulgar derecho. Es lo usual en iOS. | Dejarlo y medirlo en el S21 | — | — |
| Pantalla ancha (todas) | 2 | Los botones miden unos 1 240 px y los cinco iconos quedan separados unos 250 px. | Ancho máximo | Ronda | #348 |

## 4. Von Restorff: lo importante se distingue

**Ya cumple:**
- Un dorado con significado (regla 5): «$520.00» dorado en «Falta cobrar» (11).
- El precio final es lo más grande del editor (lote 1).
- «Nuevo» marca lo recién cargado (F-11).
- El moño solo corona Ajustes.

**No cumple:**

| Pantalla | Sev | Qué pasa | Arreglo | Tipo | En curso |
|---|---|---|---|---|---|
| Pedidos, Hoy (08) | 3 | La fila muestra «$520.00», sin decir si falta cobrar o ya está pagado ni en qué etapa va. | «Falta $520» o «Pagado» (dorado, regla 5) y la etapa en la fila | Dato · Lote | — |
| Pedidos (08, 27) | 3 | «Resultados de Día de las Madres ›» sale fijo en diciembre y sin pedidos. Parece un filtro activo. | Mostrarla solo en temporada o con pedidos | Dato · Lote | — |
| Cotizar, pendientes (01) | 2 | Todas dicen «Borrador»; no se distinguen las enviadas ni las aceptadas. | Estado por fila y «Aceptada» destacada | Dato · Lote | En parte PR #370 (lista «Aceptadas») |
| Ficha de clienta (14) | 2 | «Todavía no hay cotizaciones enviadas» encima de una cotización. | Decir «1 borrador» | Dato · Lote | — |

## 5. Doherty: responde en menos de 0.4 s

NN/g: hasta 0.1 s la persona siente que lo hizo ella; hasta 1 s no hace falta esqueleto ni indicador; arriba de 10 s
hay que decir cuánto falta.

**Ya cumple:**
- Los datos viven en el teléfono, así que guardar y cambiar de pantalla no espera a la red. En la práctica es un
  estado optimista.
- `ui/Skeleton.tsx` (P-14) muestra un esqueleto para la foto del ramo solo si tarda, quieto primero y pulsando
  después, respetando las animaciones reducidas.
- El tic de selección acompaña al deslizar precios (`selectionTick`).

**No cumple:**

| Pantalla | Sev | Qué pasa | Arreglo | Tipo | En curso |
|---|---|---|---|---|---|
| Ajustes › Precios | 1 | Muestra el texto «Cargando tus precios» a pantalla completa (`SettingsScreen.tsx`). | Medir; si pasa de 0.4 s, esqueleto con la forma de la lista | Lote | — |
| Arranque | 1 | «Abriendo MACA…» y «Cargando tu catálogo…» en texto. | Medir en el S21 con el catálogo real; si pasa de 1 s, esqueleto de Cotizar | Lote | — |
| Cambio de pantalla | 2 | Es instantáneo y seco: no hay movimiento que confirme el toque (D-047). | Transición corta | Ronda | #127 |

## 6. Miller: pocos elementos a la vez; lo largo, en pasos

Miller es un límite de la memoria de trabajo. La forma de cumplirlo es agrupar en bloques con sentido, no contar
hasta siete.

**Ya cumple:**
- Apartar (`OrderWizard.tsx`) es un formulario largo (22 toques en el caso largo) partido en secciones: una abierta a
  la vez y las demás como una fila con su resumen.
- La receta del ramo va plegada.
- Fechas especiales muestra las 3 próximas.
- Cotizar enseña 3 entradas y 2 pendientes (01).

**No cumple:**

| Pantalla | Sev | Qué pasa | Arreglo | Tipo | En curso |
|---|---|---|---|---|---|
| Editor (03, lote 1) | 1 | Precio, «ganas», tres precios de la regla, temporada, receta y «Para» suman unos 8 grupos en una pantalla. Ya están agrupados con aire. | Ninguno ahora; vigilar que no crezca | — | — |
| Precios y descuentos (20) | 2 | «Al 69 %» y «costo × 1.80» se mezclan sin nombre. | Un nombre por regla | Dato | PR #371 (tutorial con un solo paso) |
| Pantalla ancha | 2 | Todo queda en una sola columna estirada. | Dos columnas | Ronda | #348 |

## 7. Gradiente de meta: el progreso que ya empieza avanzado

Kivetz y colegas: una tarjeta de 12 sellos con 2 ya puestos se completa más rápido que una de 10 vacía.

**Ya cumple:**
- El detalle del pedido tiene una barra de tres tramos (Armar, Listo, Entregar).
- «Pagado $0.00 de $520.00» dice cuánto falta.
- El Club Florece muestra 8 d'tallitos con el avance.
- `GoldRibbon` (`OrderKit.tsx`) nunca empieza en cero: arranca en 2.5 %.

**No cumple:**

| Pantalla | Sev | Qué pasa | Arreglo | Tipo | En curso |
|---|---|---|---|---|---|
| Detalle del pedido (11) | 3 | El tramo «Armar» sale lleno aunque el estado dice «Confirmado» y el botón pide «Empezar a armar». La barra no cuenta lo ya hecho (cotizar y apartar). | Un primer tramo «Apartado» ya lleno y «Armar» vacío hasta empezar. Así la barra empieza avanzada y no miente | Dato · Lote | La animación de la barra es de #127; el dato no |
| Club Florece (14) | 1 | La tarjeta empieza en 0 de 8. | Contar el primer pedido como sello. Es una regla de negocio: pregunta para MACA | Dato (MACA decide) | PR #371 (tutorial del Club) |
| Primer uso (26, 29) | 2 | No dice cuánto falta para la primera cotización (catálogo, precios). | Una línea con el dato: «1 de 2: agrega tu primer ramo» | Ronda | — |

## 8. Estética y usabilidad: lo bonito se siente más fácil

Este efecto tapa fallas pequeñas, no las graves. No sustituye a arreglar lo de severidad 3 y 4.

**Ya cumple:**
- Crema plana, dos letras con dos papeles y un dorado con significado (tokens de 08).
- Fotos reales de ramos en las entradas de Cotizar (01).
- Lote 1 del pulido.

**No cumple:**

| Pantalla | Sev | Qué pasa | Arreglo | Tipo | En curso |
|---|---|---|---|---|---|
| Pantalla ancha (03, 07, 16, 18) | 3 | La foto del ramo se estira a 1 240 px y corta las flores. | Proporción fija y dos columnas | Ronda | #348 |
| Campos (04, 18) | 2 | Borde negro crudo y un `✎` de más junto al campo (regla 7). | Un solo estilo de campo | Lote | #353, punto 6 (buscador de un solo estilo) |
| Modo oscuro | 2 | Todavía no existe (índice de capturas). | Día y Oscuro | Ronda | #127 |

## 9. Pico y final: se recuerdan el mejor momento y el final

**Ya cumple:** los momentos fuertes ya tienen tacto y sonido:
- `successHaptic` al enviar la cotización, apartar, cobrar y en la venta en tienda.
- Sonidos de verdad (`liston`, `firma`, `pago`, `pagoCompleto`) elegidos de oído el 9 de diciembre.
- `paymentCue` distingue un pago parcial del pago completo.

**No cumple:**

| Pantalla | Sev | Qué pasa | Arreglo | Tipo | En curso |
|---|---|---|---|---|---|
| Fin de una venta (aceptada, apartada, pagada, entregada) | 2 | No hay una celebración visible, solo vibración y sonido. | Barrido y destello del moño, menos de 1 s | Ronda | #127 |
| Cuenta (23) | 3 | «Al entrar, se reemplaza con lo de la cuenta» va en gris pequeño. Perder lo capturado es el peor final posible y es lo que más se recordaría. | Antes de reemplazar, decir cuántos ramos y pedidos se pierden y ofrecer conservarlos | Ronda | — |
| Pedido entregado (11) | 1 | El último tramo se llena, pero el pedido simplemente sale de la lista. | Un cierre breve, «Entregado» en dorado | Ronda | #127 |

## Los cinco de más impacto sin otro PR

Orden: severidad, luego frecuencia de uso.

1. **Gradiente de meta · detalle del pedido (11) · Sev 3 · Dato, lote.** La barra muestra «Armar» lleno en un pedido
   «Confirmado». Se añade el tramo «Apartado» ya lleno y «Armar» se llena solo al empezar. Así la barra dice la verdad
   y ya empieza avanzada.
2. **Von Restorff · Pedidos, Hoy (08) · Sev 3 · Dato, lote.** Cada fila dice «Falta $520» o «Pagado» (dorado) y su
   etapa, para cobrar sin abrir pedido por pedido.
3. **Jakob y Von Restorff · Pedidos, filtro y cabecera (09, 10, 27) · Sev 3 · Ronda más dato.** Añadir «Anteriores» al
   filtro y mostrar «Resultados de …» solo en temporada o con pedidos.
4. **Pico y final · Cuenta (23) · Sev 3 · Ronda.** Entrar con la cuenta no debe borrar en silencio lo capturado.
   Antes, decir qué se pierde y ofrecer conservarlo.
5. **Hick y Jakob · Catálogo vacío (29, 30) · Sev 3 · Ronda más dato.** Una sola salida principal, sin «está en tu
   cuenta». Insumos vacío también con su botón para crear uno.

Le siguen dos arreglos de dato para el lote siguiente: el `›` de «Precios y descuentos» en Ajustes (19) y «Seguir a la
cotización» en Ramo especial (05).

## Fuentes

En cada fuente se tomó la definición de la ley y, cuando la había, su límite.

- Jakob: <https://lawsofux.com/jakobs-law/>
- Hick: <https://lawsofux.com/hicks-law/>
- Fitts: <https://lawsofux.com/fittss-law/>
- Zona del pulgar (Hoober): <https://www.smashingmagazine.com/2016/09/the-thumb-zone-designing-for-mobile-users/>
- Von Restorff: <https://lawsofux.com/von-restorff-effect/>
- Doherty: <https://lawsofux.com/doherty-threshold/>
- Tiempos de respuesta: <https://www.nngroup.com/articles/response-times-3-important-limits/>
- Esqueletos: <https://www.nngroup.com/articles/skeleton-screens/>
- Miller y agrupar en bloques: <https://lawsofux.com/millers-law/> · <https://lawsofux.com/chunking/>
- Gradiente de meta: <https://lawsofux.com/goal-gradient-effect/>
- Estética y usabilidad: <https://lawsofux.com/aesthetic-usability-effect/>
- Pico y final: <https://www.nngroup.com/articles/peak-end-rule/> · <https://lawsofux.com/peak-end-rule/>
