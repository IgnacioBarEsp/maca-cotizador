# P-53 · PR 3 · capturas (papel con luz, profundidad y filetes)

Issue #409, change `restyle-base-system-sin-slop`. En el repositorio quedan la hoja de contactos de la vitrina, la
[comparación con el prototipo](comparacion-pr3.png) (ronda 9: papel y pie en Día y Noche con el editor del lote 4, y
la hoja «Anotar pago» en Día y Noche), tomas de la vitrina y tomas del editor (`p50-*`, con
`scripts/capturar-editor-cotizacion.mjs`) y de la tarjeta (`p51-*`, con `scripts/capturar-tarjeta-cotizacion.mjs`).
Los tres scripts terminaron sin hallazgos. El resto de las tomas se regenera con los mismos comandos.

Revisión de estas tomas:

- La primera toma del editor mostró el grano en un solo cuadro de 128 px arriba a la izquierda: react-native-web le
  ponía a la imagen el tamaño del archivo. Con ancho y alto al 100 % el grano cubre la página (desviación medida en la
  toma: 0.5 → 1.9 niveles de gris fuera del primer cuadro). Lo cubre una prueba de `Paper.test.ts`.
- La exportación de Android (Hermes) compila e incluye el grano como recurso. Las sombras usan `boxShadow`, que
  React Native 0.86 dibuja en Android; no se vieron en un teléfono en este PR.
- Tras integrar el lote 4 completo (#408), «Apartar pedido» también va sobre el papel (`p52-con-anticipo-dia.png` y
  `p52-con-anticipo-noche.png`, con `scripts/capturar-apartar-pedido.mjs`): sus 20 estados en Día, Noche y 200 % pasan
  y el script termina sin hallazgos.

## Tras la revisión R1 de QA y el visto bueno de Fable

[Hoja de las correcciones](r1-correcciones.png), a 360 × 800 sobre el papel. Las tomas anteriores de este PR salían de
la vitrina sin el papel y algunas eran idénticas a las del PR 2; estas se rehicieron con los tres scripts después de los
cambios (vitrina, editor y «Apartar pedido», los tres sin hallazgos):

- `p50-mediano-dia.png`, `p50-mediano-noche.png` y `p50-mediano-dia-200.png`: la ficha del ramo entre filetes, con su
  foto levantada en Día; «Te cuesta», «$9.00 el tallo» y «18 tallos · $162.02» con la cifra en Caslon; la cantidad en
  Franklin 600 en su hueco fijo.
- `p52-con-anticipo-dia.png` y `p52-con-anticipo-noche.png` (la de Noche ahora sí sale en Noche): «Anticipo 50 % ·
  $244.12» y «Todo · $488.23» con la cifra en Caslon.
- `pildoras-dia.png` y `pildoras-noche.png`: la agenda en «modalidad · nombre» («Envío · Florista ficticia»), también en
  el tercer renglón («Recoge en tienda · Destinataria ficticia»).
- `campo-dia.png` y `campo-noche.png`: «Quedará saldo» en salvia y su cifra en Caslon.
- `aviso-sobre-pie-dia.png` y `aviso-sobre-pie-noche.png`: el aviso con la sombra media en Día y sin sombra en Noche.
- `guardado-*`, `tokens-*`, `botones-*`, `pie-*`, `lista-*` y `hoja-abierta-*`: rehechas sobre el `meta` nuevo de Día
  (`#525C66`).

## Informe del script

Edge con Playwright, 360 × 800, «Reducir movimiento» del navegador encendido para que las tomas sean estables. Cada
toma es la primera pantalla; si la sección es más larga, `-completa` la muestra entera a 360 de ancho. El 200 % sigue
el patrón de `large-text.mjs`. Datos ficticios. La hoja de contactos usa la primera pantalla.
Se regeneran con `node scripts/capturar-vitrina.mjs` desde `product/app`.

- [Hoja de contactos](hoja-de-contactos.png)
- `tokens-dia.png` y `tokens-dia-completa.png`: tokens, Día
- `tokens-dia-200.png` y `tokens-dia-200-completa.png`: tokens, Día, texto al 200 %
- `tokens-noche.png` y `tokens-noche-completa.png`: tokens, Noche
- `tokens-noche-200.png` y `tokens-noche-200-completa.png`: tokens, Noche, texto al 200 %
- `botones-dia.png` y `botones-dia-completa.png`: botones, Día
- `botones-dia-200.png` y `botones-dia-200-completa.png`: botones, Día, texto al 200 %
- `botones-noche.png` y `botones-noche-completa.png`: botones, Noche
- `botones-noche-200.png` y `botones-noche-200-completa.png`: botones, Noche, texto al 200 %
- `pie-dia.png` y `pie-dia-completa.png`: pie, Día
- `pie-dia-200.png` y `pie-dia-200-completa.png`: pie, Día, texto al 200 %
- `pie-noche.png` y `pie-noche-completa.png`: pie, Noche
- `pie-noche-200.png` y `pie-noche-200-completa.png`: pie, Noche, texto al 200 %
- `campo-dia.png` y `campo-dia-completa.png`: campo, Día
- `campo-dia-200.png` y `campo-dia-200-completa.png`: campo, Día, texto al 200 %
- `campo-noche.png` y `campo-noche-completa.png`: campo, Noche
- `campo-noche-200.png` y `campo-noche-200-completa.png`: campo, Noche, texto al 200 %
- `buscador-dia.png`: buscador, Día
- `buscador-dia-200.png` y `buscador-dia-200-completa.png`: buscador, Día, texto al 200 %
- `buscador-noche.png`: buscador, Noche
- `buscador-noche-200.png` y `buscador-noche-200-completa.png`: buscador, Noche, texto al 200 %
- `hoja-dia.png`: hoja, Día
- `hoja-dia-200.png` y `hoja-dia-200-completa.png`: hoja, Día, texto al 200 %
- `hoja-noche.png`: hoja, Noche
- `hoja-noche-200.png` y `hoja-noche-200-completa.png`: hoja, Noche, texto al 200 %
- `confirmacion-dia.png` y `confirmacion-dia-completa.png`: confirmacion, Día
- `confirmacion-dia-200.png` y `confirmacion-dia-200-completa.png`: confirmacion, Día, texto al 200 %
- `confirmacion-noche.png` y `confirmacion-noche-completa.png`: confirmacion, Noche
- `confirmacion-noche-200.png` y `confirmacion-noche-200-completa.png`: confirmacion, Noche, texto al 200 %
- `aviso-dia.png`: aviso, Día
- `aviso-dia-200.png` y `aviso-dia-200-completa.png`: aviso, Día, texto al 200 %
- `aviso-noche.png`: aviso, Noche
- `aviso-noche-200.png` y `aviso-noche-200-completa.png`: aviso, Noche, texto al 200 %
- `vacio-dia.png` y `vacio-dia-completa.png`: vacio, Día
- `vacio-dia-200.png` y `vacio-dia-200-completa.png`: vacio, Día, texto al 200 %
- `vacio-noche.png` y `vacio-noche-completa.png`: vacio, Noche
- `vacio-noche-200.png` y `vacio-noche-200-completa.png`: vacio, Noche, texto al 200 %
- `esqueleto-dia.png` y `esqueleto-dia-completa.png`: esqueleto, Día
- `esqueleto-dia-200.png` y `esqueleto-dia-200-completa.png`: esqueleto, Día, texto al 200 %
- `esqueleto-noche.png` y `esqueleto-noche-completa.png`: esqueleto, Noche
- `esqueleto-noche-200.png` y `esqueleto-noche-200-completa.png`: esqueleto, Noche, texto al 200 %
- `pildoras-dia.png` y `pildoras-dia-completa.png`: pildoras, Día
- `pildoras-dia-200.png` y `pildoras-dia-200-completa.png`: pildoras, Día, texto al 200 %
- `pildoras-noche.png` y `pildoras-noche-completa.png`: pildoras, Noche
- `pildoras-noche-200.png` y `pildoras-noche-200-completa.png`: pildoras, Noche, texto al 200 %
- `guardado-dia.png`: guardado, Día
- `guardado-dia-200.png` y `guardado-dia-200-completa.png`: guardado, Día, texto al 200 %
- `guardado-noche.png`: guardado, Noche
- `guardado-noche-200.png` y `guardado-noche-200-completa.png`: guardado, Noche, texto al 200 %
- `navegacion-dia.png`: navegacion, Día
- `navegacion-dia-200.png` y `navegacion-dia-200-completa.png`: navegacion, Día, texto al 200 %
- `navegacion-noche.png`: navegacion, Noche
- `navegacion-noche-200.png` y `navegacion-noche-200-completa.png`: navegacion, Noche, texto al 200 %
- `iconos-dia.png` y `iconos-dia-completa.png`: iconos, Día
- `iconos-dia-200.png` y `iconos-dia-200-completa.png`: iconos, Día, texto al 200 %
- `iconos-noche.png` y `iconos-noche-completa.png`: iconos, Noche
- `iconos-noche-200.png` y `iconos-noche-200-completa.png`: iconos, Noche, texto al 200 %
- `chips-dia.png`: chips, Día
- `chips-dia-200.png` y `chips-dia-200-completa.png`: chips, Día, texto al 200 %
- `chips-noche.png`: chips, Noche
- `chips-noche-200.png` y `chips-noche-200-completa.png`: chips, Noche, texto al 200 %
- `lista-dia.png`: lista, Día
- `lista-dia-200.png` y `lista-dia-200-completa.png`: lista, Día, texto al 200 %
- `lista-noche.png`: lista, Noche
- `lista-noche-200.png` y `lista-noche-200-completa.png`: lista, Noche, texto al 200 %
- `importe-dia.png`: importe, Día
- `importe-dia-200.png` y `importe-dia-200-completa.png`: importe, Día, texto al 200 %
- `importe-noche.png`: importe, Noche
- `importe-noche-200.png` y `importe-noche-200-completa.png`: importe, Noche, texto al 200 %
- `hoja-abierta-dia.png`: hoja, Día, abierta
- `hoja-abierta-dia-200.png`: hoja, Día, texto al 200 %, abierta
- `hoja-abierta-noche.png`: hoja, Noche, abierta
- `hoja-abierta-noche-200.png`: hoja, Noche, texto al 200 %, abierta
- `confirmacion-abierta-dia.png`: confirmacion, Día, abierta
- `confirmacion-abierta-dia-200.png`: confirmacion, Día, texto al 200 %, abierta
- `confirmacion-abierta-noche.png`: confirmacion, Noche, abierta
- `confirmacion-abierta-noche-200.png`: confirmacion, Noche, texto al 200 %, abierta
- `aviso-sobre-pie-dia.png`: pie, Día, aviso abierto
- `aviso-sobre-pie-noche.png`: pie, Noche, aviso abierto
- `aviso-sobre-pie-dia-200.png`: pie, Día, texto al 200 %, aviso abierto
- `aviso-sobre-pie-noche-200.png`: pie, Noche, texto al 200 %, aviso abierto
- `confirmacion-borrando-dia.png`: confirmacion, Día, borrando, tras intentar cerrar
- `confirmacion-fallo-dia.png`: confirmacion, Día, el borrado falló
- `confirmacion-fallo-dia-200.png`: confirmacion, Día, texto al 200 %, el borrado falló
- `hoja-movimiento-normal-0030ms.png`: hoja, Día, movimiento normal, 30 ms después del toque
- `hoja-movimiento-normal-0150ms.png`: hoja, Día, movimiento normal, 150 ms después del toque
- `hoja-movimiento-normal-1350ms.png`: hoja, Día, movimiento normal, 1350 ms después del toque
- `hoja-movimiento-reducido-0030ms.png`: hoja, Día, movimiento reducido, 30 ms después del toque
- `hoja-movimiento-reducido-0150ms.png`: hoja, Día, movimiento reducido, 150 ms después del toque
- `hoja-movimiento-reducido-1350ms.png`: hoja, Día, movimiento reducido, 1350 ms después del toque
- `hoja-teclado-400-200.png`: hoja, Día, texto al 200 %, 360 × 400, campo enfocado, botón llevado a la vista
- `hoja-teclado-800-200.png`: hoja, Día, texto al 200 %, 360 × 800, campo enfocado, botón llevado a la vista
- `limites-buscador-dia.png`: buscador, Día, límites táctiles marcados
- `limites-aviso-dia.png`: aviso, Día, límites táctiles marcados
- `limites-guardado-dia.png`: guardado, Día, límites táctiles marcados
- `limites-pildoras-dia.png`: pildoras, Día, límites táctiles marcados

## Palabras partidas o fuera de la pantalla

Revisa cada palabra (`brokenWords`) y cada caja visible de toda la página, con el pie fijo y lo que flota (ícono, botón,
campo): ninguna puede salirse de los 360 px, y todo control activo mide 48 × 48 o más.

- Ninguna.

## Comprobaciones de interacción (Edge)

- PASS · Aviso sobre el pie, Día: aviso de y=649 a 715; «Cobrar» de y=736 a 788
- PASS · Aviso sobre el pie, Noche: aviso de y=649 a 715; «Cobrar» de y=736 a 788
- PASS · Aviso sobre el pie, Día al 200 %: aviso de y=417 a 607; «Cobrar» de y=728 a 788
- PASS · Aviso sobre el pie, Noche al 200 %: aviso de y=417 a 607; «Cobrar» de y=728 a 788
- PASS · Confirmación con el borrado en curso: «Borrando…» visible; tras «Cancelar», ×, velo y Escape la hoja sigue abierta
- PASS · Confirmación al terminar el borrado: la hoja se cierra sola al cumplirse la promesa
- PASS · Borrado que falla (Z): antes 0; al fallar 1 («No se pudo borrar. Revisa la conexión e inténtalo otra vez.», debajo del botón); al reintentar 0; al fallar otra vez 1
- PASS · Borrado que falla (Z) al 200 %: antes 0; al fallar 1 («No se pudo borrar. Revisa la conexión e inténtalo otra vez.», debajo del botón); al reintentar 0; al fallar otra vez 1
- PASS · Buscador al 200 %, Día: lupa 20 px, texto 222 px, × de 48 px que termina en x=339
- PASS · Buscador al 200 %, Noche: lupa 20 px, texto 222 px, × de 48 px que termina en x=339
- PASS · Escala real al 200 % (texto de 13): 13 px → 26 px, ×2.00
- PASS · Escala real al 200 % (botón de 16): 16 px → 32 px, ×2.00
- PASS · Barra de navegación: Cotizar, Pedidos, Clientas, Catálogo, Ajustes; separación mínima 11.3 px; 1 renglón
- PASS · Barra de navegación al 200 %: Cotizar, Pedidos, Clientas, Catálogo, Ajustes; separación mínima 11.3 px; 1 renglón
- PASS · Agenda al 100 %: la modalidad se quita antes que el nombre: «Florista ficticia» entera, modalidad visible, 2 renglones; «Clienta ficticia» entera, modalidad visible, 2 renglones; «Destinataria ficticia» cortada en 84 px, modalidad quitada, 2 renglones
- PASS · Agenda al 110 %: la modalidad se quita antes que el nombre: «Florista ficticia» entera, modalidad visible, 2 renglones; «Clienta ficticia» entera, modalidad visible, 2 renglones; «Destinataria ficticia» en el tercer renglón entera, modalidad sin, 3 renglones
- PASS · Agenda al 120 %: la modalidad se quita antes que el nombre: «Florista ficticia» entera, modalidad visible, 2 renglones; «Clienta ficticia» entera, modalidad visible, 2 renglones; «Destinataria ficticia» entera, modalidad visible, 4 renglones
- PASS · Agenda al 130 %: la modalidad se quita antes que el nombre: «Florista ficticia» entera, modalidad visible, 2 renglones; «Clienta ficticia» entera, modalidad visible, 2 renglones; «Destinataria ficticia» entera, modalidad visible, 4 renglones
- PASS · Agenda al 140 %: la modalidad se quita antes que el nombre: «Florista ficticia» entera, modalidad visible, 2 renglones; «Clienta ficticia» entera, modalidad visible, 2 renglones; «Destinataria ficticia» entera, modalidad visible, 5 renglones
- PASS · Agenda al 145 %: la modalidad se quita antes que el nombre: «Florista ficticia» entera, modalidad visible, 2 renglones; «Clienta ficticia» entera, modalidad visible, 2 renglones; «Destinataria ficticia» entera, modalidad visible, 5 renglones
- PASS · Agenda al 150 %: la modalidad se quita antes que el nombre: «Florista ficticia» entera, modalidad visible, 3 renglones; «Clienta ficticia» entera, modalidad visible, 2 renglones; «Destinataria ficticia» entera, modalidad visible, 5 renglones
- PASS · Agenda al 160 %: la modalidad se quita antes que el nombre: «Florista ficticia» entera, modalidad visible, 3 renglones; «Clienta ficticia» entera, modalidad visible, 2 renglones; «Destinataria ficticia» entera, modalidad visible, 5 renglones
- PASS · Agenda al 170 %: la modalidad se quita antes que el nombre: «Florista ficticia» entera, modalidad visible, 4 renglones; «Clienta ficticia» entera, modalidad visible, 2 renglones; «Destinataria ficticia» entera, modalidad visible, 7 renglones
- PASS · Agenda al 180 %: la modalidad se quita antes que el nombre: «Florista ficticia» entera, modalidad visible, 4 renglones; «Clienta ficticia» entera, modalidad visible, 3 renglones; «Destinataria ficticia» entera, modalidad visible, 7 renglones
- PASS · Agenda al 190 %: la modalidad se quita antes que el nombre: «Florista ficticia» entera, modalidad visible, 5 renglones; «Clienta ficticia» entera, modalidad visible, 3 renglones; «Destinataria ficticia» entera, modalidad visible, 7 renglones
- PASS · Agenda al 200 %: la modalidad se quita antes que el nombre: «Florista ficticia» entera, modalidad visible, 5 renglones; «Clienta ficticia» entera, modalidad visible, 3 renglones; «Destinataria ficticia» entera, modalidad visible, 7 renglones
- PASS · Avisos en Día: «Pago de $480.00 anotado · Saldo $0.00» 2 renglones; «Ramo Luna archivado» 1 renglón; «Ramo Luna archivado con 2 cotizaciones» 2 renglones; «Ramo Luna archivado con sus 2 cotizaciones enviadas» 2 renglones
- PASS · Avisos en Noche: «Pago de $480.00 anotado · Saldo $0.00» 2 renglones; «Ramo Luna archivado» 1 renglón; «Ramo Luna archivado con 2 cotizaciones» 2 renglones; «Ramo Luna archivado con sus 2 cotizaciones enviadas» 2 renglones
- PASS · Avisos en Día al 200 %: «Pago de $480.00 anotado · Saldo $0.00» 3 renglones; «Ramo Luna archivado» 2 renglones; «Ramo Luna archivado con 2 cotizaciones» 3 renglones; «Ramo Luna archivado con sus 2 cotizaciones enviadas» 4 renglones
- PASS · Enter repetido durante el guardado: seis Enter seguidos → «Pagos anotados: 1»; al terminar, otro Enter → «Pagos anotados: 2»
- PASS · Confirmación que sale (F): borrados programados: 1 (clics en y=706 a partir de los 4,008 ms)
- PASS · Hoja con poco alto (G), 360 × 400 al 200 %: «Registrar $480.00 en efectivo» de y=240 a 388
- PASS · Hoja con poco alto (G), 360 × 800 al 200 %: «Registrar $480.00 en efectivo» de y=640 a 788
- PASS · Enter mantenido en una acción síncrona (H): tecla mantenida → «Ramos sumados: 1»; cuatro pares con repeat → «Ramos sumados: 1»; otra pulsación → «Ramos sumados: 2»
- PASS · Fundido reducido (sistema): 18 cuadros intermedios; opaca a los 132 ms (5:0.00 23:0.10 45:0.29 68:0.48 92:0.67 115:0.86 137:1.00 160:1.00 182:1.00 205:1.00 228:1.00 250:1.00 273:1.00 296:1.00 319:1.00)
- PASS · Fundido reducido (URL): 19 cuadros intermedios; opaca a los 134 ms (6:0.00 24:0.10 47:0.30 69:0.48 93:0.69 117:0.88 140:1.00 164:1.00 186:1.00 209:1.00 232:1.00 256:1.00 280:1.00 301:1.00 325:1.00)
- PASS · Foco dentro de la hoja (hoja): 16 Tab y Shift+Tab: 0 fuera; recorrió Cerrar, Importe, Registrar $480.00 en efectivo
- PASS · Foco dentro de la hoja (confirmacion): 16 Tab y Shift+Tab: 0 fuera; recorrió Cerrar, Borrar Ramo Luna, Cancelar

## Límites táctiles (E12)

- Borrar búsqueda: 48 × 48 (PASS)
- Deshacer: Pago de $480: 96 × 48 (PASS)
- Guardado: 83 × 48 (PASS)
- Sin conexión · 2 solo aquí: 174 × 48 (PASS)
- Estado: En camino: 320 × 56 (PASS)

## Texto recortado dentro de un campo

No se sale de la pantalla: el campo lo corta con «…». Se anota para que se vea.

- campo-dia-200: «Destinataria ficticia» (recortado dentro del campo)
- campo-noche-200: «Destinataria ficticia» (recortado dentro del campo)
- pildoras-dia: «Destinataria ficticia» (truncado), «· Recoge en tienda» (truncado)
- pildoras-noche: «Destinataria ficticia» (truncado), «· Recoge en tienda» (truncado)
- importe héroe al 200 %: 44.2 px y 212 px de ancho; sin tope (68 px) mediría unos 326 px de los 320 disponibles
