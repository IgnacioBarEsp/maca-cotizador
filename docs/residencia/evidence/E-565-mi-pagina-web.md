# Mi página del taller · #565

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/565) · [Galería](../ux/11-galeria.md) · [Recorridos](../ux/10-flujos.md) · [Diseño](../../../openspec/changes/connect-workshop-page-web-v117/design.md).

## Elección previa

P-119. Mi página web v1.17: réplica del HTML v1.17 (v1.17 único diseño). La pantalla sigue `design.md` y las funciones puras de `page117.ts` y `page-prices117.ts`; no se copiaron archivos privados al repositorio. El registro de flujos es F-26 (P-119) y las retiradas de reseña y publicación quedan en `guarded` con «Deshacer»; «Quitar foto» solo cambia el borrador hasta «Guardar cambios».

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

## Pendiente

- Hot-patches 1 a 3 de `hot-patch.md` (`dictionary.ts`, `sync.ts`, `retention.ts`) y configuración de despliegue del parche 4: no se tocaron en este encargo. Mientras falte el parche 1, el servidor rechaza `page117` y `pagePosts117` como campos desconocidos; la app ya los valida con las funciones compartidas.
- Tareas 3.2, 4.1, 4.2 y 5.1: función de Pages y lectura en la landing, prueba entre sesiones, QA visual en WebKit/Edge y revisión adversarial independiente.

## Revisión independiente (tarea 5.1), vuelta 2

La revisión confirmó que no hay fuga de datos ni XSS. Dejó 1 Blocker, 5 Major y 14 Minor; se corrigieron el Blocker, los 5 Major y 7 Minor.

- **B1:** `app.js` vuelve a pintar el catálogo del paquete con `loadCatalog`, que llena `catalogById`, sin esperar a Mi página; la respuesta se aplica encima al llegar. Los ramos del hero (`[data-open-ramo]`) abren su ficha. Prueba: `landing-pagina-datos.test.ts` y humo local con datos ficticios (ficha de Evy con su precio publicado).
- **M1:** con el secreto compartido (`PAGINA_API_SECRETO` en Pages y `PUBLIC_PAGE_PROXY_SECRET` en el Worker) la función reenvía la IP de la visitante y el Worker la acepta solo en las dos rutas públicas; sin secreto todo sigue igual. Las fotos de `/datos/img` vuelven a la del paquete si no cargan. Pruebas: `public-page.test.ts` y `landing-datos-function.test.ts`.
- **M2:** caché en KV por revisión de los registros con TTL de 300 s, para el JSON y las llaves permitidas. Se usó 300 y no 60 s: con 60, una visita por minuto todo el día gastaría 1,440 de las mil escrituras gratuitas de KV que también usan las fotos. Prueba: la segunda lectura no vuelve a recorrer cotizaciones ni pedidos.
- **M3:** las entradas se separan por tipo; solo redes conserva `blog.json`, solo blog conserva `publicaciones.json` y el blog ya no sale dos veces. Prueba y humo local.
- **M4:** Mi página guarda con `datesChange117` y su propio criterio de qué relanzar (`pageSaveFailure117`): conflicto, revisión obsoleta y validación llegan a la pantalla; Fechas no cambia. Prueba de cableado en `connectedQuote117.test.ts`.
- **M5:** «Vista previa», «Girar el ramo» y «Probar 3D» abren `EXPO_PUBLIC_LANDING_URL` (por defecto `https://maca-floreria.pages.dev/`). Prueba en `connectedQuote117.test.ts`.
- **Minor corregidos:** una sola lectura del JSON por visita; tope de la lectura aunque falte `AbortController` y `AbortController` en la función de Pages (2.5 s); 404 a una ruta ajena, 405 con `Allow` a otro método y HEAD; enlaces de redes revisados otra vez al pintar (https y hosts permitidos); el límite público antes de `guardIsolatedWorkshop`; F-21 corregido a F-26 (F-22 es Reglas y precios, #549); la tarjeta sin foto usa el sello de MACA.

### Pendiente de la vuelta 2

- Los otros 7 Minor de la revisión: este encargo no trajo su lista; quedan para la siguiente vuelta, con su motivo en la revisión.
- Crear el secreto compartido (gate en «Te espera a ti» de `design.md`). Sin él, las visitas por Pages siguen en una sola cubeta de 60 por minuto.
- Con Mi página lenta, catálogo y vitrina 3D esperan lo que quede del tope de 3 s (N1 de la re-revisión v2).
- El sello de MACA como respaldo de una tarjeta sin foto es un ajuste visible: su captura antes y después va en la QA de la tarea 4.2.

## Re-revisión v2

Otra silla dio 0 Blocker, 0 Major y 11 Minor. Se corrigieron 6 y se aceptaron 6 (N2 corrige solo un comentario).

- **m5:** con reseñas publicadas, `renderResenasPublicadas` cambia solo las tarjetas. Las secciones de capturas del paquete (`data-resenas-paquete`) ceden su lugar una sola vez y la navegación del apartado (`chapter-next`: Redes y Volver a los ramos) se conserva, también si la vista se arma ya con reseñas publicadas. Prueba con DOM falso en `landing-pagina-datos.test.ts`.
- **m8:** una sola regla para «Agregar de redes», que enlaza publicaciones: `normalizeSocialUrl117`/`isSocialUrl117` (`page117.ts`) y `enlaceRed` (`pagina-datos.js`). Instagram `/p/`, `/reel/` o `/<usuario>/p|reel/<código>/`. Facebook `posts`, `videos`, `reel`, `share`, `watch?v=`, `photo?fbid=`, `photo.php`, `permalink.php` y `story.php`, con solo `v`, `fbid`, `story_fbid` e `id`. La forma canónica va sin hash ni parámetros ajenos. Perfiles, `l.php`, `profile.php`, `sharer` y diálogos se rechazan. La app guarda la forma canónica, y la tabla de `social-url117.test.ts` corre contra las dos reglas. Una primera versión de este commit pedía perfiles por un error del encargo; se rehízo con la regla de publicaciones del diseño, ampliada en `design.md`.
- **N1:** el catálogo se pinta una sola vez. `catalogById` se llena con el paquete en cuanto llega `ramos.json` (B1 se conserva) y la cuadrícula sigue con su esqueleto de `index.html` (L-03 B, sin pulso con movimiento reducido). Con Mi página se pinta ya ordenada y sin ocultos; si no llega en 3 s o falla, con el paquete. Un filtro elegido durante el esqueleto se aplica en esa única pintura. Prueba: el `init` real de `app.js` con dependencias falsas en los tres casos.
- **N4:** `deploy-qa.yml` fija `EXPO_PUBLIC_LANDING_URL=https://maca-floreria.pages.dev/` junto a las otras `EXPO_PUBLIC_*`. La landing no abre un ramo por dirección (ni hash ni query), así que «Girar el ramo» y «Probar 3D» abren la raíz. Prueba en `produccion-flujos.test.mjs`.
- **N3:** antes de migrar, la publicación lee los nombres de secretos del Worker y, si falta `PUBLIC_PAGE_PROXY_SECRET`, deja `::warning::` y una línea en el resumen sin fallar. Si no puede leer la lista, también avisa. Nunca imprime valores. `PAGINA_API_SECRETO` de Pages no tiene flujo de publicación que lo lea, y el aviso lo nombra. Prueba con un `wrangler` falso en `produccion-flujos.test.mjs`.
- **HEAD:** `[[ruta]].js` responde HEAD con el estado y las cabeceras de GET, sin cuerpo, y cancela el cuerpo del Worker sin leerlo. El Worker solo contesta GET. Prueba en `landing-datos-function.test.ts`.
- **Revisión visual (08):** son ajustes, sin cambio de flujo: la navegación restaurada en Reseñas y una espera del esqueleto de hasta 3 s. Los textos del enlace de redes en la app no cambian. Las capturas de antes y después van en la QA de la tarea 4.2.

- **Pruebas:** `npx tsc --noEmit` en app, shared y server: PASS. `npx vitest run`: shared PASS (51 archivos, 780 pruebas, con las de la landing), server PASS (37 archivos, 388 pruebas) y app PASS (215 archivos, 2666 pruebas). `npx vitest run src/flows`: PASS (11). `node --test` de `product/server/scripts`: 175 PASS, 1 SKIP y 4 FAIL de `produccion-codex.test.mjs`. Esos 4 FAIL son del entorno: el equipo no tiene `keytool`, y ni la prueba ni los flujos de APK que lee cambiaron. El aviso de workerd «code had hung» es el WARN ya clasificado en E-054.

### Minor aceptados (v2)

- **m3:** glb por slug en choque. Solo pasa si dos ramos publicados comparten slug, y el efecto es visual: un ramo gira con el modelo del otro, sin exponer datos.
- **m9:** tope de 32 KiB. Es el tope general de cada registro (`RECORD_MAX_BYTES`, `dictionary.ts`) y cambiarlo toca a todos. Si los dos campos de 16 KiB llegan juntos al máximo, el servidor rechaza el guardado (`registro:tamaño`) en vez de guardarlo a medias.
- **m10:** colaboradora sin catálogo bloqueada por `imageKeys`. Es lo correcto por permisos, con mensaje claro.
- **m12:** `PUBLIC_PAGE_WORKSHOP` va fijo en `deploy-qa.yml` porque el piloto tiene un solo taller (D-063).
- **m13:** la prueba del cableado de `app.js` es por regex. La cubre la e2e de la landing.
- **N2:** se corrigió el comentario de `PUBLIC_PAGE_KV_TTL` (y la misma frase de `design.md`): una escritura por revisión vista, como máximo una cada 300 s por revisión.

## Recuperación

Si algo de Mi página no debe verse, ocultar el ramo, reseña o publicación en la app y volver a guardar; lo oculto se conserva y sale de la respuesta pública. Si el guardado falla, recargar y aplicar de nuevo la operación. Ver [límites](../descartadas.md).
