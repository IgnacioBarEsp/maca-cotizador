# Contrato del arnés E3 y runner J1–J3 (#657)

Estado: **congelado para autores J1/J2/J3**; base actual `4b019472` (#662 + #664). Todo dato es ficticio y
local; no se tocan datos reales, producción, secretos ni capturas privadas.

## Propiedad de archivos

| Archivo | Dueño | Regla |
|---|---|---|
| `product/app/scripts/gestos-journeys-harness.mjs` | #657 | Worker local + D1 real aislado + Edge + IDB real + cierre rápido. No editar desde J1–J3. |
| `product/app/scripts/gestos-journeys-runner.mjs` | #657 | Arma cada recorrido y llama a `runJourneyN`. No editar desde J1–J3. |
| `product/app/scripts/fixtures/gestos-boot.tsx` | #657 | Bootstrap sintético y montaje de `ConnectedQuote117` real. No editar desde J1–J3. |
| `product/app/scripts/journey1-v118.mjs` | autor J1 | Exporta `runJourney1({ page, context, lab, origin })`. Exclusivo del autor. |
| `product/app/scripts/journey2-v118.mjs` | autor J2 | Exporta `runJourney2({ page, context, lab, origin })`. Exclusivo del autor. |
| `product/app/scripts/journey3-v118.mjs` | autor J3 | Exporta `runJourney3({ page, context, lab, origin })`. Exclusivo del autor. |
| `product/app/src/ui/gestosWeb118.ts` y adaptadores | #657 | Motor único; no crear otro motor/oyente desde los recorridos. |

Los recorridos no se importan entre sí ni importan `gestos-journeys-harness.mjs`. Para ejecutar uno:

```powershell
$env:MACA_PLAYWRIGHT_MODULE='C:\Users\RitualDesktop\Documents\Projects\UX-UI\ux-audit\node_modules\playwright\index.mjs'
node scripts/gestos-journeys-runner.mjs --journey 1
```

El runner construye el export web una vez (con `EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED=true` fijado por el
arnés, sin depender de side effects de imports) y, por cada recorrido, crea un `startWorkerLab()` nuevo
(Miniflare/D1 migrado + entrada aislada `src/isolated.ts` + meta/KV de taller + allowlist/cuenta/token/dispositivo
sintéticos + `ORDER_EXTENSIONS117_ENABLED=true` y `PUBLIC_TRACK=1`), un origen local propio con fallback SPA
(`/seguimiento` sirve `index.html`) y un contexto Edge limpio. Sale con código 0 solo si todos los recorridos
elegidos terminan `PASS` y sin `pageerror`.

## Contrato de `runJourneyN`

```js
export async function runJourneyN({ page, context, lab, origin }) { /* ... */ }
```

Al entrar ya se cumplió, con timeout de 45 s:

- `page` es Edge real en `origin`, con la app real `ConnectedQuote117` montada por `useSession` real sobre
  `IndexedDB` cifrado real e `HttpTransport` real al Worker local (no hay fixture de dominio/UI/transporte).
  Si la ruta es `/seguimiento` (`isPublicTrackPath117`), el fixture monta `PublicTrack117` directamente, como
  `App.tsx`, sin bootstrap de sesión ni `gestos-boot-status`.
- `gestos-boot-status` existe y tiene `data-ready="true"`, `data-sync="synced"`, `data-pending="0"`,
  `data-error=""`, `data-ui="connected-quote"`. `data-orders` y `data-quotes` cuentan registros vivos leídos de
  IDB (incluidas cotizaciones pareadas `draft117`), no sólo la proyección legacy `quoteData`.
- La sesión es el dispositivo sintético de `lab.link` (`uid`, `deviceId`, `deviceCode`, `credential`); el autor
  de los registros creados por UI debe ser `lab.link.uid`.
- El catálogo de arranque ya está en D1 e IDB, escrito por `/api/v1/push` real con ACK:
  - `material:material-arranque-118` (`Rosa de arranque ficticia 118`, activo, `kind: flor`, precio 1200).
  - `material:insumo-arranque-118` (`Cinta de arranque ficticia 118`, activo, `kind: insumo`, precio 300).
  - `model:ramo-arranque-118` (`Ramo de arranque ficticio 118`, activo, receta 4 × flor anterior).
  - El ramo base (`variants: []`) es una presentación vendible: `platformRecipes117` lo ofrece con id
    `modelId:` (sufijo vacío) y las variantes explícitas conservan `modelId:<sizeId>` (v1.17), incluso si una
    variante se llama literalmente `base`. No se añade una variante ficticia al seed.
  - `PlatformOrder117` conserva `b.job` («Solo para el taller (opcional)») en el campo canónico interno
    `deliveryJob117`; `platformCapture117` lo pasa, la hidratación del borrador lo lee de `deliveryJob117`, y
    no se proyecta en `platformAgendaMeta117` ni en la página pública. Texto > 60 se rechaza al validar.
  - También se exponen en `gestos-boot-status`: `data-boot-material`, `data-boot-supply`, `data-boot-model`,
    `data-boot-material-name`, `data-boot-supply-name`, `data-boot-model-name`, `data-materials`, `data-models`,
    `data-orders`, `data-quotes`, `data-idb="maca"`, `data-wrote`.
- No hay `quote`, `order`, `payment` ni `redemption` presembrados. El bootstrap no escribe nada de eso.

Objetos recibidos:

- `page`: Playwright `Page` (viewport 390×800, `reducedMotion: 'reduce'`, `serviceWorkers: 'block'`).
  Puede cambiar viewport o crear otra página/contexto con `page.context().browser()`; el runner cerrará el
  navegador al terminar.
- `context`: `BrowserContext` limpio del recorrido. Todas las pestañas del mismo contexto quedan enrutadas por
  `context.route`: solo mismo origen exacto (`new URL(url).origin === new URL(origin).origin`); las rutas
  `/api/v1/*` se enrutan al Worker local del `lab` conservando bytes (fotos) y cabeceras (privacidad). Para un
  contexto anónimo nuevo (folio público J2/J3), usar `openJourneyContext(browser, lab, origin)` o
  `routeJourneyContext(context, lab, origin)` del arnés antes de navegar; nunca abrir red externa.
- `origin`: `http://127.0.0.1:<puerto>` local del recorrido. Los enlaces públicos deben abrirse en un contexto
  anónimo nuevo sobre este mismo origen (nunca red externa).
- `lab`: `{ mf, db, link, project, uid, workshop, dispose }`. `lab.db` es D1 real; se puede **leer** con
  `lab.db.prepare(sql).bind(...).all()` / `.first()`. Prohibido escribir en `lab.db`, IDB o archivos para
  simular resultados; toda escritura de producto entra por la UI montada y pasa por Worker/D1/IDB reales.
  `lab.workshop` es `taller-ficticio` por omisión; `lab.link.uid` es el autor sintético.

## Selectores y estado verificados

- Bootstrap/estado: `[data-testid="gestos-boot-status"]` con atributos anteriores.
- Shell `ConnectedQuote117`: `tab-home`, `tab-agenda`, `tab-clients`, `tab-more`; `workshop-frame`,
  `workshop-header`, `workshop-content`, `workshop-nav`, `workshop-brand`, `workshop-alerts`,
  `workshop-account`, `more-host`.
- Cotizar/editor: `home-catalog-mode`, `home-start`, `home-budget`, `home-card-0`, `catalog-title`,
  `editor-body`, `editor-qty-0`, `editor-plus-0`, `editor-total`, `editor-cost`, `editor-rule-1`,
  `editor-description`, `editor-channel`, `editor-client`, `editor-save`, `review-dialog`, `review-photo-0`,
  `review-ready`, `review-confirm`, `review-close`.
- Apartar/Pedido: `answer-page`, `answer-accept`, `book-page`, `book-confirm`, `#b.day`, `#b.amt`,
  `order-detail`, `order-next`, `order-pay`, `order-amount`, `order-payment-confirm`, `delivery-name`,
  `delivery-relation`, `order-receipt`, `order-paper`, `order-summary`.
- Más/reglas/existencias/temporada: `more-title`, `more-rules`, `rules-page`, `rules-title`, `rules-advance`,
  `rules-days`, `rules-settle`, `more-stock`, `stock-row` (`data-material-id`), `stock-purchases`, `buy-page`,
  `buy-check`, `more-season`, `sales-page`, `sales-from`, `sales-to`, `sales-total`, `sales-paid`,
  `sales-balance`, `sales-ranking`.
- Clientas: `client-new`, `client-name`, `client-channel`, `client-instagram`, `client-notes`, `client-save`,
  `client-profile`, `client-row`, `client-order-row`, `client-quote-row`.

Los selectores y contratos de #662/#664 se incorporan al actualizar la base a `4b019472`; el runner y el fixture
no cambian su firma. Cualquier cambio de interfaz del runner/arnés se coordina primero; los autores no editan
estos archivos.

## Foto de referencia (canon HTML v1.18)

- El panel `Foto del ramo` (`editor-photo`, `Adjuntar foto`, `editor-photo-preview`) es privado por omisión.
- Al revisar (`review-dialog`, `review-photo-0`) la foto adjunta no se incluye por defecto; solo si se elige
  `attached` explícitamente. J1/J2 deben subir su referencia ficticia por `editor-photo` y comprobar que no
  sale por defecto y que sigue guardada como privada tras enviar/actualizar.
- En el pedido externo, el texto canónico es `Solo para el taller (opcional)` y limpia `Foto adjunta`/`Foto de
  referencia previa`; `cardPreview` normaliza la `Foto de referencia` heredada a `Sin foto`. No existe una UI
  extra de «Fotos de la clienta» y no se debe inventar. J3 solo prueba la foto externa si la adjunta.
- Si falta una capacidad real (p. ej. J2/J3 no usan `editor-photo` o J3 no adjunta foto externa), se reporta al
  autor del recorrido; no se inventa UI ni se toca el script del autor desde el arnés.

## Reglas de recorrido

- J1/J2/J3 crean todo por UI; verifican D1 con SELECT (`lab.db`) e IDB/recarga solo por la app cuando aplique.
- Nada de operaciones presembradas de cotización/pedido/pago/archivo/cancelación/entrega.
- Datos e imágenes ficticias; sin secretos, rutas privadas, capturas privadas ni red externa.
- Acciones auxiliares (cancelar, reactivar, archivar, apagar/vencer enlace, conflictos, reintentos) van en
  suites separadas; no contaminan J1–J3.
- La prueba debe ser determinista y no dejar procesos ni archivos temporales; el runner cierra Edge con
  `closeBrowserFast` y limpia su D1/temporal.

## Snapshot coordinado de rama

- Base ya actualizada por el coordinador: `4b019472` (#662 Pedidos + #664), con `journey1-v118.mjs`
  congelado y hash idéntico antes/después; `journey2-v118.mjs` y `journey3-v118.mjs` son exclusivos de su
  autor.
- No se hace push, deploy, rebase destructivo ni checkout de scripts de autores. Cualquier nuevo movimiento
  de base se avisa antes para snapshot coordinado.
- El cierre sigue condicionado a integrar #648, #651, #653–#656 y #649/#653–#655; este taller no se detiene
  esperándolos y no declara PASS de producto antes de ejecutar los recorridos reales.
