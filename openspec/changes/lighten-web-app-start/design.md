## Context

[#233](https://github.com/IgnacioBarEsp/maca-cotizador/issues/233) mide el arranque y el paquete web de la app. Contexto acotado: la app Expo en `product/app` (fuentes, Babel, `useSession` y el service worker). Dueño: Ignacio. No cambian el Worker, el esquema ni el protocolo v1. La [línea base](brownfield-baseline.md) tiene las cifras de `main`.

## Goals / Non-Goals

Bajar bytes y trabajo al abrir la app web sin cambiar lo que se ve. Quedan fuera la landing (3D, audio y Lighthouse) y cualquier cambio de diseño.

## Decisions

1. **WOFF2 latinas solo en la web.** `fontSources.ts` (web) y `fontSources.native.ts` (teléfono) separan las fuentes por plataforma con la resolución de Metro. Las WOFF2 se generan con `scripts/build-web-fonts.py` (fonttools, rango latino de Google más las flechas U+2190 a U+2193) y se versionan con sus licencias OFL. Alternativas: seguir con los TTF de `@expo-google-fonts` (1.6 MB, sin conexión rotas) o cargar Google Fonts desde su CDN (rompe sin conexión y la CSP `font-src 'self'`). Sin costo; la licencia OFL permite subconjuntos con el mismo nombre si no se venden.
2. **Sin `preload`.** En la medición del orquestador, el `preload` retrasó la carga.
3. **Guardas en el build del service worker.** Falla si una fuente exportada no queda precargada y si cualquier archivo de `dist` (precargado o no) o del manifiesto lleva en su ruta un carácter fuera de letras ASCII, dígitos y `. _ ~ / -`. Con `wrangler dev`, `@` y `+` dan 307; la regla es más estricta a propósito.
4. **`omitNativeOnlyData` solo en la web.** `babel.config.js` lee la plataforma del llamador; la exportación de Android queda igual.
5. **Sondeo sin novedades.** `syncChangedView` decide si una pasada cambió algo: envíos, descargas, conflictos, ausentes, fallos, cambio de época, permisos de pedidos, fotos en cola o un estado distinto del mostrado. Si no, solo avanza la hora en un almacén externo (`createLastPullStore`) que lee únicamente la línea de la agenda.
6. **Recordatorios al cambiar el día.** `useSession` guarda el día de la tienda y la hora del último plan; un sondeo sincronizado sin novedades replanea si el día cambió o si el reloj marca una hora anterior a la del plan (un aviso que se saltó por pasado vuelve a tocar), y un plan fallido deja el plan vacío para reintentar. El primer corte del sondeo había quitado este replaneo; lo detectó la revisión de la segunda vuelta, y la revisión de Codex del 11 dic añadió el caso del reloj.
7. **Solo la lectura más nueva llega a la pantalla.** Cada lectura de los datos de la sesión lleva un número; se publica solo si sigue siendo la más reciente. Una bandera de refresco pendiente queda puesta hasta que una lectura se publica, y mientras esté puesta ningún sondeo cuenta como «sin novedades». Así una lectura fallida se repite en el siguiente sondeo y una lectura vieja que termina tarde no borra un pedido recién llegado (revisión de Codex del 11 dic). Una lectura vieja que falla no muestra «No pude actualizar lo que ves»: decide la más nueva.
8. **Un plan de recordatorios a la vez.** Mientras uno corre, los siguientes esperan como un solo plan, que lee los pedidos al empezar; el envío programado 400 ms después de guardar se cancela al desmontar `useSession` (revisión del orquestador de `9f9e32b`).

## Risks / Trade-offs

- Un glifo fuera del subconjunto se dibuja con la fuente del sistema en la web.
- La regla de «sin novedades» depende de los conteos del `SyncReport`. Un campo nuevo que cambie la vista sin contarse quedaría sin redibujar: las pruebas listan cada causa.

## Evidencia local

11 de diciembre de 2026, rama `nube/233-web-ligera` (fusionada con `main` en `34edca9`), datos ficticios.

| Validación | Resultado |
|---|---|
| Vitest y `node --test` (`npm test`) | PASS: 64 archivos, 733 pruebas; 15 de `node --test` (tras la revisión de `9f9e32b`) |
| `npx tsc --noEmit` | PASS |
| Exportación web (tras fusionar `main`) | PASS: 6 WOFF2 (118,756 B), 0 TTF; `sw.js` precarga 14 archivos con las 6 fuentes y la guarda de rutas pasa |
| Paquete web principal | PASS: 1,637,566 B (gzip 431,698; brotli 344,314) y 0 `__initData`, contra 1,931,465 B en `main` `0d60ff6`. Tras fusionar `main` en `34edca9` pesa 1,643,497 B; esa versión de `main` no se midió aparte |
| Exportación de Android | PASS: los mismos 17 TTF que `main`, sin WOFF2 |
| Parte HTTP de la prueba de QA de #231 contra `wrangler dev` | PASS 7 de 7 aceptando `.woff2`; FAIL 1 de 7 tal como está en `nube/231-e2e-qa`, que solo busca `.ttf` |
| `wrangler deploy --dry-run -c wrangler.app.jsonc` | PASS |
| Pruebas de `useSession` montado | PASS 8 de 8; cada una, salvo la del sondeo sin novedades, falla si se quita su corrección |
| Arranque en Edge, `34edca9` contra `8b8c780` (CPU 4×, 1.6 Mbps, 7 corridas) | PASS: app lista en 3,580 ms contra 5,143 ms, primera visita de 512 KB contra 683 KB y fuentes cargadas sin conexión; ver [E-065](../../../docs/residencia/evidence/E-065-web-fonts-qa.md#arranque-en-edge) |
| Redibujo en un sondeo sin novedades, en Edge | PENDIENTE: no se midió; solo la prueba de `useSession` montado |
| Prueba de QA con navegador y sin conexión | PENDIENTE: requiere Edge y QA desplegado desde `main` |
| Gate de propuesta | SKIP: `project-os readiness-check` consulta el issue por GraphQL, que esta sesión no puede usar |

## Rollback

Revertir el PR. No hay datos guardados nuevos ni migraciones. Al revertir, la web vuelve a los TTF y el sondeo a redibujar en cada pasada.
