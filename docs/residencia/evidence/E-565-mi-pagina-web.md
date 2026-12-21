# Mi página del taller · #565

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/565) · [Galería](../ux/11-galeria.md) · [Recorridos](../ux/10-flujos.md) · [Diseño](../../../openspec/changes/connect-workshop-page-web-v117/design.md).

## Elección previa

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-119. Mi página web v1.17: réplica del HTML v1.17, el único diseño aprobado. |
| Huecos | En la vista previa local, una sección vacía dice «Pronto tendremos ramos para mostrar.», «Pronto compartiremos más reseñas.» o «Aún no hay publicaciones aquí.». En la landing, la sección sin nada publicado conserva lo del paquete, y sin Mi página siguen sus JSON fijos. Un ramo publicado sin foto lleva el sello de MACA. |
| Alcance | Inicio con «Vista previa» y «Precios «Desde»», cinco secciones con mostrar u ocultar y sus editores, y la lectura pública en la landing. «Probar publicación» y «Restablecer» no se replican. |
| Símbolo | Cada fila lleva su miniatura y «Visible» u «Oculto». En la landing, cada entrada de redes lleva «Ver en Instagram» o «Ver en Facebook». |
| Familia | La app conserva la familia de Más y de Compras: filas con miniatura, «Volver», «Guardar cambios» y avisos arriba. La landing conserva sus propias tarjetas, vistas y navegación. |
| v1.17 · catálogo | Igual: foto, nombre, estilo y filtros Todos, Redondo y Abierto. Se acepta el precio «Desde $650» sin «MXN» ni «Envío aparte», porque es de la landing cerrada el 9 de diciembre (`descartadas.md`, #565). |
| v1.17 · reseñas | Igual: «Clientes felices» y una tarjeta por imagen con su texto alternativo. Corregido: el subtítulo es «Mensajes auténticos de quienes ya enviaron un d'tallito.», como v1.17; decía «Reseñas compartidas por nuestras clientas.». Se acepta la navegación Redes y Volver a los ramos de la landing (`descartadas.md`). |
| v1.17 · redes | Corregido como v1.17: «Instagram · 10 dic 2026» con el formateador de las tarjetas del paquete, «Ver en Instagram» o «Ver en Facebook» y los filtros Todo, Blog del taller y Redes con el blog en la misma lista. Sin la nota de cookies de Meta, porque estas tarjetas no cargan nada de Meta. Sin entradas de redes, Redes sigue con el paquete (`descartadas.md`). |
| v1.17 · editor de la app | Corregido como v1.17: el error de validación sale junto a «Guardar cambios», recibe el foco cada vez y no ofrece «Recargar». «Recargar» queda para los fallos al cargar o guardar. |

P-119. Mi página web v1.17: réplica del HTML v1.17 (v1.17 único diseño). La pantalla sigue `design.md` y las funciones puras de `page117.ts` y `page-prices117.ts`; no se copiaron archivos privados al repositorio. El registro de flujos es F-26 (P-119) y las retiradas de reseña y publicación quedan en `guarded` con «Deshacer»; «Quitar foto» solo cambia el borrador hasta «Guardar cambios».

F-26. Los datos de las pruebas son ficticios. No se usan valores reales.

## Resultado

- Inicio «Mi página» con «Vista previa», nota de publicación, controles de «Precios «Desde»», las cinco filas con miniatura y conteos, y «¿Qué puedo cambiar?».
- Editores de Ramos y precios, Vitrina 3D, Fotos de Nosotras, Reseñas y Blog y redes, con mostrar u ocultar, campos, imágenes por el pipeline existente, vista previa local en `iframe` con `sandbox="allow-same-origin"` y los mensajes de estado de `page-prices117`.
- Más › Mi página y la ficha del ramo › «Ver en Mi página» (`pageEdit <id>`) abren Mi página; el guardado usa `loadPage117`/`savePage117` sobre la revisión leída, reaplica operaciones de lista y pregunta cuando ambos teléfonos cambiaron el mismo dato escalar, con el guard `datesLive117`/`datesWrite117` de #547.
- Sin permiso de catálogo la pantalla queda en solo lectura y Más explica el permiso en lugar de abrirla.
- «Probar publicación», «Restablecer página», «Restablecer apartado» y la nota del inicio de la demo se anotaron en `descartadas.md`; no se replican.

## Pruebas

- `npx tsc --noEmit` en `product/app` y `product/shared`: PASS.
- `npx vitest run src/ui/MyPage117.test.ts src/page/pageStore117.test.ts`: PASS (15 pruebas). Cubren inicio, vista previa local, editar y guardar, ocultar y mostrar, mensajes de precios con pausa por costo sin revisar, pregunta y aviso de revisión obsoleta y solo lectura sin permiso de catálogo.
- `npx vitest run src/ui/More117.test.ts`: PASS (2 pruebas). Cubren abrir Mi página desde Más y el aviso de permiso de catálogo.
- `npx vitest run` completo en `product/app`: PASS (194 archivos, 2455 pruebas).

## QA visual (tarea 4.2)

Desde D-063 el entorno de QA es la producción del taller, así que nada se publicó. La verificación se hizo en el laboratorio local con el paquete web 565-web-1, exportado de `6d9a9094`.

e2e: `product/app/scripts/test-workshop-quote-117.mjs` con el paso nuevo `MACA_PAGE_TEST=1`. El paso va a Más › Mi página y edita la descripción pública de un ramo. Después agrega una entrada de blog y una de redes. Un enlace `l.php` muestra «Pega el enlace de la publicación de Instagram o Facebook que empieza con https://.» y deja el borrador abierto. El enlace ficticio `https://instagram.com/p/Ensayo565/?igsh=ficticio` se guarda. Tras recargar, la prueba reabre Mi página y encuentra la descripción, las dos entradas y el enlace en su forma canónica `https://www.instagram.com/p/Ensayo565/`. Cada estado tiene su captura, y al 200 % las de Mi página también pasan la comprobación de desborde y de controles de 48 px.

| Navegador | Resultado |
|---|---|
| Edge 1366 × 850 | PASS |
| WebKit 390 × 844 | PASS en la segunda corrida. La primera falló fuera de Mi página: en la revisión de la cotización, `review-confirm` seguía habilitado justo después de poner una fecha vencida. Esa misma línea pasó en la corrida anterior y en la repetición. |
| WebKit con texto al 200 % | PASS |
| WebKit 390 × 844, 565-web-2 con las correcciones de v1.17 | PASS |

- WARN clasificado: en WebKit, `page.clock` de Preferencias inyecta su script en cada marco. La vista previa local (`iframe` con `sandbox` sin `allow-scripts`) lo bloquea, y WebKit lo anota como error de consola. Con solo Mi página no aparece; con Preferencias y Mi página se repite. Por eso el paso va antes de Preferencias. La vista previa de la app no lleva scripts.
- Landing: un servidor local sirvió `landing/` con un `pagina.json` ficticio de 3 ramos (uno sin foto), 3 reseñas y 2 entradas de redes y 1 de blog, en WebKit 390 × 844. El catálogo se pintó una sola vez: 3 tarjetas en un lote, `aria-busy` de true a false y una sola petición de `pagina.json`. Reseñas mostró las 3 tarjetas publicadas, sin las del paquete, con la navegación Redes y Volver a los ramos. Redes mostró «Abrir en Instagram» hacia `https://www.instagram.com/p/Ensayo565/` y «Abrir en Facebook» hacia `https://www.facebook.com/watch/?v=1234567890`, sin `iframe`. La entrada del blog apareció en «Blog de MACA». El control, sin `pagina.json` (404), pintó los 22 ramos del paquete y conservó la misma navegación.
- WARN clasificado: hubo dos 404 de `assets/ramos-norm/600/*.webp`. La variante de 600 px falta en los recursos locales ignorados de este equipo, y no depende de Mi página.
- Comparación: la vista previa de Mi página del HTML v1.17 se abrió en WebKit 390 × 844 en sus secciones de ramos, reseñas y redes. Las diferencias están en la tabla del inicio, y nada del HTML se copió al repositorio.
- Referencias locales en `contraste-1214-20261217` de la máquina de ensayo; las capturas no están en el repositorio. Capturas: `565-shots-edge-1`, `565-shots-webkit-1` y `565-shots-zoom-1` (`workshop-quote-117-*-page-*.png`), `565-landing-webkit-1` (`landing-565-*` y el control `landing-paquete-*`) y `565-v117-webkit-1`. Registros: `565-e2e-edge-1.log`, `565-e2e-webkit-1.log` y `565-e2e-zoom-1.log`.
- Correcciones de v1.17, en un segundo commit: el paquete 565-web-2 pasó en WebKit. El paso de Mi página ahora comprueba que el error del enlace sale junto a «Guardar cambios», con foco y sin «Recargar». Landing en WebKit 390 × 844: tarjetas «Blog del taller · 12 dic 2026», «Instagram · 10 dic 2026» y «Facebook · 8 dic 2026», con «Ver en Instagram» y «Ver en Facebook». Filtros Todo, Blog del taller y Redes: «Blog del taller» deja solo la entrada del blog y «Redes» las dos de redes. Sin «Blog de MACA» aparte, sin nota de cookies y sin `iframe` ni scripts de Meta. La dirección `#blog` abre Redes con «Blog del taller» elegido. Capturas `565-shots-webkit-2` y `565-landing-webkit-2`; registros `565-e2e-webkit-2.log` y `565-landing-webkit-2.log`.
- Pruebas: `npx tsc --noEmit` en `product/app` y `product/shared`: PASS. `npx vitest run`: app PASS (215 archivos, 2667 pruebas) y shared PASS (51 archivos, 781 pruebas). Las de la landing pasaron (94), y `npx vitest run src/flows` también (11).

## Revisión adversarial (tarea 5.1)

Dos vueltas de código y diseño en otra silla. v1: 1 Blocker, 5 Major y 14 Minor. v2: 0 Blocker, 0 Major y 11 Minor, cerrada con 6 corregidos y 6 aceptados.

### v1

La revisión confirmó que no hay fuga de datos ni XSS. Dejó 1 Blocker, 5 Major y 14 Minor; se corrigieron el Blocker, los 5 Major y 7 Minor. Los otros 7 volvieron en la v2 como m3, m5, m8, m9, m10, m12 y m13.

- **B1:** `app.js` vuelve a pintar el catálogo del paquete con `loadCatalog`, que llena `catalogById`, sin esperar a Mi página; la respuesta se aplica encima al llegar. Los ramos del hero (`[data-open-ramo]`) abren su ficha. Prueba: `landing-pagina-datos.test.ts` y humo local con datos ficticios (ficha de Evy con su precio publicado).
- **M1:** con el secreto compartido (`PAGINA_API_SECRETO` en Pages y `PUBLIC_PAGE_PROXY_SECRET` en el Worker) la función reenvía la IP de la visitante y el Worker la acepta solo en las dos rutas públicas; sin secreto todo sigue igual. Las fotos de `/datos/img` vuelven a la del paquete si no cargan. Pruebas: `public-page.test.ts` y `landing-datos-function.test.ts`.
- **M2:** caché en KV por revisión de los registros con TTL de 300 s, para el JSON y las llaves permitidas. Se usó 300 y no 60 s: con 60, una visita por minuto todo el día gastaría 1,440 de las mil escrituras gratuitas de KV que también usan las fotos. Prueba: la segunda lectura no vuelve a recorrer cotizaciones ni pedidos.
- **M3:** las entradas se separan por tipo; solo redes conserva `blog.json`, solo blog conserva `publicaciones.json` y el blog ya no sale dos veces. Prueba y humo local.
- **M4:** Mi página guarda con `datesChange117` y su propio criterio de qué relanzar (`pageSaveFailure117`): conflicto, revisión obsoleta y validación llegan a la pantalla; Fechas no cambia. Prueba de cableado en `connectedQuote117.test.ts`.
- **M5:** «Vista previa», «Girar el ramo» y «Probar 3D» abren `EXPO_PUBLIC_LANDING_URL` (por defecto `https://maca-floreria.pages.dev/`). Prueba en `connectedQuote117.test.ts`.
- **Minor corregidos:** una sola lectura del JSON por visita; tope de la lectura aunque falte `AbortController` y `AbortController` en la función de Pages (2.5 s); 404 a una ruta ajena, 405 con `Allow` a otro método y HEAD; enlaces de redes revisados otra vez al pintar (https y hosts permitidos); el límite público antes de `guardIsolatedWorkshop`; F-21 corregido a F-26 (F-22 es Reglas y precios, #549); la tarjeta sin foto usa el sello de MACA.

### v2

Otra silla dio 0 Blocker, 0 Major y 11 Minor. Se corrigieron 6 y se aceptaron 6 (N2 corrige solo un comentario).

- **m5:** con reseñas publicadas, `renderResenasPublicadas` cambia solo las tarjetas. Las secciones de capturas del paquete (`data-resenas-paquete`) ceden su lugar una sola vez y la navegación del apartado (`chapter-next`: Redes y Volver a los ramos) se conserva, también si la vista se arma ya con reseñas publicadas. Prueba con DOM falso en `landing-pagina-datos.test.ts`.
- **m8:** una sola regla para «Agregar de redes», que enlaza publicaciones: `normalizeSocialUrl117`/`isSocialUrl117` (`page117.ts`) y `enlaceRed` (`pagina-datos.js`). Instagram `/p/`, `/reel/` o `/<usuario>/p|reel/<código>/`. Facebook `posts`, `videos`, `reel`, `share`, `watch?v=`, `photo?fbid=`, `photo.php`, `permalink.php` y `story.php`, con solo `v`, `fbid`, `story_fbid` e `id`. La forma canónica va sin hash ni parámetros ajenos. Perfiles, `l.php`, `profile.php`, `sharer` y diálogos se rechazan. La app guarda la forma canónica, y la tabla de `social-url117.test.ts` corre contra las dos reglas. Una primera versión de este commit pedía perfiles por un error del encargo; se rehízo con la regla de publicaciones del diseño, ampliada en `design.md`.
- **N1:** el catálogo se pinta una sola vez. `catalogById` se llena con el paquete en cuanto llega `ramos.json` (B1 se conserva) y la cuadrícula sigue con su esqueleto de `index.html` (L-03 B, sin pulso con movimiento reducido). Con Mi página se pinta ya ordenada y sin ocultos; si no llega en 3 s o falla, con el paquete. Un filtro elegido durante el esqueleto se aplica en esa única pintura. Prueba: el `init` real de `app.js` con dependencias falsas en los tres casos.
- **N4:** `deploy-qa.yml` fija `EXPO_PUBLIC_LANDING_URL=https://maca-floreria.pages.dev/` junto a las otras `EXPO_PUBLIC_*`. La landing no abre un ramo por dirección (ni hash ni query), así que «Girar el ramo» y «Probar 3D» abren la raíz. Prueba en `produccion-flujos.test.mjs`.
- **N3:** antes de migrar, la publicación lee los nombres de secretos del Worker y, si falta `PUBLIC_PAGE_PROXY_SECRET`, deja `::warning::` y una línea en el resumen sin fallar. Si no puede leer la lista, también avisa. Nunca imprime valores. `PAGINA_API_SECRETO` de Pages no tiene flujo de publicación que lo lea, y el aviso lo nombra. Prueba con un `wrangler` falso en `produccion-flujos.test.mjs`.
- **HEAD:** `[[ruta]].js` responde HEAD con el estado y las cabeceras de GET, sin cuerpo, y cancela el cuerpo del Worker sin leerlo. El Worker solo contesta GET. Prueba en `landing-datos-function.test.ts`.
- **Revisión visual (08):** son ajustes, sin cambio de flujo: la navegación restaurada en Reseñas y una espera del esqueleto de hasta 3 s. Los textos del enlace de redes en la app no cambian. Las capturas de antes (control sin `pagina.json`) y después están en la QA de la tarea 4.2.

- **Pruebas:** `npx tsc --noEmit` en app, shared y server: PASS. `npx vitest run`: shared PASS (51 archivos, 780 pruebas, con las de la landing), server PASS (37 archivos, 388 pruebas) y app PASS (215 archivos, 2666 pruebas). `npx vitest run src/flows`: PASS (11). `node --test` de `product/server/scripts`: 175 PASS, 1 SKIP y 4 FAIL de `produccion-codex.test.mjs`. Esos 4 FAIL son del entorno: el equipo no tiene `keytool`, y ni la prueba ni los flujos de APK que lee cambiaron. El aviso de workerd «code had hung» es el WARN ya clasificado en E-054.

### Minor aceptados (v2)

- **m3:** glb por slug en choque. Solo pasa si dos ramos publicados comparten slug, y el efecto es visual: un ramo gira con el modelo del otro, sin exponer datos.
- **m9:** tope de 32 KiB. Es el tope general de cada registro (`RECORD_MAX_BYTES`, `dictionary.ts`) y cambiarlo toca a todos. Si los dos campos de 16 KiB llegan juntos al máximo, el servidor rechaza el guardado (`registro:tamaño`) en vez de guardarlo a medias.
- **m10:** colaboradora sin catálogo bloqueada por `imageKeys`. Es lo correcto por permisos, con mensaje claro.
- **m12:** `PUBLIC_PAGE_WORKSHOP` va fijo en `deploy-qa.yml` porque el piloto tiene un solo taller (D-063).
- **m13:** la prueba del cableado de `app.js` es por regex. La cubre la e2e de la landing.
- **N2:** se corrigió el comentario de `PUBLIC_PAGE_KV_TTL` (y la misma frase de `design.md`): una escritura por revisión vista, como máximo una cada 300 s por revisión.

## Abierto después del archivo

- Crear el secreto compartido (gate en «Te espera a ti» de `design.md`). Sin él, las visitas por Pages comparten una sola cubeta de 60 por minuto.
- Con un enlace directo a Redes o a `#blog`, Redes arma primero el paquete y pide `embed.js` antes de que llegue Mi página. En ese caso la nota de cookies sigue, porque Meta ya se pidió (en la corrida, 1 pedido a Instagram). Para quitarla también ahí habría que esperar a Mi página antes de pedir `embed.js`, y eso cambia el plazo de las tarjetas de la landing (#269).

## Recuperación

Si algo de Mi página no debe verse, ocultar el ramo, reseña o publicación en la app y volver a guardar; lo oculto se conserva y sale de la respuesta pública. Si el guardado falla, recargar y aplicar de nuevo la operación. Reversión: quitar `PUBLIC_PAGE_WORKSHOP` del Worker o `PAGINA_API` de Pages; la landing vuelve a sus JSON fijos y lo guardado en Mi página queda sin efecto (`design.md`). Ver [límites](../descartadas.md).


## Revisión de datos legados y primer 3D · 20 de diciembre

En `76b29b6e`, guardar el primer 3D de un ramo oculto solo cambia su borrador. La portada conserva su catálogo estático aunque otro dispositivo haya cambiado los ajustes. Los ramos legados conservan su autoridad. La primera decisión explícita guarda ramo y marca global en el mismo lote con las dos revisiones leídas.

App 37/37, Worker 42/42 y dominio compartido 42/42. La revisión independiente cerró el Major de catálogo. El alta genérica de ramos por API conserva la compatibilidad con los metadatos legados. El alta normal de la app no emite esos metadatos.
