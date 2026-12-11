# E-065 — App web más ligera: fuentes, sondeo y arranque (#233, #231)

Fecha: 11 de diciembre de 2026. Issues: [#231](https://github.com/IgnacioBarEsp/maca-cotizador/issues/231) y [#233](https://github.com/IgnacioBarEsp/maca-cotizador/issues/233). Rama: `nube/233-web-ligera`. Change: [`lighten-web-app-start`](../../../openspec/changes/lighten-web-app-start/proposal.md).

## Contexto

La prueba de punta a punta de QA (`product/app/scripts/test-qa-e2e.mjs`, rama `nube/231-e2e-qa`) tenía cuatro fallos, todos de las fuentes: en QA respondían 307 en vez de 200, y sin conexión no cargaban.

## Causa

- **307:** en `main`, Expo exporta las fuentes de `@expo-google-fonts` en `dist/assets/node_modules/@expo-google-fonts/…`. Los recursos estáticos de Cloudflare responden una ruta con `@` con una redirección 307 a su forma codificada (`%40`). Reproducido con `wrangler dev -c wrangler.app.jsonc`: `/assets/node_modules/@expo-google-fonts/x.ttf` da 307 hacia `/assets/node_modules/%40expo-google-fonts/x.ttf`. Con `+` también da 307; con `~`, un espacio codificado o `ñ` codificada da 200.
- **Sin conexión:** Workbox deja fuera por omisión cualquier carpeta `node_modules`, así que `sw.js` en `main` no precargaba ninguna fuente (8 archivos, 0 fuentes).

## Cambio en `nube/233-web-ligera`

- La web usa seis WOFF2 propias en `assets/fonts/web/` (commit `fb10997`). Se exportan en `dist/assets/assets/fonts/web/…`, sin `@` ni `node_modules`, y `sw.js` precarga las seis (14 archivos).
- `scripts/build-service-worker.mjs` falla si una fuente exportada no queda precargada (desde `fb10997`) y, ahora, si una ruta exportada o precargada tiene un carácter fuera de letras ASCII, dígitos y `. _ ~ / -`, porque Cloudflare podría responderla con 307. Pruebas en `scripts/precache-fonts.test.mjs`.

## Comprobaciones

| Comprobación | Resultado |
|---|---|
| Parte HTTP de `test-qa-e2e.mjs` contra `wrangler dev` con la exportación de la rama, tal como está en `nube/231-e2e-qa` | FAIL 1 de 7: «el paquete no trae LibreCaslonText_400Regular», porque la prueba solo busca `.ttf` |
| La misma prueba buscando `.ttf` o `.woff2` | PASS 7 de 7: las fuentes responden 200 y `sw.js` las incluye |
| `npm test` (Vitest + `node --test`), tras fusionar `main` en `34edca9` | PASS: 64 archivos y 726 pruebas; 14 de `node --test` |
| `npx tsc --noEmit` | PASS |
| Parte con navegador (fuentes cargadas y sin conexión) | SKIP: este entorno no tiene navegador; la corre Orquestador en Edge |

## Tamaño del paquete

Exportación web con `expo export`, el 11 de diciembre de 2026.

| Medida | `main` (`0d60ff6`) | Rama | Cambio |
|---|---|---|---|
| Fuentes en la exportación web | 17 TTF, 1,625,776 B | 6 WOFF2, 118,756 B | −92.7 % |
| JS principal | 1,931,465 B | 1,637,566 B | −15.2 % |
| JS principal con gzip | 474,123 B | 431,698 B | −8.9 % |
| JS principal con brotli | 378,122 B | 344,314 B | −8.9 % |
| Bloques `__initData` de worklets en la web | 452 | 0 | |
| Archivos que precarga `sw.js` | 8, sin fuentes | 14, con las 6 fuentes | |

## Arranque en Edge

PENDIENTE: lo mide el orquestador en Edge y llena esta tabla. Hasta entonces no hay cifra de arranque y nada aquí cuenta como PASS.

| Medida (Edge, 360 × 800, perfil de red y CPU a anotar) | `main` | Rama | Cambio |
|---|---|---|---|
| Hasta la primera pantalla con contenido | [pendiente] | [pendiente] | [pendiente] |
| Hasta que la app responde (pantalla de bienvenida o de candado lista) | [pendiente] | [pendiente] | [pendiente] |
| Bytes transferidos en la primera visita | [pendiente] | [pendiente] | [pendiente] |
| Redibujo de la agenda en un sondeo sin novedades | [pendiente] | [pendiente] | [pendiente] |

Anotar fecha, commit de cada lado, versión de Edge, perfil de red y CPU y número de corridas.

## Pendiente

- En `nube/231-e2e-qa`, la expresión de `shell()` debe aceptar WOFF2: `/\/assets\/[^"'\s]+\.(?:ttf|woff2)/g`. Sin ese cambio, la prueba falla con la rama de #233 aunque las fuentes estén bien.
- QA se actualiza solo al fusionar en `main`; hasta entonces, QA sigue sirviendo las TTF con `@` y los cuatro fallos se mantienen.

## Rollback

Revertir los commits de la rama devuelve las TTF de `@expo-google-fonts` y la guarda anterior del service worker.
