## Context

La landing es estática: `landings.js` escribe Redes al abrirla e inyecta `embed.js` de Instagram; el catálogo lo pinta
`app.js` desde `ramos.json`. La app guarda todo en el teléfono; las fotos se leen del almacén o bajan del servidor.

## Goals / Non-Goals

Que una espera real muestre la forma de lo que viene y que un error se vea como error. No se cambian textos, diseño de
las tarjetas ni cómo se guarda o sincroniza. No se toca el arranque de la app.

## Decisions

Elegido por delegación (agente en la nube). Galería: [L-03](../../../../docs/residencia/ux/11-galeria.md#pantallas) para la
landing y [P-14](../../../../docs/residencia/ux/11-galeria.md#pantallas) para la app. Variantes descritas en texto: no hubo
navegador para capturar a 360 × 800 desde la nube (ver «Pendientes»).

1. **L-03 · B, esqueleto con la forma de la publicación.** A (la casa): texto «Cargando vista previa…»; es lo que hoy se
   encima con el enlace de respaldo. C: esqueleto genérico de un solo bloque; no anticipa la forma y el salto al llegar
   es mayor. B dibuja encabezado (avatar y dos renglones), foto 4:5 y dos renglones, y la vista previa espera invisible
   debajo. Cada tarjeta tiene una sola salida, el botón «Abrir en Instagram» (o «Abrir en Facebook») del resumen, que
   lleva a esa publicación y está siempre visible: así hay salida aunque Instagram cargue una vista vacía y se marque
   como lista (Ignacio: «Deja solo una»; los enlaces al perfil ya están arriba de la página). Error: el esqueleto se
   quita y, en el mismo espacio, aparece «La vista previa no cargó. Puedes verla con «Abrir en Instagram», aquí abajo.»,
   sin repetir el enlace. Cada formato reserva una altura fija (Instagram: foto 4:5 al ancho de la tarjeta, tope 540 px,
   más 230 px de marco; Facebook: 585 px) que se conserva al cargar, al llegar y al fallar; si la vista previa de
   Instagram es más alta, se recorta abajo (unos 6 px en las capturas de Orquestador, aceptado). Mientras espera o si
   falló, el iframe queda fuera del teclado (`tabindex="-1"` e `inert`).
2. **Cuándo está lista una tarjeta.** Instagram manda `MEASURE` desde su iframe cuando lo mide; se toma ese mensaje,
   comprobando el origen y que venga del iframe de esa tarjeta. Respaldo: el `load` del iframe más 800 ms (Facebook, al
   `load`). El plazo de 12 s corre desde que la tarjeta entra en pantalla, para no marcar como error las de abajo que
   cargan perezosas, y se pausa con la pestaña oculta. Una respuesta tardía gana sobre el error. `embed.js` se pide en
   cuanto se pinta Redes, sin esperar `publicaciones.json` (que tiene tope de 8 s), y si falla se quita su `<script>`
   para que el siguiente intento cree uno nuevo.
3. **300 ms antes de mostrar.** El esqueleto entra con un fundido que empieza a los 300 ms; si los datos llegan antes no
   se ve nada (indicación de Orquestador).
4. **Pulso de opacidad, no brillo que se desplace.** Con `prefers-reduced-motion` (landing) o menos movimiento del
   teléfono o de Preferencias (app) queda quieto.
5. **Lector de pantalla.** Los bloques son decorativos (`aria-hidden`). En Redes la cuadrícula lleva `aria-busy` y el
   estado `#feed-status` dice «Cargando publicaciones…» y una sola vez «Mostrando N publicaciones.» al terminar, aunque
   `publicaciones.json` vuelva a pintar la cuadrícula; si todas fallaron, «…; las vistas previas no cargaron.». Solo
   cuentan las tarjetas a la vista cuyo plazo ya arrancó: una que la visitante no ha alcanzado no deja la cuadrícula
   ocupada. En el catálogo, `aria-busy` hasta pintar. El catálogo se pinta al
   llegar `ramos.json`, sin esperar `modelos3d.json`, y cada archivo tiene un tope de 8 s (respaldo: los ramos de
   siempre y ningún modelo). Si un ramo ya estaba abierto cuando llegan los modelos, su botón de 3D aparece entonces. En la app la foto vive dentro de una tarjeta con nombre, así que no se anuncia.
6. **P-14 · B, bloque de esqueleto en el marco de la foto.** A (la casa): el dibujo de respaldo mientras se lee, que
   después cambia por la foto y parece otro ramo. C: spinner en el marco; es ruido en una cuadrícula de 20 tarjetas.
   B: hasta 300 ms el marco queda en su color; después, un bloque sólido `color.skeleton` quieto, que solo pulsa si la
   espera pasa de 1 s. El dibujo sale solo cuando de verdad no hay foto. El plazo de 30 s de una descarga cubre el cuerpo
   completo, no solo las cabeceras: una descarga que se queda a medias se corta y la foto queda pendiente.
7. **Sin JavaScript** el esqueleto del catálogo se oculta y la cuadrícula no reserva altura (`<noscript>`), para no
   prometer una carga que no llegará ni dejar un hueco.

Regla de 08 que roza: 2 («sin cajas ni fondos»). El bloque es temporal y ocupa exactamente el lugar de la foto; no queda
a la vista con datos. `[Local]`.

## Risks / Trade-offs

- La altura de la vista previa de Instagram depende de la publicación (foto 1:1, 4:5 o reel). La altura fija evita el
  salto, a cambio de dejar aire bajo una foto 1:1 o recortar el pie de una vista más alta. El reel usa por ahora el mismo
  marco; se ajusta con las capturas.
- Si Meta cambia el mensaje `MEASURE`, la tarjeta pasa a «lista» por `load` + 800 ms.

## Pendientes

- Capturas a 360 × 800 de L-03 (cargando, lista, error) y P-14, y medir en un teléfono cuánto tarda una foto en leerse
  del almacén y en bajar del servidor. Desde la nube no hubo navegador ni teléfono.
- Crítica externa (Gemini, Codex o kimi): no disponible desde la nube.
- Issue de seguimiento: [#269](https://github.com/IgnacioBarEsp/maca-cotizador/issues/269).

## Migration Plan

Nada que migrar. Para volver, revertir los commits de la rama y, en la landing, republicar el paquete anterior.

## Evidencia local

Ver [E-068](../../../../docs/residencia/evidence/E-068-skeleton-loading-l03-p14.md): tipos y 714 pruebas de la app, 19 de 19
estados de Redes y 5 de 5 del catálogo con jsdom y Node, paquete de la landing igual que en `main` y OpenSpec válido.
Capturas y lector, en SKIP.
