## Context

Más enumera Mi página sin destino conectado en la web v1.17, y la ficha del ramo aplazó su enlace (#539). La página pública ya existe en `landing/`: es estática, se publica a mano en Cloudflare Pages y lee `ramos.json`, `modelos3d.json`, `blog.json` y `publicaciones.json`, que son fijos. El servidor no expone nada sin sesión. La variante visual es la del HTML v1.17 aprobado por Ignacio, como en los demás bloques web; se registra en la galería antes de programar.

Decisiones del orquestador que este diseño aplica: (a) «Probar publicación», «Restablecer página» y «Restablecer apartado» son de la demo y van a `descartadas.md`; (b) Mi página publica a la landing existente lo visible y aprobado, sin datos personales, por la vía mínima que se decide aquí; (c) el 3D usa la vía v2 del README de la landing y «Subir modelo 3D» solo enlaza un `.glb` ya preparado; (d) fotos y reseñas pasan por el pipeline de fotos existente, sin datos reales en el repositorio.

## Goals / Non-Goals

Una florista decide desde la app qué ramos se ven y con qué precio, qué ramo abre la vitrina 3D, qué fotos de Nosotras, reseñas y publicaciones se muestran, y lo ve en la página pública en minutos sin que nadie la vuelva a publicar. Nada privado sale: ni costos, ni recetas, ni insumos, ni clientes, ni pedidos, ni fotos de referencia.

Fuera de alcance: generar modelos 3D en la app; editar el diseño, el orden, los títulos de sección, las políticas, los contactos, las luces o el sonido de la landing (los conserva, como dice «¿Qué puedo cambiar?»); publicar fotos de referencia de cotizaciones o pedidos; el seguimiento público (#560); el dominio propio y el despliegue de producción (#65).

## Decisions

### Pantallas y textos de v1.17

Inicio, título «Mi página», en este orden: «Vista previa»; los controles de precio; las cinco filas con miniatura «Ramos y precios» · «N de M visibles», «Vitrina 3D» · «Abre con <ramo>» o «Elige un ramo visible», «Fotos de Nosotras» · «Retratos y taller · N de M visibles» (M = 7 ranuras), «Reseñas» · «N de M visibles» y «Blog y redes» · «N de M visibles» («visible» en singular cuando N es 1); y el `details` «¿Qué puedo cambiar?» con su texto de v1.17. Se llega desde Más y desde la ficha del ramo, que abre Ramos y precios en ese ramo.

- **Ramos y precios:** controles de precio y resumen de costos; una fila por ramo activo fuera de la Papelera con «Mostrar» u «Ocultar» y su precio autorizado.
- **Vitrina 3D:** ramo protagonista con «Abre la vitrina» y la nota de v1.17; filas con «Protagonista» o «Elegir protagonista», «Girar el ramo» o «Subir modelo 3D», «Agregar foto» o «Probar 3D», y el enlace «Elegir ramos visibles», que abre Ramos y precios.
- **Fotos de Nosotras:** «Renueva cada foto en su lugar. La foto de las dos también aparece en la portada de Ramos.»
- **Reseñas:** «Agregar reseña» y la nota «Elige capturas con permiso y sin nombres, teléfonos ni fotos de perfil.»
- **Blog y redes:** «Escribir en el blog», «Agregar de redes», filtros «Todo», «Blog del taller» y «Redes», y el vacío «Aún no hay publicaciones aquí.»

«Vista previa» abre la página pública en otra pestaña. «Probar publicación», «Restablecer página» y «Restablecer apartado» no se programan y se anotan en `descartadas.md`. La nota de v1.17 «Solo tú ves los cambios en este navegador.» describe la demo: con publicación real, guardar se ve en la página pública en minutos, así que se cambia por «Los cambios se ven en tu página en unos minutos.» y se anota en `descartadas.md` (aprobado por el orquestador).

### Datos guardados

Sin migración de esquema: son campos JSON opcionales, validados en `dictionary.ts`; ausentes significan «como hoy».

| Campo | Registro | Contenido | Límite |
| --- | --- | --- | --- |
| `page117` | `model` | `{ visible, slug?, glb?, price? }`. `slug` es el `id` del ramo en `ramos.json` (`^[a-z0-9-]{1,60}$`); `glb` es una ruta `^assets/3d-web-v2/[a-z0-9-]{1,60}\.glb$`; `price` es `{ sizes: { <idTamaño>: centavos }, authorizedAt }` | 2 KiB |
| `page117` | `setting` | `{ prices: "off" \| "all" \| "some", featuredModelId?, nosotras?: { <ranura>: llave }, reviews?: [{ id, key, alt, visible }] }` | 24 reseñas, `alt` de 120 caracteres, 16 KiB |
| `pagePosts117` | `setting` | `[{ id, kind: "blog" \| "red", title, text?, date, photoKey?, url?, visible }]` | 20 entradas, título 80 y texto 400 caracteres, 16 KiB |

Las ranuras de Nosotras son las siete fotos que ya muestra la landing, por su papel y sin nombres: `retrato-1`, `retrato-2`, `las-dos`, `taller-1` a `taller-4`. Una ranura sin llave conserva la foto del paquete de la landing; «Retratos y taller · N de 7 visibles» cuenta las ranuras que se muestran.

Ocultar conserva el contenido: `visible: false` deja el ramo, la reseña o la entrada guardados y fuera de la respuesta pública. Un ramo inactivo o con `binnedAt117` (#555) nunca se publica, aunque diga `visible`.

Guardar es un `update` del registro sobre la revisión leída. Ante `stale_revision` se vuelve a leer y se reaplican las operaciones de lista (agregar, quitar, mostrar u ocultar por `id`) como en turnos y zonas (#549); si el otro teléfono cambió el mismo valor escalar, se muestran ambos y la florista elige.

### Precios

El precio publicado es el autorizado, una copia en centavos por tamaño tomada del precio que la app calcula ese día con los factores de Reglas y precios (#549). No se recalcula solo: si cambia un costo o un factor, la fila marca «Revisar precio» y la página sigue mostrando el autorizado hasta que la florista lo vuelva a autorizar o lo quite. Nunca se guarda ni se publica el costo.

Los precios empiezan apagados (`prices: "off"`), así que la landing sigue sin precios hasta que la florista pulse «Mostrar precios»; la regla actual «sin precios» de la landing pasa a ser el valor inicial (aprobado por el orquestador y anotado en `descartadas.md`).

Sección de precios de v1.17, título «Precios «Desde»». Con precios mostrados, el botón «Ocultar precios» pasa a `off` y conserva la selección por ramo. El otro botón es uno de estos, el primero que aplique: «Revisar autorización» si hay ramos en pausa por un costo sin revisar; «Mostrar todos» si hay una selección por ramo (`prices: "some"`); «Mostrar precios» en otro caso. El enlace «Elegir por ramo» abre las filas para autorizar solo algunos.

«Mostrar precios» y «Mostrar todos» (`prices: "all"`) autorizan juntos los ramos visibles. Si algún insumo de algún ramo visible no tiene `costChecked117` o cambió de costo después de esa revisión, no autorizan ninguno y dejan todos en pausa. «Elegir por ramo» (`prices: "some"`) autoriza solo los ramos elegidos, cada uno con la misma comprobación. Con `prices: "off"` la respuesta pública no lleva precios aunque existan copias. Un ramo que se vuelve visible después no hereda precio.

Mensaje de estado (`role="status"`), el primero que aplique, con los textos de v1.17:

1. Sin ramos visibles: «Primero elige qué ramos mostrar.»
2. Con selección por ramo y ramos visibles sin autorizar: «Precios en pausa. Falta autorizar <ramos>.»
3. Con precios pedidos y un costo sin revisar: «Todos los precios están en pausa. Revisa los costos de <ramos>.»
4. Con `prices: "off"`: «Precios ocultos. Conservamos tu selección por ramo.»
5. Con todos los visibles autorizados: «El ramo visible muestra su precio.» o «Los N ramos visibles muestran su precio.»
6. En otro caso: «N de M con precio.», más « K por revisar.» si hay filas con «Revisar precio».

La landing muestra «Desde $<menor precio autorizado>» en la tarjeta y el precio de cada tamaño en el detalle.

### Vitrina 3D

El protagonista es `featuredModelId`. Si ese ramo está oculto, en la Papelera o sin modelo, ocupa su lugar el primer ramo visible con `glb`, en el orden de Ramos y precios; sin ninguno, la fila dice «Elige un ramo visible» y la landing conserva su vitrina del paquete.

«Subir modelo 3D» no sube archivos ni genera modelos: enlaza una ruta `.glb` de `assets/3d-web-v2/`, preparada en la PC con el proceso predeterminado v2 del README de la landing y publicada con el paquete. La florista escribe el `slug` del ramo en la landing y la app arma la ruta `assets/3d-web-v2/<slug>.glb`; el servidor vuelve a validar el patrón. Si la landing no encuentra la ruta en su `modelos3d.json`, muestra la foto y no el 3D. «Girar el ramo» y «Probar 3D» abren la página pública en el visor de ese ramo; «Agregar foto» usa el pipeline de fotos del catálogo para `photoKey`.

### Fotos y reseñas

Fotos de Nosotras, capturas de reseñas y fotos del blog se suben por el pipeline existente: compresión en el dispositivo, 400 KB, JPEG, WebP o PNG con firma comprobada y llave aleatoria de un solo uso (`images.ts`). El repositorio no guarda ninguna; las pruebas usan imágenes ficticias generadas.

Cada reseña pide `alt` y muestra la nota de v1.17. El servidor rechaza publicar una llave que esté en `imageKeys` de una cotización o un pedido, así que una foto de referencia nunca llega a la página pública. Revisar que la captura no tenga nombres, teléfonos ni fotos de perfil sigue siendo tarea de la florista; la app lo recuerda y no lo detecta.

### Blog y redes

«Escribir en el blog» crea una entrada `blog` con título, texto, fecha y foto opcional. «Agregar de redes» crea una entrada `red` con el enlace de una publicación. De Instagram (`instagram.com` o `www.instagram.com`): `/p/<código>/`, `/reel/<código>/` o `/<usuario>/p|reel/<código>/`, que se guarda como `https://www.instagram.com/p|reel/<código>/`. De Facebook (`facebook.com`, `www.facebook.com` o `m.facebook.com`): `/<usuario>/posts/<id>`, `/<usuario>/videos/<id>`, `/reel/<id>`, `/share/p|r|v/<id>/`, `/watch/?v=<id>`, `/photo/?fbid=<id>`, `/photo.php?fbid=<id>`, `/permalink.php?story_fbid=<id>&id=<id>` o `/story.php?story_fbid=<id>&id=<id>`, que se guarda en `www.facebook.com` con solo `v`, `fbid`, `story_fbid` e `id`. La forma canónica va sin hash ni otros parámetros; cualquier otro host o ruta se rechaza, como perfiles, `l.php`, `profile.php`, `sharer` o diálogos (m8 de la re-revisión v2: una sola regla en `page117.ts` y `pagina-datos.js`, probada con la misma tabla). En Redes, como v1.17, cada entrada publicada es una tarjeta con «Instagram · 10 dic 2026» (la fecha con el formato de las tarjetas del paquete) y «Ver en Instagram» o «Ver en Facebook». Con al menos una entrada de redes visible, el feed lleva redes y blog juntos con los filtros «Todo», «Blog del taller» y «Redes»; un filtro sin entradas dice «Pronto compartiremos más del taller.», el blog no sale aparte y no se muestra la nota de cookies de Meta, porque estas tarjetas no cargan nada de Meta. Sin entradas de redes, Redes sigue con `publicaciones.json` y las entradas del blog sustituyen a `blog.json` en su sección.

### Vía de publicación: ruta pública de solo lectura

Se eligió una ruta pública del Worker leída por la landing desde su mismo dominio, en lugar de un JSON generado en el despliegue. El JSON de despliegue exige que Ignacio reconstruya y publique el paquete con credenciales del taller cada vez que una florista cambie algo, y que copie a mano fotos y reseñas al paquete; la página quedaría días atrás y la florista no podría publicar sola. La ruta reutiliza el Worker, KV y Pages existentes y no agrega servicios.

- **Worker:** `GET /api/v1/public/page` y `GET /api/v1/public/page/img/<llave>`, las únicas rutas sin dispositivo junto con la del seguimiento (#560). El taller publicado sale de la variable `PUBLIC_PAGE_WORKSHOP`; sin ella, ambas responden 404 y la ruta queda apagada.
- **Lista blanca:** el servidor arma la respuesta campo por campo, nunca reenvía un registro: por ramo `slug` o `id`, nombre, descripción, técnica, llave de foto, `glb` y precios autorizados; el protagonista; las llaves de Nosotras; reseñas visibles con llave y `alt`; entradas visibles. Nunca costos, recetas, insumos, factores, tamaños sin precio, notas, clientes, pedidos, cotizaciones, cuentas ni fotos de referencia.
- **Imágenes:** la ruta de imagen responde solo si la llave aparece en la respuesta vigente; cualquier otra responde 404, sin decir si existe.
- **Caché y límites:** la respuesta lleva `Cache-Control: public, max-age=300`; las imágenes, `max-age=3600`. En el Worker, la respuesta y su conjunto de llaves permitidas se guardan en KV bajo la revisión de los registros (`MAX(seq)`) con TTL de 300 s: un guardado se lee al momento y la segunda lectura no vuelve a recorrer cotizaciones ni pedidos (`caches.default` no funciona en `workers.dev`). El TTL es el mismo `max-age` del JSON: una escritura por revisión vista, como máximo una cada 300 s por revisión, dentro de las mil gratuitas que comparten las fotos mientras los guardados del día sean pocos. Quitar algo tarda hasta 5 minutos en el JSON visto por un navegador y hasta una hora en una imagen ya vista. Límite de 60 peticiones por minuto por IP para el JSON y otro propio de 240 para las imágenes, con `rate-limit.ts`, antes de las lecturas del taller aislado; al pasarlo, 429 (decisión del orquestador del 18 de diciembre: una visita carga muchas fotos). La IP es la de la visitante solo cuando la función de Pages la reenvía con el secreto compartido `PUBLIC_PAGE_PROXY_SECRET`; sin él cuenta `cf-connecting-ip`.
- **Landing:** una función de Pages `functions/datos/[[ruta]].js` reenvía `/datos/pagina.json` y `/datos/img/<llave>` al Worker de la variable `PAGINA_API`, así la CSP sigue en `'self'` sin hosts nuevos. `app.js` y `landings.js` comparten una sola lectura de `/datos/pagina.json` con 3 segundos de espera. El catálogo del paquete se pinta en cuanto llega `ramos.json` y la respuesta se aplica encima al llegar: oculta, ordena y completa ramos por `slug`, pone precios, vitrina, Nosotras, reseñas y entradas. Las entradas de redes sustituyen a `publicaciones.json` y las del blog a `blog.json`, cada tipo por separado. Si falla, la landing sigue con sus JSON fijos y sus fotos del paquete sin aviso visible; una foto publicada que no carga vuelve a la del paquete. Si la respuesta no lista ningún ramo, por ejemplo antes de que una florista guarde, la landing conserva su catálogo del paquete. El texto sin JavaScript de `index.html` y las comprobaciones de `qa-paquete.mjs` no cambian.

Un ramo de la app sin `slug` se publica como tarjeta nueva con su `photoKey` y sin 3D. La relación `slug` se asigna al cargar el catálogo real a la cuenta (D-048) o al elegir «Subir modelo 3D».

### Permisos

Todo Mi página pide «Editar catálogo, precios y reglas». El servidor vuelve a comprobar cada escritura; ocultar los botones no basta. Una sesión revocada no guarda y conserva lo escrito en pantalla.

### Preguntas resueltas

El orquestador respondió el 18 de diciembre: aprueba la nota «Los cambios se ven en tu página en unos minutos.», aprueba los precios con inicio apagado y dio los textos de v1.17 de la sección de precios, los mensajes de estado y los conteos «N de M visibles», con 7 ranuras en Fotos de Nosotras. La correspondencia de cada botón con su estado es de este diseño y se contrasta con el HTML al aplicar.

### Te espera a ti

- Crear el secreto del límite por visitante: un valor aleatorio de 32 caracteres o más, guardado como `PUBLIC_PAGE_PROXY_SECRET` en el Worker (`npx wrangler secret put PUBLIC_PAGE_PROXY_SECRET`) y como variable cifrada `PAGINA_API_SECRETO` en Pages, con el mismo valor. Hasta entonces todas las visitas que llegan por Pages comparten una cubeta de 60 peticiones por minuto. El valor nunca va al repositorio ni a un registro.

## Risks / Trade-offs

Dato privado en la respuesta pública: lista blanca en el servidor y prueba de que la respuesta no contiene costos, recetas, `PERSONAL_FIELDS` ni llaves de `imageKeys`. Foto de referencia publicada: el servidor rechaza esas llaves. Reseña con datos personales: nota de v1.17, `alt` obligatorio y ocultar inmediato; la caché retrasa la baja hasta una hora en imágenes. Abuso de la ruta sin sesión: solo lectura, sin estado, caché y límite por IP. Precio viejo: copia autorizada, marca «Revisar precio» y « K por revisar.» en el estado. Precios publicados sin querer: empiezan apagados. Ruta caída: la landing vuelve a sus JSON fijos. Lecturas de KV: la caché de 5 minutos las mantiene dentro del plan actual.

## Migration Plan

Sin migración de esquema: los campos son opcionales y ningún registro los tiene, así que la página pública no cambia hasta que se configura `PUBLIC_PAGE_WORKSHOP` en el Worker y `PAGINA_API` en Pages, y una florista guarda. Reversión: quitar cualquiera de las dos variables; la landing vuelve a sus JSON fijos y lo guardado en Mi página queda sin efecto.
