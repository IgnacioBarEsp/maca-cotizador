# E-068 — Esqueleto de carga en la landing y en la app, L-03 y P-14

El 11 de diciembre de 2026 se propuso el [cambio #269 `add-skeleton-loading`](../../../openspec/changes/archive/2026-12-11-add-skeleton-loading/design.md)
en la rama `nube/skeleton-loading`, desde `main` `34edca9` (la landing publicada). Lo hizo un agente en la nube, sin
navegador ni teléfono. El orquestador lo comprobó en Edge y lo cerró.

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Tipos de la app | PASS | `npx tsc --noEmit` en `product/app`, salida 0. |
| Pruebas de la app | PASS | Tras traer `main`: `npm test` con vitest 66 archivos y 814 pruebas, más 15 de 15 en `node --test`. `skeletonState.test.ts` (9): los 300 ms, la foto gana, quieto hasta 1 s y sin pulso con menos movimiento, bloque oculto al lector, color sólido, contrato de `Photo` y de quienes la llaman, y que no se usa en guardar ni en sincronizar. `http-transport.test.ts` (2 nuevas): un cuerpo que se queda a medias se corta a los 30 s (falla con el código anterior) y una foto completa llega igual. |
| Estados de Redes | PASS | Prueba con jsdom fuera del repositorio sobre el bloque de `landings.js`, con plazos acortados: 29 de 29. Origen ajeno ignorado, iframe fuera del teclado hasta estar lista, `MEASURE` del iframe propio pasa a lista, Facebook al cargar, error al vencer el plazo, `aria-busy` hasta la última, un solo anuncio aunque la cuadrícula se vuelva a pintar, respuesta tardía gana, una sola salida por tarjeta fuera del espacio de la vista previa, plazo en pausa con la pestaña oculta, falla de `embed.js` solo en Instagram, la tarjeta no alcanzada no retrasa el anuncio, aviso cuando todo falla, `script` fallido quitado y reintento con uno nuevo, `embed.js` pedido sin esperar la lista y tope de 8 s a `publicaciones.json`. |
| Catálogo de la landing | PASS | Prueba en Node sobre la carga de `app.js`: 6 de 6. Los ramos llegan sin esperar `modelos3d.json`, cada archivo tiene tope (respaldo si `ramos.json` no responde) y los modelos completan el mismo ramo al llegar, también el botón de 3D de un ramo ya abierto. Sin JavaScript la cuadrícula no reserva altura. |
| Paquete de la landing | PASS con las mismas fallas que `main` | `node landing/qa-paquete.mjs landing`: pasan 404, CSP, Search Console y conteos (20 ramos, 17 textos sin JavaScript). Fallan referencias, archivos internos e imagen para compartir igual que en `main`, porque las fotos no están en Git. |
| Sintaxis | PASS | `node --check` en `app.js` y `landings.js`. |
| OpenSpec | PASS | `npm run openspec:validate`: 20 de 20. |
| Redes en Edge, con Instagram y Facebook reales | PASS | A 360 × 800 y 1280 × 800, el alto de la página es el mismo antes y después de que llegan las publicaciones (9,775 y 3,824 px). |
| Redes en Edge, con las dos redes bloqueadas | PASS | Primero la silueta y, pasado el plazo, «La vista previa no cargó. Puedes verla con «Abrir en Instagram», aquí abajo.» El alto no cambia. |
| Foto lenta en la app | PASS | Catálogo a 360 y 320 px con una foto ficticia retrasada 3.5 s: marco en su color, silueta y foto, sin mover la pantalla ni desbordar. |
| Recorridos de la app en Edge | PASS | 20 de 20, a 360 y 320 px, con texto al 100 % y 200 %. |
| Lector de pantalla y medición en teléfono | SKIP | Van en el lote del S21 ([#254](https://github.com/IgnacioBarEsp/maca-cotizador/issues/254)). |

### Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | L-03 B y P-14 B ([galería](../ux/11-galeria.md#pantallas)). Una sola salida por tarjeta: la pidió Ignacio. |
| Huecos y distancia | El esqueleto ocupa el lugar exacto de lo que viene: publicación con foto 4:5 (Facebook, 350 × 585), tarjeta del catálogo, marco de la foto. No agrega márgenes. |
| Alcance de los patrones | Un patrón nuevo, el bloque de esqueleto, solo mientras se espera. No se usa al guardar ni al sincronizar. |
| Símbolos | Ninguno nuevo. El error usa texto y un enlace subrayado de 48 px de alto. |
| Familia | Color de la tinta de cada atmósfera a baja opacidad en la landing; `color.skeleton` sólido, cercano al marco de la foto, en la app. |

## Revisión adversarial

| Revisión | Hallazgos | Cierre |
|---|---|---|
| Rama en `ae12aaf`, Codex por encargo del orquestador | 0 Blocker, 5 Major, 4 Minor | Corregidos en la rama: lista en falso (enlace al perfil fijo), saltos (altura por formato), foco del iframe, plazo de la foto sobre la descarga completa, catálogo sin esperar modelos y con topes; un solo anuncio, sin hueco sin JavaScript, plazo en pausa con la pestaña oculta. Diseño: B en las dos; en la app el bloque entra quieto y pulsa tras 1 s. |
| Rama en `e4d9d8e`, otro agente de Claude en contexto limpio, solo lectura | 0 Blocker, 2 Major, 6 Minor | Corregidos tras traer `main` `5332fde` con fusión normal (3 conflictos resueltos conservando los dos lados): ocupado y anuncio solo con tarjetas cuyo plazo arrancó, aviso cuando todo falla, `embed.js` sin esperar la lista y con reintento, tope a la lista, 3D en un diálogo abierto. Diseño: una sola salida por tarjeta (Ignacio); el recorte de unos 6 px de Instagram se acepta. Quedan como detalles la doble espera de `Photo` y las pruebas por texto. |
| Rama en `cef13cb`, el orquestador | 0 Blocker, 0 Major | Lectura de las correcciones, capturas y recorridos en Edge. La segunda vuelta de Codex se interrumpió por su cuota. |

## Pendientes

- Medir en un teléfono cuánto tarda una foto y escuchar el lector de pantalla (#254).
- Los marcos de Instagram miden 615 a 648 px y las publicaciones reales, de 594 a 643: algún pie pierde unos 6 px. Se acepta porque no tapa nada.
- El arranque de la app («Abriendo MACA…») sigue igual, por decisión.

## Rollback

Revertir los commits de la rama. La landing vuelve con republicar el paquete anterior; la app no guarda datos nuevos.
