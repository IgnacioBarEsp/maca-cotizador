# E-065 — Fuentes de la app web en QA: 307 y copia sin conexión (#231, #233)

Fecha: 11 de diciembre de 2026. Issues: [#231](https://github.com/IgnacioBarEsp/maca-cotizador/issues/231) y [#233](https://github.com/IgnacioBarEsp/maca-cotizador/issues/233). Rama: `nube/233-web-ligera`.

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
| `npx vitest run` | PASS: 63 archivos, 700 pruebas |
| `npx tsc --noEmit` | PASS |
| `npm test` (vitest + node --test) | PASS: 700 + 14 |
| Parte con navegador (fuentes cargadas y sin conexión) | SKIP: este entorno no tiene navegador; la corre Orquestador en Edge |

## Pendiente

- En `nube/231-e2e-qa`, la expresión de `shell()` debe aceptar WOFF2: `/\/assets\/[^"'\s]+\.(?:ttf|woff2)/g`. Sin ese cambio, la prueba falla con la rama de #233 aunque las fuentes estén bien.
- QA se actualiza solo al fusionar en `main`; hasta entonces, QA sigue sirviendo las TTF con `@` y los cuatro fallos se mantienen.
- Falta agregar esta evidencia al índice de `README.md`; se deja para la fusión porque la rama va detrás de `main`.

## Rollback

Revertir los commits de la rama devuelve las TTF de `@expo-google-fonts` y la guarda anterior del service worker.
