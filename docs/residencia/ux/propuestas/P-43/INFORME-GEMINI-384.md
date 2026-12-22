# Crítica externa de diseño y riesgo de datos — P-43 (#374 / #384)

Revisión independiente de solo lectura sobre `prototipo-llevar-a-cuenta.html`, las cinco capturas a `360 × 800` de `P-43`, `08-protocolo-de-diseno.md`, las filas `P-40` y `P-43` de `11-galeria.md` y `openspec/changes/archive/2026-12-22-carry-local-work-to-account/proposal.md`. Todos los ejemplos usan datos ficticios.

---

## 1. ¿A, B o C? ¿Por qué? Alternativa en 3 líneas

**Elección: A (con ajustes de ronda 2 → A′).**

- **Por qué A gana a B:** **B** («solo si la cuenta está vacía») descarta el escenario real más frecuente —una florista o socia que cotizó sin sesión y luego entra a la cuenta activa del taller, que ya tiene catálogo, precios e historial— devolviéndola al callejón sin salida de P-40 (borrar para entrar), además de exigir una consulta previa al Worker antes de vincular.
- **Por qué A gana a C:** **C** («llevarlo siempre sin preguntar y avisar después») inyecta sin consentimiento posibles pruebas o borradores ajenos en una cuenta compartida y **no tiene «Deshacer»** una vez sincronizado; la Regla 9 prefiere deshacer antes que confirmar *solo cuando la acción es reversible*, pero un volcado irreversible a la cuenta del taller exige confirmación explícita.
- **Por qué A no cierra tal como está en la captura real:** la implementación (`p43-real-ventana-360.png`) perdió la pregunta de encabezado del prototipo, encierra 3 acciones + nota en una caja angosta (~264 px) que peligra al crecer el texto o al 200 %, y mezcla en el texto de exclusión lo que sí viaja con lo que se borra.

**Propuesta A′ (en 3 líneas):**
1. Abrir la ventana de decisión a todo el ancho útil de la columna (márgenes de 20 px y `max-height` con desplazamiento interno dentro del viewport visible) con una pregunta explícita arriba (`¿Qué hacer con lo guardado sin cuenta?`) que frene el doble toque reflejo tras «Entrar con mi cuenta».
2. Separar el detalle en dos renglones sin repetir la línea del formulario (Regla 8): `Pasa a tu cuenta: …` y, solo cuando aplique, `No pasa y se borra aquí: Precios y descuentos / Catálogo`; si hay `0` registros transferibles, ocultar «Llevarlo a mi cuenta» y mostrar solo el binario de P-40.
3. Ajustar el verbo principal cuando hay exclusiones (`Llevar lo que sí pasa` o `Llevar cotizaciones y clientas`) para que «Llevarlo» no prometa conservar cambios locales que en realidad se descartarán al cambiar de sesión.

---

## 2. Las cuatro preguntas de `08` sobre las capturas reales

Evaluación sobre `p43-real-ventana-360.png` y `p43-real-dentro-360.png`:

1. **¿Hay huecos muertos o acciones lejos de lo que mueven?**
   - La ventana nace pegada al botón `Entrar con mi cuenta`, sin hueco muerto entre el disparador y sus opciones.
   - **Falla en dos puntos:** (a) el formulario muestra arriba `En este teléfono, sin cuenta: 1 clienta.` y la ventana repite abajo `Hecho sin cuenta: 1 clienta.`, dos líneas diciendo exactamente lo mismo en la misma vista (Regla 8); (b) la ventana usa ~264 px en lugar de los 320 px del botón, dejando ~76 px vacíos a la derecha, partiendo `Borrar de este teléfono y entrar` en dos líneas a 100 % y dejando apenas ~70 px antes de la barra de pestañas con una nota de un solo renglón.
2. **¿Algún patrón está fuera de su alcance?**
   - **Sí, en el límite de la «Ventana de la casa» (`08`, tabla 3):** su alcance es *«Confirmar salir sin guardar o borrar, nacida del control que la abrió»* y excluye *«leer»*. Con tres caminos distintos (migrar a cuenta compartida, cancelar o borrar) más una explicación de pérdida parcial (precios, catálogo, cambios a datos de muestra), la ventana angosta queda exigida más allá de una confirmación binaria simple.
   - Además, hereda la deuda `[Global]` ya registrada en P-40 ronda 2: superficie `paper` con sombra, divisores entre 3 filas (< 4, Regla 2) y verbos de acción inmediata en serif (Regla 3).
3. **¿Algún símbolo significa dos cosas?**
   - No introduce íconos nuevos. En tipografía y color (Reglas 3 y 6), la serif de las tres opciones compite con el papel de «nombre o fila que lleva a otra pantalla», y el contraste jerárquico entre `ink` (`Llevarlo a mi cuenta`) y `blue` (`Seguir sin cuenta`) es sutil frente al rojo `danger` de `Borrar…`.
   - En `p43-real-dentro-360.png`, tanto `Alma Ficticia` como `Rosa Sin Cuenta` llevan la etiqueta `Nueva`, por lo que ese marcador no distingue por sí solo qué acaba de migrar desde el teléfono frente a una clienta reciente de la cuenta.
4. **¿Se siente de la misma familia que Clientes y Precios y descuentos?**
   - `p43-real-dentro-360.png` (`Clientes`) es 100 % de la familia (crema plana, serif en nombres, aire, buscador limpio).
   - `p43-real-ventana-360.png` conserva la familia de P-40 y «Cerrar sesión», pero la tarjeta flotante más angosta que el botón de ancho completo rompe el eje derecho del formulario.

---

## 3. ¿Tres opciones en la ventana son demasiadas? ¿Se entiende que los precios no pasan?

### ¿Tres opciones son demasiadas?
- **Funcional y semánticamente, no sobran:** las tres salidas responden a intenciones reales e incompatibles entre sí:
  1. *«Llevarlo a mi cuenta»*: conservar trabajo real hecho antes de iniciar sesión;
  2. *«Borrar de este teléfono y entrar»*: descartar datos ficticios o de prueba para no ensuciar la cuenta compartida del taller;
  3. *«Seguir sin cuenta»*: frenar y volver a revisar qué era ese cambio de precios o de catálogo antes de perderlo.
- **Espacial y ergonómicamente, sí pesan demasiado en la caja actual:** meter 3 filas táctiles (una ya partida en 2 líneas) más una nota multi-línea en un popover estrecho anclado a mitad de pantalla (`y ≈ 476 px`) compromete el margen inferior en pantallas reales (`100dvh` con barras del navegador) y al 200 %, y coloca una acción **irreversible** (`Llevarlo a mi cuenta`) justo bajo el pulgar que acaba de tocar `Entrar con mi cuenta`. **Excepción crítica:** cuando hay `0` registros transferibles (solo cambios de precios, catálogo o muestra), sí sobra una opción: «Llevarlo a mi cuenta» no debe mostrarse.

### ¿Se entiende que los precios no pasan?
- **No del todo, por cuatro motivos:**
  1. **Confusión con el precio de las cotizaciones:** para una florista, *«Los precios no pasan: tu cuenta conserva los suyos»* (`ronda1-a-360.png`) suena a que sus **2 cotizaciones** llegarán sin precio o recalculadas con otros montos. Debe nombrarse la pantalla/pieza exacta (*«Precios y descuentos»* o *«las reglas de precios y el catálogo»*).
  2. **Contradicción en la misma frase y en el botón:** listar `2 cotizaciones, 1 clienta y 1 cambio de precios`, restar los precios en la oración siguiente y llamar al botón `Llevarlo a mi cuenta` deja ambiguo qué abarca «-lo».
  3. **Omisión visible de Catálogo y de que «no pasa» significa «se borra»:** P-31 invita sin cuenta a tocar *«Empezar uno aquí»* en Catálogo. Si creó ramos o insumos locales, «no pasan» o «se quedó fuera» parece indicar que siguen guardados en algún rincón del teléfono, cuando al entrar **se borran sin respaldo**.
  4. **Falta captura real del caso con exclusiones:** `p43-real-ventana-360.png` solo prueba `1 clienta` (sin precios ni catálogo), por lo que el texto real de exclusión no quedó verificado visualmente en las capturas entregadas.

---

## 4. Revisión de la tabla de riesgo de datos (`proposal.md`)

La tabla cubre bien la suma por UUID, la no fusión automática por nombre y la idempotencia por `opId`, pero **faltan o quedan abiertos estos casos**:

| Área | Caso faltante o incompleto en `proposal.md` | Riesgo real |
|---|---|---|
| **Trabajo apartado previo (`P-13`)** | El teléfono **ya tenía trabajo apartado válido** (no revocado) de `ana@ejemplo.test`; luego se usó sin cuenta y `ana@ejemplo.test` vuelve a entrar eligiendo «Llevarlo». `proposal.md` dice que `planLink` devuelve `first-link` y `carryLocalWork` escribe en el apartado de la cuenta como dispositivo nuevo. | Sobrescribir o huérfanar el apartado anterior de esa misma cuenta o colisionar su `deviceCode` / `folioHighWater`. |
| **Llaves foráneas a catálogo o muestra** | Una cotización o pedido **creado en el teléfono** (sí viaja) apunta a una **clienta de muestra**, a un **ramo/insumo creado localmente** en Catálogo (no viaja) o a un **turno/zona local** (no viaja). | El Worker rechaza la cotización/pedido porque `clientId` / `bouquetId` no existe en la cuenta (ver P-19 m5), y en cascada fallan todos sus pagos. |
| **Permisos y rol (`P-22`)** | Quien entra (`socia@ejemplo.test` en la captura real) **aún espera aprobación** o **no tiene permiso de «Pedidos y pagos»**, pero en el teléfono sin cuenta hay pedidos o pagos locales. | Se borra la base sin cuenta al cambiar de sesión y el Worker rechaza pedidos/pagos con `403`, dejando datos de dinero atrapados. |
| **Folios ya compartidos** | `L0-0001` se renumera a `D3-0001`, pero la florista **ya envió por WhatsApp la tarjeta o el comprobante `L0-0001`** a la clienta antes de iniciar sesión. | Cuando la clienta reclama `L0-0001` en tienda, nadie encuentra ese folio si no se conserva `L0-0001` como alias buscable ni se avisa el cambio; además, todas las operaciones posteriores en cola sobre ese pedido deben reescribir la referencia de forma atómica. |
| **Pagos: anulaciones y cascada** | (a) Sin cuenta se registró un pago equivocado (p. ej. \$5,000), se **anuló** y se capturó \$500; (b) el pedido padre cae «por revisar» por choque en el Worker mientras sus pagos siguen en la cola. | (a) Si las anulaciones (`void`) no viajan en orden causal exacto con su `paymentId`, el pedido llega con cobro inflado; (b) los pagos se rechazan con «tu cuenta no tiene ese pedido» antes de resolver el pedido padre. |
| **Clientas repetidas (`P-05` / `P-28`)** | Mismo **teléfono normalizado** en ambos lados: hoy en MACA **no existe borrar ni unir fichas** (`134-C` pendiente). Además, una venta pagada llevada bajo ficha duplicada suma sello de **Club Florece (`P-28`)** en la copia nueva y no en la tarjeta activa de la clienta. | Duplicado permanente sin herramienta en la app para limpiarlo, aviso ambiguo de teléfono existente en `P-05` y sellos divididos entre dos fichas. |
| **Fotos sin entidad destino** | *«Viajan todas las de la cola: subir una foto de más no daña»*: ¿qué pasa si una foto en cola pertenece a un **ramo local de Catálogo** (que no viaja), a un borrador descartado, o si el rol no puede subir fotos de catálogo? | Si el Worker valida existencia/permiso de la entidad padre al subir el blob, la subida falla en bucle o deja un error permanente de sincronización. |
| **Corte de red entre `linkDevice` y copia local** | El renumerado `L0-0001` → `D3-0001` requiere conocer el nuevo código de dispositivo y su `folioHighWater` (que nacen al vincular en red). Si la app se cierra o pierde red **después** de crear el vínculo remoto pero **antes** de terminar `carryLocalWork`, o si cierra sesión antes del primer `pull`/`push` completo. | Vínculo creado a medias sin los registros renumerados, o reintento que crea un segundo dispositivo en la cuenta. |

---

## 5. Hallazgos clasificados (con regla de `08`)

### Blocker

- **B-1 · Pérdida o rechazo en cascada por apartado previo de la misma cuenta, llaves foráneas a datos que no viajan y permisos de rol (`proposal.md`, Riesgo de datos).**
  - *Regla de `08`:* **Regla 9** (*seguridad en acciones sin vuelta atrás sobre pedidos y dinero*) y **Regla 8** (*el aviso no puede prometer que el trabajo pasa si será rechazado o pisará otro apartado*).
  - *Evidencia:* La propuesta trata el vínculo con `carry` como `first-link` sobre el apartado de la cuenta sin cubrir: (1) cuando esa misma cuenta **ya tenía trabajo apartado válido** en el teléfono (`P-13 C`); (2) cotizaciones/pedidos locales ligados a una clienta de muestra o a ramos/zonas locales que no viajan; (3) cuentas con rol sin permiso de *Pedidos y pagos* o pendientes de aprobación (`P-22`, caso directo de `socia@ejemplo.test`); y (4) fotos en cola de ramos locales que no existen en el servidor.
  - *Cierre esperado:* Verificar y cubrir con prueba unitaria esos cuatro cruces antes de borrar el almacenamiento sin cuenta (p. ej. fusionar o bloquear si ya hay apartado de esa cuenta, desasociar o snapshotear referencias locales/de muestra que no viajan, filtrar blobs huérfanos y bloquear o advertir «Llevarlo» si el rol de la cuenta no puede escribir pedidos/pagos locales).

### Major

- **M-1 · Riesgo alto de desborde vertical con 3 opciones + nota de exclusiones en viewport móvil real (`dvh`) y al 200 %; falta evidencia al 200 % y con exclusiones (`p43-real-ventana-360.png`).**
  - *Regla de `08`:* **Mínimos inquebrantables (§1: *«margen 20, objetivo táctil 48… legible con el texto al 200 %»*)** y **Regla 10** (*«Lo que se abre va encima y se cierra de forma obvia»*).
  - *Evidencia:* En `360 × 800` sin cromo del navegador y con la nota mínima de 1 línea (`Hecho sin cuenta: 1 clienta.`), la ventana ocupa `y ≈ 476–662 px` (a ~70 px de la barra de pestañas). Con una nota de 4–6 líneas (varios conteos + exclusión de precios/catálogo/muestra), en Chrome Android real (`100dvh ≈ 660–690 px`) o al **200 %**, la tercera opción choca con las pestañas o sale del viewport (en P-40 ya ocurría al 200 % con solo 2 opciones).
  - *Cierre esperado:* Dar a la ventana el ancho completo entre márgenes de 20 px, limitar `max-height` al viewport útil con scroll interno (o volteo seguro que no corte por arriba) y adjuntar capturas reales con exclusiones y al 200 %.

- **M-2 · «Los precios no pasan» se confunde con los precios cotizados, omite Catálogo, oculta que lo excluido se borra y ofrece «Llevarlo» incluso si hay `0` registros transferibles (`ronda1-a-360.png`, `p43-real-ventana-360.png`).**
  - *Regla de `08`:* **Regla 8** (*«Palabras de florista, pocas. Una idea por línea… Se explica con un dato»*) y **Regla 1** (*claridad de la tarea*).
  - *Evidencia:* El texto del prototipo lista juntos lo que viaja y lo que no, dice «Los precios no pasan» (ambiguo frente al precio de cada cotización), no aclara que ramos/insumos locales y cambios a precios **se borran al entrar**, y si la florista solo modificó catálogo/precios (`0` clientas/cotizaciones/pedidos), «Llevarlo a mi cuenta» ofrece una acción vacía que en realidad borra todo lo local.
  - *Cierre esperado:* Separar en dos líneas `Pasa a tu cuenta: …` y `No pasa y se borra aquí: Precios y descuentos / Catálogo`, y cuando el conteo transferible sea `0`, no mostrar «Llevarlo a mi cuenta» (usar el diálogo binario de P-40).

- **M-3 · La ventana real perdió la pregunta, repite el conteo visible detrás del velo y deja la acción irreversible en primer lugar bajo el pulgar (`p43-real-ventana-360.png`).**
  - *Regla de `08`:* **Regla 8** (*«nada repetido»*) y **Regla 9** (*confirmar con claridad lo que no se puede deshacer*, criterio M-3 de P-40 ronda 2).
  - *Evidencia:* Se lee `En este teléfono, sin cuenta: 1 clienta.` en el formulario y `Hecho sin cuenta: 1 clienta.` en la ventana, sin pregunta que enmarque la decisión, y con `Llevarlo a mi cuenta` (irreversible en cuenta compartida) en la primera fila táctil bajo `Entrar con mi cuenta`.
  - *Cierre esperado:* Encabezar la ventana con la pregunta corta (o no repetir la fórmula del formulario al separar qué pasa y qué se borra) y asegurar separación visual/foco inicial para evitar un doble toque accidental.

- **M-4 · Folios ya entregados a clientas (`L0-0001`) y anulaciones de pago al migrar (`proposal.md`, filas Pagos y Folios).**
  - *Regla de `08`:* **Regla 8** (*consistencia entre el dato que tiene la clienta y el que muestra la app*) y **Regla 9** (*integridad al mover dinero*).
  - *Evidencia:* Renumerar `L0-0001` al código del dispositivo nuevo rompe la búsqueda cuando la clienta ya recibió la tarjeta o comprobante con `L0-0001`; tampoco se especifica el transporte en orden causal de anulaciones de pago (`voids`) ni la espera de pagos cuando su pedido padre queda «por revisar».
  - *Cierre esperado:* Conservar el folio local original como referencia buscable/visible en el detalle (o informar el folio nuevo al terminar de entrar) y documentar/probar anulaciones de pago y pedidos padre en conflicto.

### Minor

- **m-1 · Desalineación de ancho entre el botón `Entrar con mi cuenta` (320 px) y la ventana flotante (~264 px) (`p43-real-ventana-360.png`).**
  - *Regla de `08`:* **Regla 4** y **§4.2 Pregunta 4** (*eje y familia visual*).
  - *Detalle:* El estrechamiento innecesario deja un hueco asimétrico a la derecha y obliga a envolver `Borrar de este teléfono y entrar` en dos líneas a tamaño normal.

- **m-2 · Falta confirmación breve al aterrizar en la cuenta cuando cambió un folio o algo quedó fuera (`p43-real-dentro-360.png`).**
  - *Regla de `08`:* **Regla 8** (*se explica con un dato*) y **Regla 6** (*`Nueva` no distingue migración de alta reciente*).
  - *Detalle:* Cuando todo pasó íntegro basta con entrar, pero si se descartaron precios/catálogo o se renumeró `L0-0001`, una línea breve con `Entendido` (como la tira de C, solo en ese caso) evita que la florista busque a ciegas lo descartado o el folio anterior.

- **m-3 · Deuda `[Global]` heredada en `ConfirmWindow`: verbos en serif, sombra y divisores entre 3 filas (`p43-real-ventana-360.png`).**
  - *Regla de `08`:* **Regla 2** (*crema plana; divisores solo desde 4 filas*) y **Regla 3** (*sans para verbos que actúan aquí*).
  - *Detalle:* Ya diferida como `[Global]` en P-40 ronda 2; se registra únicamente para mantener consistencia con el contrato visual.

### Question

- **Q-1 · ¿Cómo se resuelve visualmente «Llevarlo a mi cuenta» en la Bienvenida (`P-32`) y en la pestaña «Crear cuenta»?**
  - *Regla de `08`:* **§4.2 / §4.6** (*revisión visual de cada superficie tocada*) y **Regla 8** (*texto verdadero*).
  - *Detalle:* `proposal.md` afirma que *«La bienvenida ofrece «Llevarlo a mi cuenta» bajo su aviso»*, pero no hay captura ni variante en `P-43` de cómo conviven las 3 salidas ahí; y en `Crear cuenta` (cuenta recién creada sin catálogo propio todavía), decir *«tu cuenta conserva los suyos»* resultaría extraño si la florista armó primero sus precios en el teléfono antes de registrarse.
