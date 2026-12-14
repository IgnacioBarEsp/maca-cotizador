# Club Florece MACA (#199) · Ronda 1

Prototipo autónomo: [`prototipo-club-florece.html`](prototipo-club-florece.html) (12 marcos a 360 × 800, datos ficticios, tokens de `theme.ts`, cero dependencias externas).

## Paso 0 · Antes de dibujar

- **¿Se arregla con un dato o un nombre?** No. Falta el conteo derivado de compras pagadas ≥ \$500 (sin envío), el bloqueo de fechas de canje (+2 días, laborales, sin semanas de alta demanda) y el registro del pedido de regalo que reinicia el jardín.
- **Modelo mental de las floristas** (carrusel de MACA):
  1. 1 compra pagada de \$500 o más = 1 d’tallito (aunque sea mayor).
  2. 8 d’tallitos completan el jardín; la florista revisa y agenda el d’tallito sorpresa (envío aparte, +2 días, sin días no laborales ni alta demanda).
  3. La app cuenta sola; nunca regala sin que la florista canjee.
- **Flujo:** extiende **F-10 Clientas** (ficha y hoja/acción de canje → pedido en **F-08**) y **F-07 / F-09** (aviso pasivo al cerrar pedido pagado ≥ \$500: 0 toques extra). Vuelta atrás del canje: cancelar el pedido de canje en F-09b devuelve las 8 flores.

---

## Variante A · De la casa: hilera de 8 flores en crema plana y canje en hoja corta

Dónde vive: en la ficha, bajo el listón de conversión, sin caja ni fondo (`cream`). Al cerrar un pedido pagado ≥ \$500, el detalle muestra una línea informativa pasiva («Sumó 1 d’tallito · lleva 4 de 8»). Con 8 de 8, las flores pasan a dorado y «Canjear d’tallito sorpresa» abre una hoja corta (fecha + entrega + nota opcional).

- **Las 4 preguntas de 08:**
  1. *Huecos o acciones lejos:* No. «Canjear d’tallito sorpresa» nace pegado a las 8 flores y solo cuando hay 8 de 8.
  2. *Patrón fuera de alcance:* Ninguno. Hoja corta captura 2–3 datos (fecha, entrega y nota; domicilio si elige envío). Un solo botón de contorno a lo ancho.
  3. *Símbolo con dos significados:* No. Flor llena = compra ≥ \$500 contada; aro punteado = espacio libre; dorado = jardín completo (logro). El moño queda solo en «Clienta de casa».
  4. *Misma familia que Clientes y Precios:* Sí. Crema plana, aire, serif para nombres/cifras y sans para datos.
- **Regla de 08 que rompe:** **Ninguna.**
- **Toques del caso usual:**
  - Sumar sticker al liquidar/entregar pedido ≥ \$500: **0 toques extra** (automático).
  - Ver jardín de una clienta (desde Clientes): **2 toques** (Clientes → clienta).
  - Canjear recolección en tienda (desde ficha abierta): **3 toques** («Canjear d’tallito sorpresa» → escribir fecha → «Apartar d’tallito sorpresa»; *Recoger en tienda* ya viene puesto). Desde cualquier pestaña: **5 toques**. Con envío a domicilio: +3 toques (modo, turno/zona, domicilio).

---

## Variante B · Tarjeta «Jardín secreto» en papel (2 × 4) y canje en pantalla Apartar

Dónde vive: tarjeta `paper` con borde, 8 círculos (2 × 4) y loma suave arriba de Escribir/Llamar/Cotizar. Suma también un bloque en el Comprobante (`paper`) que recibe la clienta. «Canjear en un pedido ›» lleva a la pantalla completa de Apartar (F-06) precargada en \$0.00.

- **Las 4 preguntas de 08:**
  1. *Huecos o acciones lejos:* Empuja Escribir, Llamar y Cotizar hacia abajo en cada visita a la ficha, aunque la clienta vaya en 1 de 8. El canje salta a otra pantalla.
  2. *Patrón fuera de alcance:* Sí: `paper` en 08 es solo para «la tarjeta que recibe la clienta y la barra de pestañas», no para bloques internos de la ficha (en B3 dentro del comprobante sí está en alcance).
  3. *Símbolo con dos significados:* En 8 de 8, una «Clienta de casa» junta dos moños en la misma vista (nivel + tarjeta).
  4. *Misma familia que Clientes y Precios:* Media. Es fiel al carrusel físico de Instagram, pero mete caja y adorno en una pantalla de trabajo.
- **Reglas de 08 que rompe:**
  - **Regla 2 (Crema plana):** mete caja `paper` con borde y loma ilustrada en la ficha. *Por qué:* espejar literalmente la tarjeta física «Jardín secreto MACA» para que la florista compare stickers a golpe de vista.
  - **Regla 5 (Moño nunca adorna pantalla de trabajo):** segundo moño dentro de la tarjeta completa.
- **Toques del caso usual:**
  - Sumar sticker al cerrar pedido ≥ \$500: **0 toques extra** (se refleja solo en ficha y comprobante).
  - Ver jardín: **2 toques**.
  - Canjear recolección (desde ficha abierta): **4 toques** («Canjear en un pedido ›» → fecha → revisar formulario completo → «Confirmar canje»). Desde cualquier pestaña: **6 toques**.

---

## Variante C · Tallo floral continuo y canje desplegado en su lugar

Dónde vive: cifra grande (`bigPrice`, «3 de 8 d’tallitos») y tallo curvo SVG bajo el listón de conversión. Al cerrar Venta en tienda o pago ≥ \$500 muestra vista previa del tallo avanzando. En 8 de 8, «Canjear d’tallito sorpresa ›» despliega los campos ahí mismo en la ficha y ofrece «Deshacer» al guardar.

- **Las 4 preguntas de 08:**
  1. *Huecos o acciones lejos:* Acción pegada al tallo, pero si elige envío a domicilio el bloque en línea crece demasiado dentro de la ficha.
  2. *Patrón fuera de alcance:* Dos trazos de progreso seguidos en la misma ficha (listón recto de conversión + tallo curvo del jardín) compiten entre sí.
  3. *Símbolo con dos significados:* `bigPrice` (32 px) se usa para conteo de stickers en vez de dinero/protagonista único, compitiendo con el nombre de la clienta (32 px).
  4. *Misma familia que Clientes y Precios:* Media-alta en tonos, pero recargada al juntar listón + tallo + formulario en línea.
- **Reglas de 08 que rompe:**
  - **Regla 1 (Un protagonista):** «3 de 8» en `bigPrice` compite con el nombre de la clienta. *Por qué:* priorizar lectura rápida de mostrador.
  - **Regla 9 y 10 (Cada acción en su lugar / Mostrar no mueve el esqueleto):** desplegar 2–4 campos de captura en medio de la ficha empuja notas e historial hacia abajo, cuando 08 manda 2–4 datos a una hoja corta superpuesta.
- **Toques del caso usual:**
  - Sumar sticker: **0 toques extra**.
  - Ver jardín: **2 toques**.
  - Canjear recolección (desde ficha abierta): **3 toques** («Canjear» → fecha → «Guardar pedido de canje»). Desde cualquier pestaña: **5 toques**.

---

## Resumen y recomendación

| Criterio | A · Casa (crema + hoja) | B · Tarjeta papel + Apartar | C · Tallo + en línea |
|---|---|---|---|
| Reglas de 08 rotas | **Ninguna** | 2 y 5 (caja en ficha + doble moño) | 1, 9 y 10 (protagonista + mueve esqueleto) |
| Toques sumar sticker (\$500+) | **0** | **0** | **0** |
| Toques canje usual (en ficha) | **3** | 4 | **3** |
| Escala con envío a domicilio | Hoja o paso limpio a domicilio | Completo (reusa Apartar) | Aprieta la ficha |
| Respeta jerarquía de la ficha | Sí (Escribir/Llamar/Cotizar arriba) | No (los empuja abajo) | Compite con el nombre |

### Recomendación: **Variante A** (con un préstamo opcional de B3)

1. **Cero ruido en la tarea diaria:** mantiene intacta la parte alta de la ficha aprobada en 134-A y P-05 (nombre, nivel, canal, teléfono y Escribir/Llamar/Cotizar) y coloca las 8 flores justo debajo del listón de conversión, sobre crema plana (regla 2).
2. **Un solo momento dorado (regla 5):** de 0 a 7 flores usa tinta; solo en 8 de 8 florece en dorado y aparece el botón de contorno «Canjear d’tallito sorpresa», sin duplicar el moño de «Clienta de casa».
3. **Canje rápido y en su lugar (reglas 9 y 10):** la hoja corta resuelve el caso usual (recolección en tienda, +2 días, día laboral fuera de alta demanda) en **3 toques** sin mover el esqueleto de la ficha; si la clienta pide envío a domicilio, la hoja o el salto a los campos de envío de F-06 cobra el envío normal sin regalar nada sola.
4. **Préstamo sugerido para Ronda 2:** tomar de **B3** la línea de avance en el **Comprobante** (`paper` sí está en su alcance ahí, tabla 3 de 08), para que la clienta que compra en línea vea sus d’tallitos sin mandar mensajes aparte.

## Ronda 2

Elegida por delegación tras crítica OC-199C: **Variante A2** en [`prototipo-club-florece.html`](prototipo-club-florece.html#variante-a2) (A con la cuadrícula 2 × 4 de B sobre crema plana, sin papel, borde ni loma; 0 reglas de 08 rotas).
- `[Local]` **200 % a 320 px y regla 3:** cabecera apilada en `em`, cifra «3 de 8» en serif y 8 aros de 48 px en 2 × 4 sin desborde.
- `[Local]` **Base visible:** 1 por pedido de \$500 o más sin envío al quedar pagado completo; estados «faltan \$200» (sin envío o por liquidar) y «menor a \$500».
- `[Local]` **Sin doble canje (Blocker):** el canje crea línea «D'tallito sorpresa» en cortesía (\$0.00), bloquea alta demanda/no laborales (B4) y pasa el botón a «D'tallito apartado · ver pedido».
- `[Local]` **Cancelaciones:** cancelar el regalo devuelve los 8 d'tallitos; cancelar un pedido pagado baja uno, retira el canje y avisa «se quitó 1 d'tallito».
- `[Local]` **Ajuste y mínimos:** estado «No cuenta» por pedido con motivo («ya se dio sticker en tarjeta física») y «Volver a contar»; todo lo tocable ≥ 48 px.

## Ronda 3

Alineada con la crítica externa OC-199R2C y el dominio fusionado (`product/shared/src/domain/club-florece.ts`, #309): **Variante A3** en [`prototipo-club-florece.html`](prototipo-club-florece.html#variante-a3), conservando A2, A, B y C (0 reglas de 08 rotas). Capturas a 360 × 800 al 100 % ([ficha](club-florece-ronda3-ficha.png), [pedido](club-florece-ronda3-pedido.png), [8 de 8](club-florece-ronda3-completo.png), [hoja](club-florece-ronda3-hoja.png), [deshacer](club-florece-ronda3-deshacer.png), [debe 1](club-florece-ronda3-debe.png)) y al 200 % ([ficha](club-florece-ronda3-ficha-200.png), [hoja](club-florece-ronda3-hoja-200.png), [deshacer](club-florece-ronda3-deshacer-200.png), [debe 1](club-florece-ronda3-debe-200.png)).
- `[Local]` **Base exacta del dominio (Major 1):** una flor cuenta solo si el pedido está **entregado y pagado completo**, con \$500 o más sin envío (`flowerVerdict`); la copia lo dice literal en ficha, detalle e historial.
- `[Local]` **Cancelar después del canje (Major 2):** el regalo no se retira; el pedido cancelado sale del conteo y la siguiente tarjeta muestra «0 de 8 d'tallitos · debe 1 d'tallito» (`owed = 1`, faltan 9 para otro regalo).
- `[Local]` **«Deshacer» de 48 px poscanje (Major 3):** justo después de canjear abre la tarjeta siguiente en 0 de 8 y ofrece «Deshacer» (≥ 48 px), solo para la última tarjeta activa y nunca cuando el regalo ya fue entregado (`planUndoRedemption`).
- `[Local]` **Sin «No cuenta» manual (Major 4):** se retira la marca manual por pedido; ficha y pedido muestran el motivo calculado (`aún no se entrega`, `faltan $200.00 por pagar`, `menos de $500 sin envío`, `fuera de las fechas del Club`), y la tarjeta física se revisa al canjear.
- `[Local]` **Fechas y sincronización (Minor):** todas las fechas caen dentro del Club en 2026 (`hasta el 31 de diciembre de 2026`, bloqueo de domingo `20 de diciembre`, sin años futuros) y la ficha aclara que «el canje se confirma al sincronizar» (`resolveRedemptionRace`).
- **Revisión visual (4 preguntas y mínimos):** sin huecos ni acciones lejos; patrones dentro de alcance; cada símbolo con un solo significado; misma familia de Clientes en crema plana; 0 violaciones de objetivo ≥ 48 px ni de desborde horizontal al 100 % y al 200 %.

### Elección de la ronda 3 (P-28)

Elegida por delegación (Orquestador, 14 de diciembre), tras la crítica OC-199R2C y la revisión de diseño de A3: **A3 con cambios**. Resuelve los 4 Major de la ronda 2 contra `club-florece.ts`:
- **Base:** ficha, pedido e historial dicen «entregado y pagado completo, de \$500 o más sin envío», como `flowerVerdict`; el motivo que se muestra es el primero que falla en su orden (no entregado, menos de \$500, falta pago, fuera de fechas).
- **Cancelar después del canje:** «0 de 8 · debe 1 d'tallito» y «faltan 9 para otro regalo» coinciden con `owed = 1` (7 ganadas − 8 canjeadas); el regalo entregado se conserva.
- **«Deshacer»:** 48 px en texto `blue`, junto a la tarjeta canjeada, y ausente cuando el regalo ya se entregó (`regalo_entregado`).
- **Motivos calculados:** sin «No cuenta» manual; la tarjeta física se revisa al canjear.

Por qué A3 y no las otras: A2 contradice el dominio en los 4 Major; A, B y C ya perdieron en la ronda 1 (B rompe las reglas 2 y 5; C, las reglas 1, 9 y 10). Mínimos: objetivos de 48 px, texto al 200 % sin cortes, contraste de texto ≥ 4.5:1 y una sola acción protagonista por marco.

Cambios pequeños que se aplican al programar (`[Local]`):
1. **Fecha de la casa:** «hasta el 31 de diciembre», sin «de 2026», porque es el año actual.
2. **A3.6, una acción por lugar (reglas 4 y 8):** se quita el botón de contorno «D'tallito apartado · ver pedido» bajo la tarjeta 2. Pertenece a la tarjeta 1 y repite la fila «D'tallito sorpresa» del historial, que ya abre el pedido.
3. **A3.6, aviso del canje (reglas 2 y 8):** se agrupa con aire, sin divisores arriba y abajo. Se quita la línea de ayuda «El canje se confirma al sincronizar · solo deshace…»: la regla vive en el dominio y «Deshacer» desaparece cuando no aplica. Lo mismo con «el canje se confirma al sincronizar» de A3.4.
4. **«Deshacer» con el estado del regalo desconocido:** tampoco se muestra (`regalo_desconocido`), igual que con el regalo entregado o si no es la última tarjeta.
5. **A3.3, sin repetir:** «Aún no cuenta · falta entregarlo» y debajo «Suma 1 d'tallito al entregarse».
6. **Aros vacíos:** el trazo punteado sube a `clientEditable` (#7D8A96, unos 3.3:1), porque al 200 % casi no se ve. La cifra «3 de 8» sigue diciendo el estado.
7. **Un solo dorado:** las flores de 0 a 7 van en tinta, con el centro en crema y sin dorado. El dorado queda para 8 de 8 (regla 5).

Sin resolver (Question): la fecha del regalo cambia entre A3.6 (17 de diciembre) y A3.7 (16 de diciembre, entregado). Son escenas distintas y no cambian la elección. El marco «A3 · Sumar sticker» de la variante A de la ronda 1 comparte nombre con la variante A3: al programar se cita como «A.3».
