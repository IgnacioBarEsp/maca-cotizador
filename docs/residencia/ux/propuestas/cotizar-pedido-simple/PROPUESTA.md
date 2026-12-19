# Cotizar y pedido más simples · rondas 1 y 2

Issue [#596](https://github.com/IgnacioBarEsp/maca-cotizador/issues/596), 18 y 19 de diciembre de 2026. Es un cambio
estructural de [08](../../08-protocolo-de-diseno.md): mueve datos y acciones, quita un estado y cambia el flujo de
[F-01, F-02, F-05, F-06 y F-08](../../10-flujos.md). La ronda 1 trajo tres variantes; Ignacio eligió el 19 de diciembre y
la [ronda 2](#ronda-2-19-de-diciembre) las junta en una sola dirección.

## Ronda 2 (19 de diciembre)

**TLDR.**
- Un solo prototipo, [`prototipo-r2.html`](prototipo-r2.html): **B en Cotización y C en Pedido**, con la hoja «¿Para
  quién es?» al apartar. Se navega con clics de verdad, en Día y Noche, en teléfono y escritorio.
- Una regla junta las dos: **el lleno avanza la etapa** y **la acción de una pieza vive junto a ella**.
- El modo Día usa los valores de Día de v1.17 por rol. Todos los pares pasan AA en los dos modos.
- Ningún control mide menos de 48 y nada desborda a 360, ni con el texto al 200 %. El flujo pasa 56 comprobaciones.
- Toques: cotizar hasta apartar sigue en 13 y 1 campo (hoy 15 y 2). Del pedido apartado a entregado baja de 6 a 4.

### Qué eligió Ignacio

Lo dijo en [#596](https://github.com/IgnacioBarEsp/maca-cotizador/issues/596) el 19 de diciembre:
- **B en Cotización:** pensada para el teléfono. La tarjeta es una fila que abre una hoja y, en escritorio, queda fija al
  lado.
- **C en Pedido:** un solo botón lleno con el siguiente paso, y «Cancelar pedido» en el ⋮.
- **Al apartar,** la hoja «¿Para quién es?». «Cliente nuevo» abre el mismo formulario de Clientes y «Cliente existente»,
  la lista.
- Las capturas sueltas lo confundieron y el prototipo HTML le sirvió más. Pidió modo Día para comparar. Si la dirección
  le convence, se rediseña la app pantalla por pantalla.

### Cómo verlo

- **Prototipo:** [`prototipo-r2.html`](prototipo-r2.html), un solo archivo. Trae incrustadas sus letras, Libre Caslon
  Text y Plus Jakarta Sans (OFL 1.1). Los datos son 100 % ficticios y el ramo es una ilustración SVG.
- **Barra de arriba** (no es parte de la app):
  - **Pantalla:** Cotización · Hoja «¿Para quién es?» · Cliente nuevo · Cliente existente · Pedido recién apartado ·
    Pedido en preparación.
  - **Modo:** Día · Noche. **Dispositivo:** Teléfono (360 × 800) · Escritorio (1280 × 800). **Texto:** 100 % · 200 %.
  - Queda en la URL: `?p=cotizacion|para|nuevo|existente|apartado|preparacion&m=dia|noche&d=telefono|escritorio&t=200`.
  - Modo, texto y dispositivo cambian sin perder lo que ya se tocó. Al avanzar con clics, la barra marca la pantalla.
- **Marco:** la app corre en un marco del tamaño real. Si no cabe, se ve a escala y lo dice abajo. En un teléfono
  ocupa todo el ancho.
- **Capturas:** 16, en el orden del flujo, en [`capturas-r2/`](capturas-r2/). Cotización, la hoja de la tarjeta, las
  dos ramas de «¿Para quién es?», el pedido, «Anotar pago» y «Cancelar pedido», en teléfono y escritorio, Día y Noche.

### Una sola dirección

Dos reglas juntan B y C:
1. **El lleno avanza la etapa.** En Cotización es «Apartar pedido», que vuelve pedido la cotización. En Pedido es el
   paso que sigue: «Empezar a preparar», «Marcar listo», «Cobrar $… y entregar» o «Confirmar recolección». Hay uno solo a
   la vista (regla 4, P-51).
2. **La acción de una pieza vive junto a ella** (regla 4).
   - «Compartir cotización» va bajo la tarjeta, «Anotar pago» en Pagos y «Editar entrega» en Entrega.
   - Lo raro va en el ⋮ (P-33): guardar como ramo, copiar, descargar, corregir estado y cancelar.

Así se atiende el Major de B en la ronda 1 sin tocar el pie que eligió Ignacio. El lleno de la primera visita sigue
siendo «Apartar pedido», pero compartir queda en la tarjeta que comparte, justo arriba del pie. Queda una Question
abajo, por si prefiere el pie de C.

### Qué cambió y por qué

**Cotización**
- **Escritorio:** las cuatro opciones de la tarjeta van a su lado, sin hoja y sin «Ajustar tarjeta». Hay espacio y se
  ve el cambio en vivo (regla 9). A 1280 × 800, la tarjeta, sus opciones y «Compartir cotización» se ven sobre el pie.
- **Teléfono:** la hoja de la tarjeta lleva su lleno fijo abajo, para que «Compartir» no quede bajo el pliegue. El pie
  cabe en un renglón a 360: sus dos botones van sin ícono.
- **Estado:** «Borrador»; «Compartida · 19 de diciembre», con palomita en `sage` (hecho); o «Con cambios sin compartir»,
  en ocre (falta). Después de compartir, el secundario dice «Compartir otra vez».
- **⋮:**
  - «Guardar como ramo nuevo» abre una hoja corta con el nombre puesto.
  - «Copiar mensaje» copia el texto para WhatsApp.
  - «Descargar tarjeta» avisa que se descargó.
  - «Descartar cotización» no se dibujó: no cambia en este issue.
- **Detalles:** sin círculo en los íconos de sección (el Minor de la regla 2). Quitar una flor ofrece «Deshacer».

**«¿Para quién es?»**
- «Cliente nuevo» y «Cliente existente» reemplazan la hoja; no se apilan (hoja corta: «nunca una sobre otra»).
  - Traen «Atrás» para volver a elegir.
  - «Cerrar», Escape o el velo cierran todo, y el foco vuelve a «Apartar pedido».
- **El formulario** es el de Clientes (`ClientForm117`): teléfono, nombre, canal y notas internas.
  - Cada error va junto a su campo.
  - Un teléfono repetido avisa «Este número ya está en Clientes» y ofrece «Usar ficha de …».
- **La lista** busca por nombre o teléfono. Sin resultados lo dice, y «Nuevo cliente» abre el formulario con lo buscado.
- **Al elegir o guardar** se aparta el pedido con su clienta, con «Deshacer». El prototipo salta las preguntas de
  Apartar (día, entrega y anticipo, P-103), que este issue no cambia: el pedido sale con valores de ejemplo.

**Pedido**
- **Estado con glifo y palabra** (08 §5, P-53): un círculo que se llena por cuartos y «Apartado · paso 1 de 4».
  - Sustituye la barra «1 de 5» de v1.17. En la ronda 1 esa barra contaba 5 pasos con solo 4 estados.
  - Recoger en tienda tiene 4 pasos; a domicilio, 5, con «En camino».
- **Un lleno, siempre el paso siguiente,** y cada avance ofrece «Deshacer».
  - En «Listo», si queda saldo, el lleno dice «Cobrar $… y entregar». Abre «Anotar pago» con «Todo lo que resta» puesto,
    y su lleno dice «Guardar pago y entregar».
  - Entregado o cancelado, el pie solo lo dice.
  - En escritorio el lleno va a la derecha, con 18 rem, y no a lo ancho de 1000.
- **«Anotar pago»** es una hoja corta.
  - Sus filas con check de tinta son anticipo 50 %, todo lo que resta u otro importe. Debajo va la forma de pago.
  - Un importe fuera de rango se dice junto al campo.
  - Guardar ofrece «Deshacer» y el pago entra al historial plegado.
- **«Sin anticipo»** va en ocre bajo «Resta» (08 §5).
- **⋮:** «Corregir estado», con una hoja de etapas; «Ver cotización»; y «Cancelar pedido».
  - Cancelar abre la ventana de la casa. Si hubo anticipo, pregunta si queda como saldo a favor o se devuelve.
  - Ofrece «Conservar pedido» o «Cancelar pedido», en el lleno de peligro.
  - Después ofrece «Deshacer»: es grave y reversible (regla 9).
- **La entrega manda:** «Martes 22 de diciembre · 12:00 p. m.» va en serif bajo su título, y la hora no se parte.
- **La nota del pedido** se edita ahí mismo con su lápiz (regla 7).

### Modo Día

No es invertir colores. Son los valores de Día del prototipo v1.17 y de los estilos 117 de la app, por rol. Noche usa
los de [`themeStyle117.ts`](../../../../../product/app/src/ui/themeStyle117.ts).

| Rol | Día | Noche |
|---|---|---|
| Fondo | `#fbf8f1`, con luz durazno arriba a la izquierda y cielo a la derecha | `#16232d`, con luz azul y cálida arriba |
| Tinta | `#183551` | `#f2e6d2` |
| Secundario | `#516173` | `#c1cfce` |
| Acción de texto | `#204766` | `#c8dfee` |
| Lleno | `#2c5475` → `#173654`, etiqueta `#fffef9`, sombra teñida | `#f3e6d2` → `#e6d3b3`, etiqueta `#16232d`, sin sombra |
| Campo y su borde | `#fffdf7` y `#778692` | `#1c2c38` y `#90a2aa` |
| Selección | `#f5ebd5`, borde `#805820` y raya `#95652a` | `#38302b`, borde y raya `#efc17b` |
| Ocre (falta, elegido) | `#805110` | `#efc17b` |
| Hecho y peligro | `#286048` y `#972e31` | `#a9d8b7` y `#ffb5a8` |
| Hoja y pie | papel de cálido a frío, sombra teñida de tinta | `#263946` → `#302f31`, filete en vez de sombra (regla 2) |
| Aviso | `#183551`, «Deshacer» en `#f6dca8` | `#0b141b`, «Deshacer» en `#c8dfee` |
| Foco | anillo de 2 px `#204766` | anillo de 2 px `#c8dfee` |

El foco deja de ser dorado, porque el dorado dice «elegido» (regla 5). La tarjeta de la clienta es papel en los dos
modos.

**Contraste por par** (fórmula WCAG). Se mide sobre cada fondo real: las dos luces del fondo de Día y los dos extremos
de la hoja. Todo pasa: texto ≥ 4.5:1 y bordes ≥ 3:1. Se anota el peor fondo de cada par:

| Par | Día | Noche |
|---|---|---|
| Tinta | 10.43 (luz durazno) | 9.08 (claro del degradado) |
| Secundario | 5.26 (luz durazno) | 6.98 (claro del degradado) |
| Acción de texto | 8.07 (luz durazno) | 8.13 (claro del degradado) |
| Ocre | 5.60 (luz durazno); 5.71 en la selección | 6.71 (claro del degradado); 7.74 en la selección |
| Hecho / peligro | 6.10 / 7.20 | 10.05 / 7.62 |
| Etiqueta del lleno / del lleno de peligro | 7.90 / 7.56 | 10.92 / 8.53 |
| Aviso / «Deshacer» | 12.48 / 9.43 | 15.06 / 13.49 |
| Borde de control | 3.11 (luz cielo); 3.68 en el campo | 5.41 (campo) |
| Filete de la fila | 3.05 (luz cielo) | 4.35 |
| Interruptor apagado / encendido | 4.02 / 5.94 | 3.75 / 9.59 |
| Tarjeta: tinta, secundario, ocre | 9.08, 5.58 y 6.35 sobre papel | igual |

### Mínimos de 08, medidos

Se midieron con un recorrido automatizado en Edge sin ventana, por el protocolo de DevTools. Cubre 19 estados: las 6
pantallas; las hojas de la tarjeta, ramo nuevo, pago, entrega y corregir estado; la ventana de cancelar; y los dos ⋮.
Se midieron a 360 con el texto al 200 % y a 1280.
- **Táctiles:** ningún control mide menos de 48 × 48. La única excepción es la casilla nativa de «Incluir folio»
  (24 × 24), que va dentro de su fila de 48; la fila entera la marca.
- **Desborde:** ningún estado desborda a 360, ni con el texto al 200 %. La página mide 360 de ancho, y hojas y menús
  desbordan 0 px.
- **Texto al 200 %:**
  - El cuerpo crece al doble y los títulos en serif la mitad, como el escalado no lineal de Android 14.
  - En la receta, el −/+ baja bajo el nombre.
  - Las etiquetas del dock se topan en 1.2×: es el incumplimiento conocido de #392.
  - La tarjeta no escala, porque es una imagen.
- **Foco visible:**
  - Es un anillo de 2 px.
  - Al abrir una hoja, el foco va a su primera opción o campo. Al cerrarla con «Cerrar», Escape o el velo, vuelve al
    control que la abrió.
  - Tab no sale de la hoja y las flechas recorren el ⋮.
- **Margen y radios:** margen de 20 a los lados en teléfono. Radios: hoja 24, ventana 16 y control 4.
- **Conducta:** pasan 56 comprobaciones del flujo, sin errores en la consola. Cubren:
  - en Cotización: el −/+, el precio, los márgenes, el descuento, la hoja de la tarjeta, compartir, «Con cambios sin
    compartir» y el ⋮;
  - en «¿Para quién es?»: las dos ramas, los errores y el teléfono repetido;
  - en Pedido: avanzar y deshacer, anotar pago y su rechazo, cobrar y entregar, la entrega, la nota, el seguimiento,
    corregir estado, y cancelar y deshacer.

  La barra de control pasa 5 más: modo, dispositivo, pantalla, texto y que siga al flujo. El guion queda en la carpeta
  privada.

### Toques

Se contaron en el prototipo y en el código de v1.17, igual que en la ronda 1. «Hoy» sale de esa cuenta y de
[10](../../10-flujos.md) (F-09 y F-09b).

| Caso | Hoy | Ronda 1 (B) | Ronda 2 |
|---|---|---|---|
| Cotizar hasta apartar, usual: clienta existente, en tienda, sin anticipo | 15 toques y 2 campos | 13 y 1 | **13 y 1**; se comparte desde la fila, sin abrir la hoja |
| Cotizar hasta apartar, largo, en teléfono | 27 y 7 | 25 y 6 | **25 y 6** |
| Cotizar hasta apartar, largo, en escritorio | 27 y 7 | 25 y 6 | **24 y 6**; las opciones de la tarjeta, sin hoja |
| Del pedido apartado a entregado, sin anticipo, en efectivo | 6 | — | **4**: «Empezar a preparar», «Marcar listo», «Cobrar $… y entregar» y «Guardar pago y entregar». Otra forma de pago suma 1 |
| El mismo, ya pagado | 4 | — | **3**: preparar, listo y «Confirmar recolección» |
| Anotar el anticipo entre medias | — | — | **+2**: «Anotar pago» y «Guardar pago»; el anticipo y el efectivo ya van puestos |
| Cancelar un pedido | 3 | — | **3**: ⋮, «Cancelar pedido» y confirmar. «Se devuelve» suma 1 |

### Las cuatro preguntas

| Pregunta | Ronda 2 |
|---|---|
| ¿Huecos muertos o acciones lejos de lo que mueven? | No. Compartir va con la tarjeta, justo arriba del pie. En escritorio, la tarjeta y sus opciones están a la vista. En el pedido, cada acción vive en su sección y el lleno es el paso siguiente. En escritorio, el pie del pedido deja aire a la izquierda: es el pie de acción alineado a la derecha, no un hueco del contenido |
| ¿Algún patrón fuera de su alcance? | Sigue la fila entre filetes que abre una hoja (`[Local]`, como en la ronda 1). «Cobrar $… y entregar» abre una hoja desde el lleno, porque el paso siguiente pide un dato corto (regla 9) |
| ¿Algún símbolo dice dos cosas? | No. El ocre dice elegido o falta, la palomita en `sage` dice hecho y el foco es azul. El glifo solo dice la etapa |
| ¿Se siente de la misma familia? | Sí. Usa tokens, letras y piezas de v1.17 en sus dos modos, y el formulario y la lista son los de Clientes |

### Deriva que se reporta

No se elige aquí:
- **Tokens:** Día de v1.17, que pidió Ignacio, frente a Día de 08 §1 y `theme.ts` (`ink #2E4A63`, `cream #F5F1EA`). La
  sans es Jakarta y no Libre Franklin.
- **Navegación y ancho:** la barra superior y la columna de 1000 de v1.17, frente al riel y los 720 de P-42.
- **Estado del pedido:** este prototipo ya sigue a 08 (el glifo); v1.17 usa la barra.

### Hallazgos de la ronda 2

| Clase | Hallazgo | Qué se hace |
|---|---|---|
| Question | ¿El pie de B («Guardar y salir» y «Apartar pedido») o el de C, donde el lleno es compartir hasta compartir? | Se respetó B; lo justifica la regla «el lleno avanza la etapa» |
| Question | ¿Se queda el interruptor «Seguimiento»? Solo existe en el prototipo privado v1.17 | Se dejó, como en el boceto |
| Question | ¿Las preguntas de Apartar (P-103) pasan a la hoja o siguen en su pantalla? | Fuera de esta ronda |
| Minor | La casilla de «Incluir folio» mide 24 dentro de su fila de 48 | Igual que en la app |
| Pendiente | Crítica independiente de las dos mitades, código y diseño, en contexto limpio | Antes de aprobar la dirección |

### Qué sigue

1. Ignacio prueba el prototipo en Día y Noche, y aprueba la dirección o pide una ronda 3.
2. Crítica independiente. Después, la fila entra en [11](../../11-galeria.md) y la tira y los toques, en
   [10](../../10-flujos.md).
3. Si la dirección convence, se aplica pantalla por pantalla.

---

*Desde aquí sigue la ronda 1 (18 de diciembre), sin cambios.*

**TLDR de la ronda 1.**
- La cotización queda en una vista: receta, precio y la tarjeta en vivo. Se quitan el estado aceptó o rechazó, la
  pantalla «Revisar mensaje» y la clienta.
- La clienta se elige al tocar «Apartar pedido», con la hoja «¿Para quién es?» (decisión de Ignacio del 18 de
  diciembre). Por eso nunca existe un pedido sin clienta.
- El pedido lleva el nombre de la clienta como título, sin sección ni botón de clienta.
- Del pedido de la clienta hasta apartarlo, el caso usual baja de 15 toques y 2 campos a 13 toques y 1 campo.
- Recomendación: **C**, porque el botón lleno es siempre el siguiente paso. **B** queda de respaldo si Ignacio quiere su
  barra tal cual.

## Cómo verlo

- **Prototipo:** [`prototipo.html`](prototipo.html), autocontenido. Las letras se cargan de `product/app/assets/fonts` y de
  `../fuentes-previas`; si faltan, usa Georgia y la sans del sistema. Los datos son 100 % ficticios. El ramo es una
  ilustración SVG, sin fotos del catálogo.
- **Parámetros:**
  - `?v=A|B|C` y `&p=cotizacion|pedido` eligen variante y pantalla.
  - `&hoja=para|nuevo|existente|tarjeta` abre una hoja.
  - `&paso=compartida` muestra la cotización ya compartida.
  - `&menu=1` abre el ⋮.
  - `&texto=200` muestra el texto al 200 %.
  - `&cap=1` oculta la barra del prototipo.
- **Capturas:** 41, en [`capturas/`](capturas/), tomadas con Playwright en Edge.
  - Cada variante y pantalla a 360 × 800 y a 1280 × 800, con su versión `-completa` para la página entera.
  - El tercer estado de la cotización, la hoja «¿Para quién es?», en cada variante a 360 y 1280:
    [C a 360](capturas/C-cotizacion-hoja-para-quien-360.png) y [C a 1280](capturas/C-cotizacion-hoja-para-quien-1280.png).
  - Las dos ramas de esa hoja, cada una a 360 y 1280: [Nuevo cliente](capturas/C-cotizacion-hoja-nuevo-360.png) y
    [Cliente existente](capturas/C-cotizacion-hoja-existente-360.png).
  - Los demás estados: la tarjeta en hoja (B), compartida (C), el ⋮ (C), el pedido recién apartado (C) y C al 200 %.

## Paso 0: el modelo mental de las floristas

¿Se arregla con un dato o un nombre? No. El ruido viene de dónde viven las cosas: el precio sale tres veces, la clienta
se pide antes de comprometerse, hay una pantalla aparte para ver la tarjeta y un estado de respuesta que nadie anota.

Cómo lo piensa la florista (fuente: dictado de Ignacio en #596):
1. Le escriben, arma la receta, ve el precio y manda la tarjeta. Luego guarda y se va.
2. Cuando le contestan, regresa a la misma cotización y la aparta. Entonces sabe para quién es.
3. En el pedido quiere ver qué lleva, cuándo se entrega y cuánto falta cobrar.

## Las tres variantes

| | A · El boceto de Ignacio | B · Teléfono primero | C · El siguiente paso (recomendada) |
|---|---|---|---|
| **Cotización en teléfono** | Ramo con «Adjuntar foto», receta (flor), precio ($), y la tarjeta completa con sus cuatro opciones y «Compartir cotización» debajo | Igual hasta el precio. La tarjeta es una fila entre filetes (miniatura y resumen) que abre una hoja con la tarjeta, las opciones y «Compartir cotización». Debajo de la fila, «Compartir cotización» | Igual que B, pero la fila de la tarjeta no lleva botón: compartir está en el pie |
| **Cotización en escritorio** | Dos columnas. Izquierda: receta y precio. Derecha: la tarjeta junto a sus opciones | Dos columnas. La derecha deja la tarjeta fija a la vista con «Ajustar tarjeta» y «Compartir cotización» | Como B, sin «Compartir» en la columna |
| **Pie de la cotización** | «Guardar y salir» y «Apartar pedido» (lleno) | Igual que A | Antes de compartir: «Apartar pedido» y «Compartir» (lleno). Después: «Apartar pedido» (lleno) y, en escritorio, «Compartir otra vez». «Guardar y salir» sube junto al ⋮, donde ya está en v1.17 |
| **⋮ de la cotización** | «Guardar como ramo nuevo», «Copiar mensaje para WhatsApp», «Descargar imagen o PDF», «Descartar cotización» | Igual | Igual |
| **Pedido** | Título con la clienta; avance, seguimiento y folio. Izquierda: receta y nota, y entrega. Derecha: pagos con historial plegado y comprobante. El pie lleva «Cancelar pedido» y el paso siguiente | Una columna: avance, entrega, pagos, receta plegada y «Cancelar pedido» al final. El pie lleva solo el paso siguiente | Como B. «Cancelar pedido» pasa al ⋮, junto a «Corregir estado» y «Ver cotización» |

Lo común a las tres:
- Un solo precio final editable. Las tres ganancias son opciones y, debajo, se lee «Ganas $697.20 · Anticipo $566.48».
- «Ajustes y descuentos» va plegado.
- La tarjeta cambia en vivo.
- No hay clienta, ni «Ya aceptó», ni «No le interesó».
- «Apartar pedido» abre «¿Para quién es?».

## «¿Para quién es?» (decisión de Ignacio, 18 de diciembre)

La hoja es igual en A, B y C:
- **«Cliente nuevo»** abre el formulario de Clientes › «Nuevo cliente»: teléfono, nombre, canal, notas internas y
  «Guardar cliente». En código se reutiliza `ClientForm117` ([`ClientForm117.web.tsx`](../../../../../product/app/src/ui/ClientForm117.web.tsx)),
  con su aviso de teléfono repetido («Usar ficha de …»).
- **«Cliente existente»** abre la lista con buscador del selector de `Clients117` en modo `pick`: «Buscar nombre o
  teléfono» y filas con iniciales, teléfono y canal. Si no está, «Nuevo cliente» abre el mismo formulario con lo buscado.
- Al elegir, siguen las tres preguntas de Apartar (día, entrega y anticipo, P-103) sin el campo «quién encarga». Se
  aparta el pedido ya con su clienta.

## Tira del flujo nuevo

Va del mensaje de la clienta al pedido apartado con su clienta. Los lugares siguen la regla 9 de 08: «dato» es en su
lugar, «hoja» es en una hoja corta y «pantalla» lleva a otra pantalla.

| # | Pantalla | Acción | Lugar | Resultado |
|---|---|---|---|---|
| 1 | Cotizar | Tocar el ramo | pantalla | La cotización, en borrador |
| 2 | Cotización | − y + por flor; elegir una ganancia o escribir el precio | dato | El precio final y la tarjeta cambian juntos |
| 3 | Cotización | (Largo) «Ajustes y descuentos»: descuento y motivo | dato, plegado | El precio baja y la tarjeta lo dice |
| 4 | Cotización | (Largo) Foto, cómo comprar, vigencia y folio. A: en línea. B y C: «Tarjeta para la clienta» abre la hoja | dato (A), hoja (B y C) | La tarjeta lo muestra |
| 5 | Cotización | «Compartir cotización». A: bajo la tarjeta. B: bajo la fila. C: el lleno del pie | hoja del sistema | Queda «Compartida · 18 de diciembre». En C, el lleno pasa a «Apartar pedido» |
| 6 | Cotización | «Guardar y salir» | pantalla | Vuelve a Cotizar |
| 7 | Cotizar › Mis cotizaciones | Abrir la fila cuando la clienta contesta | pantalla | La misma cotización |
| 8 | Cotización | «Apartar pedido» | hoja | «¿Para quién es?» |
| 9a | ¿Para quién es? | «Cliente existente», buscar y elegir | hoja | La clienta queda elegida |
| 9b | ¿Para quién es? | «Cliente nuevo», teléfono, nombre (y canal) y «Guardar cliente» | hoja | La ficha se crea y queda elegida |
| 10 | Apartar (P-103) | Día, entrega y anticipo, y «Apartar» | pantalla | El pedido apartado, con su clienta y su folio |
| 11 | Pedido | Leer avance, entrega, pagos y receta; el siguiente paso en el pie | dato | Sabe qué sigue |

- **Viaja:** el ramo, la receta, el precio, la tarjeta compartida (versión, vigencia y folio) y la clienta elegida en el paso 9.
- **Salida:** «Volver» guarda el borrador. Cerrar «¿Para quién es?» o el formulario deja la cotización igual. Apartar
  conserva lo elegido al regresar. Quitar una flor ofrece «Deshacer».
- **Estado final:** el pedido apartado en su día, con la clienta como título.

## Toques: actual contra nuevo

Se contaron en el código de v1.17 (`EditorScreen117`, `ReviewQuote117`, `Answer117` y `Booking117`) y en el prototipo,
no con un recorrido automatizado. Cada toque, selección o campo suma 1; un campo escrito se cuenta aparte. Al programar
se miden con el recorrido de Edge, como pide [10](../../10-flujos.md).

**Caso usual: clienta que ya existe, recoge en tienda, sin anticipo todavía.**

| Tramo | Hoy (v1.17) | Nuevo (A, B y C) |
|---|---|---|
| Abrir el ramo | 1 | 1 |
| Ajustar: ganancia y una cantidad | 2 | 2 |
| Clienta | 2 en el editor: «Añadir cliente» y elegir, más 1 campo de búsqueda | — (pasa al apartado) |
| Mandar | 4: «Revisar mensaje», «Compartir», «Ya la envié» y «Listo» | 2: «Compartir cotización» y «Guardar y salir» |
| Volver cuando contesta | 2: «Por responder» y la fila | 2: «Mis cotizaciones» y la fila |
| Anotar la respuesta | 1: «Ya aceptó» | — |
| Apartar | 3 (día, anticipo y «Apartar») más 1 campo, «quién encarga» | 1 («Apartar pedido») + 2 («Cliente existente» y elegir) + 1 campo de búsqueda + 3 (día, anticipo y «Apartar») |
| **Total** | **15 toques y 2 campos** | **13 toques y 1 campo** |

**Caso largo: clienta nueva, descuento con motivo, las cuatro opciones de la tarjeta, a domicilio y anticipo recibido.**
- Hoy: **27 toques y 7 campos**.
  - Ramo 1, ajustar 2 y descuento 3 (P-98), más 2 campos.
  - Clienta nueva en el editor: 4 toques y 3 campos.
  - «Revisar mensaje», 3 opciones, «Compartir», «Ya la envié» y «Listo»: 7.
  - Volver 2 y «Ya aceptó» 1.
  - Apartar largo: 7 toques, más «quién encarga» y el domicilio (2 campos).
- **A: 24 toques y 6 campos.**
  - Ramo 1, ajustar 2 y descuento 3, más 2 campos.
  - Opciones de la tarjeta en línea 3, «Compartir» 1 y «Guardar y salir» 1.
  - Volver 2 y «Apartar pedido» 1.
  - «Cliente nuevo», canal y «Guardar cliente»: 3 toques y 3 campos.
  - Apartar largo: 7 toques y 1 campo.
- **B y C: 25 toques y 6 campos.** Abrir la hoja de la tarjeta suma 1, y «Compartir» va dentro de la hoja.

**Las dos ramas de «¿Para quién es?»** (desde «Apartar pedido» hasta la clienta elegida):

| Rama | Usual | Largo |
|---|---|---|
| Apartar → **existente** | 3 toques: «Apartar pedido», «Cliente existente» y elegir. Más 1 campo si hay que buscar | 3 toques y 1 campo |
| Apartar → **nueva** (el formulario) | 3 toques y 2 campos: «Apartar pedido», «Cliente nuevo», teléfono y nombre, y «Guardar cliente»; el canal queda en WhatsApp | 4 toques y 3 campos: además, el canal y las notas internas |
| Hoy, en el editor (comparación) | Existente: 2 toques y 1 campo. Nueva: 3 toques y 2 campos. En los dos casos, después «quién encarga» se vuelve a escribir al apartar (1 campo) | — |

La hoja de elección cuesta 1 toque más que abrir directo el selector, que ya trae «Nuevo cliente». Ese toque cambia por
un campo escrito menos («quién encarga») y por una pregunta explícita. Se anota como Question abajo.

## Mínimos de 08, medidos

- **Objetivos táctiles:** ningún control mide menos de 48 × 48. Lo comprueba el guion de captura en las 41 capturas. La
  fila «Incluir folio» mide 48 de alto, con su casilla nativa dentro.
- **Margen:** 20 a los lados en teléfono, como pide P-42.
- **Ancho en escritorio:** la columna de contenido mide 1000. Es la de v1.17, más ancha que los 720 de P-42 (ver
  «Reglas y patrones»).
- **Radios:** hoja 24, tarjeta 16 y control 4.
- **Texto al 200 %:** no hay desbordamiento horizontal a 360 ([cotización](capturas/C-cotizacion-texto200-360.png),
  [pedido](capturas/C-pedido-texto200-360.png), [hoja](capturas/C-cotizacion-hoja-para-quien-texto200-360.png)).
  - Los títulos en serif crecen la mitad, como el escalado no lineal de Android 14.
  - Las etiquetas del dock se topan en 1.2×, el incumplimiento conocido de #392.
  - La tarjeta de la clienta no escala, porque es una imagen.
- **Foco visible:** un anillo dorado de 2 px. Al abrir una hoja, el foco va a su primera opción o campo; al cerrarla,
  vuelve al control que la abrió. Escape cierra la hoja y el ⋮.
- **Contraste por par:** todos los pares pasan 4.5:1 en texto y 3:1 en bordes. Medidos con la fórmula WCAG:

| Primer plano | Fondo | Contraste |
|---|---|---|
| ink `#f2e6d2` | fondo `#16232d` / claro del degradado `#243e4e` | 12.97 / 9.08 |
| dim `#c1cfce` | fondo / claro del degradado / hoja `#263946` | 9.97 / 6.98 / 7.45 |
| acción `#c8dfee` | fondo / barra `#263946` | 11.62 / 8.68 |
| gold `#efc17b` («Resta», elegido) | fondo / selección `#38302b` | 9.59 / 7.74 |
| green `#a9d8b7` («Ganas») | fondo | 10.05 |
| red `#ffb5a8` («Cancelar pedido») | fondo / barra | 9.47 / 7.08 |
| ink | campo `#1c2c38` | 11.61 |
| borde de control `#90a2aa` | campo / fondo | 5.41 / 6.05 |
| etiqueta del lleno `#16232d` | lleno `#f3e6d2` → `#e6d3b3` | 13.00 → 10.92 |
| tinta de la tarjeta `#2e4a63` / `goldText` / `muted` / `figure` | papel `#fffdf9` | 9.08 / 6.35 / 5.58 / 15.10 |
| filete `#8e8474` | fondo | 4.35 |
| interruptor apagado `#6f7c89` | fondo | 3.75 |

## Las cuatro preguntas de 08

| Pregunta | A | B | C |
|---|---|---|---|
| ¿Huecos muertos o acciones lejos de lo que mueven? | **Sí.** En teléfono, «Compartir cotización» queda al final de la tarjeta grande, a unas cuatro pantallas del inicio y lejos del pie. En la primera visita, el lleno del pie («Apartar pedido») no es lo que sigue. En escritorio queda un hueco bajo la tarjeta, porque la columna izquierda es más larga | En teléfono, no: la fila de la tarjeta y «Compartir» quedan justo antes del pie. En la primera visita, el lleno sigue siendo «Apartar pedido», como en A. En el pedido de escritorio, la columna derecha queda corta | No. El lleno es siempre lo que sigue: «Compartir» y, después, «Apartar pedido». En escritorio, la tarjeta queda fija a la vista mientras se ajusta la receta |
| ¿Algún patrón fuera de su alcance? ¿Se justificó? | Sí: «Cancelar pedido» en el pie fijo. F-09b lo pone en la última fila y el pie es de la acción principal. Lo mitiga la hoja de confirmación. Justificación: es el boceto de Ignacio | Sí: la fila entre filetes abre una hoja, y su alcance es «llevar a otro lugar». Justificación: la hoja es la tarjeta entera; la fila resume lo que lleva | La misma fila que B. «Cancelar pedido» en el ⋮ queda dentro de P-33: es una acción rara de toda la ficha |
| ¿Algún símbolo dice dos cosas? | No. El dorado marca lo elegido, el seguimiento encendido y «Resta», que 08 define como «falta» en `goldText` | No | El lleno cambia de nombre según el paso. Es un solo lugar con la acción que sigue, el patrón P-51 de la casa; no es un símbolo doble |
| ¿Se siente de la misma familia que Clientes y Precios y descuentos? | Sí: tokens, letras, campos, opciones de ganancia y botón lleno de v1.17. La tarjeta de papel es la de «Compartir cotización» | Sí | Sí, y «Guardar y salir» queda donde ya está en v1.17 |

Lo que falló se corrigió antes de comparar: objetivos de 46 px en el −/+, el pie partido en dos renglones en teléfono, el
desbordamiento al 200 %, el hueco del ⋮ en el pedido y la fecha partida («12:00 p. m.» ahora va sin corte). Quedan
abiertos los fallos de A y B que son su diseño, no un mínimo: se anotan como hallazgos.

## Reglas y patrones que se rompen

- **Fila entre filetes que abre una hoja** (B y C), `[Local]`. Ver arriba.
- **«Cancelar pedido» en el pie** (A), `[Local]`. Contradice F-09b. B lo deja al final del contenido y C lo pasa al ⋮.
- **Regla 2, sin cajas:** el ícono de cada sección va en un círculo con filete. Es adorno ligero. Pregunta: ¿quitar el
  círculo y dejar solo el ícono?
- **Deriva que no resuelve este cambio:**
  - **Tokens:** este prototipo usa los de v1.17 (tema de noche y sans Jakarta). 08 §1 define Día, la sans Libre
    Franklin y, en §9, Oscuro todavía sin valores.
  - **Estado del pedido:** 08 §5 lo pide como un círculo que se llena. v1.17 usa una barra de avance con «1 de 5».
  - **Ancho:** la columna de 1000 en escritorio es la de v1.17; P-42 pide 720 por defecto.

  Se reporta y no se elige aquí.

## Recomendación

**C, en cotización y en pedido.**
- Responde lo que pidió Ignacio: un precio, la tarjeta en vivo, sin clienta, sin estados de respuesta y «Guardar como
  ramo nuevo» en el ⋮.
- Quita la última duda: en cada visita, el único botón lleno es lo que sigue. En la primera es compartir; cuando la
  clienta contesta, apartar. Es el patrón P-51 que la casa ya usa.
- En teléfono se lee en una columna y el pie no se parte. En el pedido, el pie no tiene una acción grave junto al dedo.

Si Ignacio quiere su barra tal cual, con «Guardar y salir» y «Apartar pedido», gana **B**: es la misma estructura y
solo cambia el pie. A queda como referencia fiel del boceto.

## Qué cambia por dentro

Las rutas son relativas a `product/`. La investigación fue de solo lectura, en el código de `main` (dc5d5850).

### 1. ¿Puede existir un pedido sin clienta al apartar?

**Con la decisión del 18 de diciembre, no.** El pedido siempre nace con la clienta elegida en «¿Para quién es?». Así está
el código hoy:
- **Esquema:** `quote.clientId` y `order.clientId` son opcionales (`shared/src/domain/dictionary.ts:460, 507`). La regla
  del pedido no lo exige (620-666), y la cotización 117 tampoco (616).
- **La trampa:** el pedido copia `clientId` de la cotización acordada.
  - El acuerdo lo fija en su `snapshot` (`shared/src/domain/booking117.ts:66-75`), y `matchesAgreed117` exige que el
    pedido coincida (130-137).
  - Esa misma función la usan la app (`shared/src/protocol/engine.ts:364`), el servidor (`server/src/sync.ts:3`), la
    agenda (`app/src/order/agenda117.ts:131-132`) y las ventas (`app/src/order/salesRead117.ts:42-47`).
  - Con la cotización sin clienta y el pedido con clienta, hoy el pedido se rechaza o desaparece de la agenda.
- **El servidor congela:** el `clientId` de una cotización 117 ya enviada (`server/src/sync.ts:434-436`), cualquier
  cambio de una cotización con pedido (446-448) y el `clientId` y `booking117` del pedido (1092).
- **«Quién encarga»:** `booking117.buyer` es obligatorio (`shared/src/domain/booking-fields117.ts:27`;
  `app/src/order/bookingRules117.ts:320-347`).
- **Lo que depende de la clienta:**
  - **Agenda y lista 117:** usan `buyer || 'Cliente'` (`Agenda117.web.tsx:74`; `useOrders117.ts:542`).
  - **Club Florece:** no cuenta un pedido sin `clientId` (`shared/src/domain/club-florece.ts:245-248`).
  - **Conversión de la ficha:** sale de `quote.clientId` (`app/src/quote/clientRelationship.ts:50-71`).
- **Lo que no depende de la clienta:**
  - **El folio:** se genera por equipo o se reserva por cotización y versión (`engine.ts:358-362`;
    `sync.ts:467-481, 841-888`).
  - **El comprobante:** no lleva nombre (`Receipt117.web.tsx:88-89`).
  - **El seguimiento:** no existe en el código del producto. Solo vive en el prototipo privado v1.17, como un interruptor
    por pedido, buscado por folio.

**Cambio mínimo y seguro**, sin migración, porque todo vive en el JSON `fields`:
1. **Shared** (`booking117.ts`): si la cotización no tiene `clientId`, el acuerdo no lo fija, y `matchesAgreed117` exige
   en su lugar que el pedido traiga un `clientId` de texto. Un solo cambio cubre la app, el motor, el servidor, la agenda y
   las ventas. Si la cotización ya tenía clienta, como las de hoy, sigue fijándola.
2. **Servidor:** al crear el pedido, validar ese `clientId` con `liveClientProblem` (`sync.ts:1250`), para que no apunte a
   una ficha borrada.
3. **App:**
   - «Apartar pedido» abre la hoja nueva «¿Para quién es?». «Cliente nuevo» abre `ClientForm117` y «Cliente existente»
     abre `Clients117` con `pick`.
   - El apartado se escribe con `clientId` y con `buyer` igual al nombre elegido, así que no se toca su validador.
   - Si la cotización ya traía clienta, la hoja la ofrece primero.
4. **Fichas:** la conversión de la ficha pasa a contar por `order.clientId`. El Club ya lo hace.

Abierto (Question): si se eligió mal la clienta, ¿hace falta «Cambiar clienta» en el ⋮ del pedido? Pediría permitir en
`sync.ts:1092` un cambio de `clientId`, con su motivo.

### 2. ¿Qué usa hoy los estados aceptó o rechazó? ¿Qué pasa con las viejas?

- **En 117 el estado solo es `borrador` o `enviada`** (`dictionary.ts:603`). La respuesta vive aparte, en el JSON
  `answer117` = {versión, opción, `accepted` | `declined`, cuándo} (`shared/src/domain/answer117.ts:1-6`). El flujo
  anterior usa `aceptada` y `rechazada` (`shared/src/domain/quote.ts:10`).
- **Quién la usa:**
  - **El candado para apartar** exige enviada y aceptada (`shared/src/domain/booking117.ts:28-33`; `app/src/order/book117.ts:117-122`;
    `engine.ts:349-350`; `sync.ts:731-790`).
  - **Mis cotizaciones:** los filtros y las etiquetas (`app/src/ui/DraftList117.tsx:33-40`; `app/src/quote/listDrafts117.ts:296-309, 386-451`;
    `DraftRows117.tsx:194, 222`).
  - **Hoy:** «Por responder» (`QuoteWorkspace117.tsx:593`).
  - **Las pantallas `Answer117`:** «Ya aceptó», «No le interesó» y «Corregir respuesta» (`app/src/ui/useAnswer117.ts:141-289`).
  - **El servidor:** `acceptedAt` y `closedAt` (`sync.ts:1205-1228`) y la retención (`server/src/retention.ts:250-261`).
  - **Resultados de temporada:** solo cuentan `aceptada` del flujo anterior (`shared/src/domain/season-report.ts:98-110`), así que las 117
    nunca cuentan como aceptadas.
- **Cambio mínimo y seguro:**
  - No se toca el enum ni se migra.
  - «Compartir cotización» escribe la confirmación de envío que hoy escribe «Ya la envié» (`app/src/ui/useReview117.ts:123-140`).
    Así se conservan versión, vigencia y folio de lo que vio la clienta.
  - Si se edita después de compartir, el envío se deshace solo mientras no haya respuesta (`shared/src/domain/sent-fields117.ts:68-71`;
    `sync.ts:482-497`). La cotización dice «Con cambios sin compartir» y vuelve a confirmarse al compartir otra vez.
  - «Apartar pedido» encadena tres operaciones que el servidor ya acepta: confirmar el envío si sigue en borrador
    (`sync.ts:458-481`), anotar la respuesta `accepted` con la opción activa (498-513) y crear el pedido (731-790). La
    aceptación queda implícita.
  - Salen de la interfaz «Ya aceptó», «No le interesó» y «Corregir respuesta».
  - Mis cotizaciones se agrupa en Borradores, Compartidas, Apartadas y Vencidas.
- **Las cotizaciones viejas** conservan su `answer117`:
  - Una aceptada sin pedido sale en Compartidas con «Apartar pedido».
  - Una `declined` sale en Compartidas como solo lectura, con «No le interesó» en gris.
  - Las del flujo anterior siguen igual.
- **Arreglos de paso, que salieron en la revisión:**
  - Temporada debe contar como aceptada una 117 con pedido.
  - «Falta apartar» en Hoy cuenta la cola de sincronización y no cotizaciones (`app/src/shell/useCatalog117.ts:66`).
  - Riesgo sin verificar: la retención podría anonimizar a los 90 días una cotización 117 enviada con pedido
    (`retention.ts:250-261`).

### 3. ¿Dónde vive hoy «ver mensaje»?

- **El botón:** es «Revisar mensaje», en el pie del editor (`app/src/ui/EditorScreen117.tsx:371-413`). Guarda el
  borrador y abre un diálogo (`QuoteDesk117.tsx:296-357`).
- **El diálogo**, `ReviewQuote117.web.tsx` («Compartir cotización»), contiene:
  - la tarjeta en canvas (60-75);
  - la foto por opción (142-170);
  - «Cómo comprar» (171-175);
  - «Incluir folio», que reserva el folio (176-179; `useReview117.ts:101-121`);
  - el mensaje para WhatsApp (187-191);
  - «Válida hasta» (192-196);
  - el texto y la impresión (197-204);
  - «Compartir» (208), «Descargar» (210) y «Ya la envié» (212).
- **Cambio:**
  - La tarjeta y sus cuatro opciones pasan al editor. En A va en línea; en B y C, en la fila y su hoja. Se reutilizan
    `useReview117` y `shareCardStyle117`.
  - «Compartir cotización» llama a `offerCard117` y confirma el envío.
  - «Copiar mensaje para WhatsApp» y «Descargar imagen o PDF» pasan al ⋮.
  - Desaparecen el diálogo, «Ya la envié» y «Listo».
- **De paso:**
  - «Guardar como ramo nuevo» sale de la receta (`EditorRecipe117.tsx:350-369`) y pasa al ⋮.
  - El precio final deja de repetirse: se quita la fila «Precio final» de la receta (`EditorRecipe117.tsx:272-290`) y
    queda solo el campo (`EditorPrice117.tsx:278-286`).
  - Hoy «Apartar pedido» del editor solo muestra «Esta función aún no está disponible»
    (`app/src/shell/ConnectedQuote117.tsx:1021-1059, 1090-1095`). Este cambio lo conecta.

**Superficies del change SDD que sigue:**
- `ui`;
- `backend-api`: la validación de la clienta al crear el pedido;
- el cambio en `shared/booking117.ts` sin migración de datos: `data-migration-sync` solo declara que no hay migración y
  que las cotizaciones viejas se leen igual.

**Reversión:** el v1.17 actual sigue en `main` hasta fusionar; el cambio de `booking117.ts` es aditivo y se revierte con
su PR.

## Hallazgos para la crítica

| Clase | Hallazgo | Qué se hace |
|---|---|---|
| Major (A) | En la primera visita, el lleno del pie es «Apartar pedido» y no compartir | C lo resuelve; A y B lo conservan porque es el boceto |
| Major (A) | En teléfono, «Compartir cotización» queda a unas cuatro pantallas del pie | B y C lo acercan |
| Minor | El círculo de los íconos de sección roza la regla 2 | Se pregunta |
| Minor (A) | «Cancelar pedido» en el pie, junto al lleno | B lo deja al final y C lo pasa al ⋮ |
| Question | ¿Quitar la hoja «¿Para quién es?» y abrir directo el selector, que ya trae «Nuevo cliente»? Ahorra 1 toque en «existente» | Lo decidió Ignacio; se deja anotado |
| Question | ¿«Cambiar clienta» en el ⋮ del pedido? | Pide tocar `sync.ts:1092`; fuera de esta ronda |
| Question | Deriva de 08 frente a v1.17: tema, sans, glifo de estado y ancho | Se reporta, no se elige aquí |

## Borrador de la fila de galería

El número se asigna al elegir.

| P | Pantalla y flujo | Variantes | Elegida | Quién y por qué | Críticas externas | Regla que rompe | Estado |
|---|---|---|---|---|---|---|---|
| P-NN | Cotizar y pedido más simples ([F-01, F-02, F-05, F-06 y F-08](../../10-flujos.md), [#596](https://github.com/IgnacioBarEsp/maca-cotizador/issues/596), [ronda 1](PROPUESTA.md)) | A boceto de Ignacio · B teléfono primero · C el siguiente paso | Pendiente (se recomienda C) | Elige Ignacio. La clienta se elige al apartar (decisión del 18 de diciembre) | Pendiente: crítica independiente en contexto limpio | [Local] fila entre filetes que abre una hoja (B y C); [Local] «Cancelar pedido» en el pie (A) | prototipo |

## Qué sigue

1. Crítica independiente de las dos mitades, código y diseño, sin esta recomendación.
2. Ignacio elige; la fila entra en [11](../../11-galeria.md) y la tira y los toques en [10](../../10-flujos.md).
3. Ronda 2 si quedan Blocker o Major. Después, el change SDD con las superficies de arriba.
