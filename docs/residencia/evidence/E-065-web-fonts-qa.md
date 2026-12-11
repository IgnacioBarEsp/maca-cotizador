# E-065 — App web más ligera: fuentes, sondeo y arranque (#233, #231)

Fecha: 11 de diciembre de 2026. Issues: [#231](https://github.com/IgnacioBarEsp/maca-cotizador/issues/231) y [#233](https://github.com/IgnacioBarEsp/maca-cotizador/issues/233). Rama: `nube/233-web-ligera`. Change: [`lighten-web-app-start`](../../../openspec/changes/archive/2026-12-11-lighten-web-app-start/proposal.md).

## Contexto

La prueba de punta a punta de QA (`product/app/scripts/test-qa-e2e.mjs`, rama `nube/231-e2e-qa`) tenía cuatro fallos, todos de las fuentes: en QA respondían 307 en vez de 200, y sin conexión no cargaban.

## Causa

- **307:** en `main`, Expo exporta las fuentes de `@expo-google-fonts` en `dist/assets/node_modules/@expo-google-fonts/…`. Los recursos estáticos de Cloudflare responden una ruta con `@` con una redirección 307 a su forma codificada (`%40`). Reproducido con `wrangler dev -c wrangler.app.jsonc`: `/assets/node_modules/@expo-google-fonts/x.ttf` da 307 hacia `/assets/node_modules/%40expo-google-fonts/x.ttf`. Con `+` también da 307; con `~`, un espacio codificado o `ñ` codificada da 200.
- **Sin conexión:** Workbox deja fuera por omisión cualquier carpeta `node_modules`, así que `sw.js` en `main` no precargaba ninguna fuente (8 archivos, 0 fuentes).

## Cambio en `nube/233-web-ligera`

- La web usa seis WOFF2 propias en `assets/fonts/web/` (commit `fb10997`). Se exportan en `dist/assets/assets/fonts/web/…`, sin `@` ni `node_modules`, y `sw.js` precarga las seis (14 archivos).
- `scripts/build-service-worker.mjs` falla si una fuente exportada no queda precargada (desde `fb10997`) y, ahora, si la ruta de cualquier archivo de `dist` (precargado o no) o del manifiesto tiene un carácter fuera de letras ASCII, dígitos y `. _ ~ / -`, porque Cloudflare podría responderla con 307. Con un `icono@2x.svg` puesto a mano fuera de la copia sin conexión, el build falla y lo nombra. Pruebas en `scripts/precache-fonts.test.mjs`.

## Comprobaciones

| Comprobación | Resultado |
|---|---|
| Parte HTTP de `test-qa-e2e.mjs` contra `wrangler dev` con la exportación de la rama, tal como está en `nube/231-e2e-qa` | FAIL 1 de 7: «el paquete no trae LibreCaslonText_400Regular», porque la prueba solo busca `.ttf` |
| La misma prueba buscando `.ttf` o `.woff2` | PASS 7 de 7: las fuentes responden 200 y `sw.js` las incluye |
| `npm test` (Vitest + `node --test`), tras fusionar `main` en `34edca9` y las revisiones de Codex y del orquestador | PASS: 64 archivos y 733 pruebas; 15 de `node --test` |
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

Medido por el orquestador el 11 de diciembre de 2026, con `main` en `34edca9` contra la rama en `8b8c780`. Edge a 360 × 800, CPU 4× más lenta, red de 1.6 Mbps con 150 ms de latencia y 7 corridas intercaladas. Cada cifra es la mediana, con el mínimo y el máximo entre corchetes.

| Medida | `main` | Rama | Cambio |
|---|---|---|---|
| Primera pantalla con contenido | 2,996 ms [2,912–3,084] | 2,792 ms [2,772–2,828] | −6.8 % |
| App lista | 5,143 ms [4,699–5,259] | 3,580 ms [3,574–3,612] | −30.4 % |
| Segunda visita, app lista | 1,005 ms [972–1,038] | 686 ms [386–691] | −31.7 % |
| Bytes de la primera visita | 683 KB | 512 KB | −25.0 % |
| Fuentes sin conexión | Error | Cargadas | |
| Redibujo de la agenda en un sondeo sin novedades | SKIP: no se midió | SKIP | |

El redibujo sin novedades solo tiene la prueba automática de `useSession` montado (0 redibujos y 0 relecturas); no hay cifra en navegador y no cuenta como PASS.

## Cierre

Comprobado por el orquestador el 11 de diciembre de 2026 sobre `b3e86bd` con `main` fusionado en `465f043`.

| Comprobación | Resultado |
|---|---|
| `npx tsc --noEmit` y `npm test` | PASS: 65 archivos y 755 pruebas; 15 de `node --test` |
| Recorridos de la app en Edge, a 360 y 320 px, con texto al 100 % y 200 % | PASS: 19 de 19. El de pagos por revisar falló primero porque su simulador no traía la nueva hora de sincronización; se completó con el almacén real y pasó |
| Caracteres de la interfaz en las fuentes ligeras | PASS: todo lo que tenían las TTF está en las seis WOFF2 |
| `main` y la rama abiertas sin conexión a 360 × 800 | PASS: la rama conserva las letras de MACA; `main` cae a la letra del sistema |
| Reversión ensayada en una copia aislada | PASS: sin conflictos y sin diferencias contra `main` |
| Barrido de secretos en el diff | PASS: 0 hallazgos |
| Prueba de punta a punta sobre QA | SKIP: se corre en #231 al fusionar |

**Revisión adversarial.** Codex revisó la rama dos veces. La primera encontró 3 Major y 1 Minor; la segunda, sobre `9f9e32b`, 1 Major (una prueba inestable por un temporizador que seguía vivo), 2 Minor y 1 Question. `b3e86bd` los corrige y el orquestador leyó ese delta: 0 Blocker y 0 Major abiertos.

**Límite.** Si el teléfono atrasa el reloj después de mostrar un recordatorio, Android podría mostrarlo otra vez. Solo se puede comprobar en el teléfono y queda para el lote del S21 (#254).

## Revisión visual

| Comprobación | Resultado | Detalle |
|---|---|---|
| Revisión visual | PASS en Edge | El orquestador comparó la bienvenida de `main` y de la rama a 360 × 800, con datos ficticios. Las letras, los pesos y las tildes son los mismos; sin conexión, `main` cae a la letra del sistema y la rama no. |
| Elegido por Ignacio: dirección B, D-046 | PASS | Este cambio no elige nada nuevo: conserva las familias, los tamaños y los textos de [D-046](../03-decisions.md). La referencia es `main`. |
| Huecos, alcance de los patrones y familia | PASS | Sin cambios: los 19 recorridos miden lo mismo que antes. |
| Símbolos | PASS | Las seis WOFF2 tienen todos los caracteres de la interfaz que tenían las TTF, incluidos «·», «‹», «›», «½» y «−». |
| Ancho de 320 px y texto al 200 % | PASS | Recorridos en Edge. |
| Lector de pantalla y Galaxy S21 | SKIP | La app de Android conserva sus fuentes; lo demás va en el lote del S21 (#254). |

## Pendiente

- En `nube/231-e2e-qa`, la expresión de `shell()` debe aceptar WOFF2: `/\/assets\/[^"'\s]+\.(?:ttf|woff2)/g`. Sin ese cambio, la prueba falla con la rama de #233 aunque las fuentes estén bien.
- QA se actualiza solo al fusionar en `main`; hasta entonces, QA sigue sirviendo las TTF con `@` y los cuatro fallos se mantienen.

## Rollback

Revertir los commits de la rama devuelve las TTF de `@expo-google-fonts` y la guarda anterior del service worker.
