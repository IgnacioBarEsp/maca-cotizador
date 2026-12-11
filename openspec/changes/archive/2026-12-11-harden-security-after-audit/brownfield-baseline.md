# Base del cambio

Base: `f4652ee` (`origin/main`, 10 dic 2026).

- `product/server/src/http.ts`: `readJson` usaba `request.json()` sin tope; `index.ts` lo llama en `link` (sin credencial), `push` y `revoke`. Solo `images.ts` leía con corte (400 KB).
- El código `rate_limited` (429) existía sin que nada lo emitiera. El cliente trata 413 y 429 como «backoff» (`shared/src/protocol/engine.ts`, `handleRequestError`) y conserva el outbox.
- `x-d1-statements` y `x-batch-retries` salían siempre en `push` y `pull`; solo `test/budget.test.ts` los lee.
- `landing/_headers`: `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.jsdelivr.net https://www.instagram.com`. `app.js` cargaba model-viewer y Draco de jsDelivr sin SRI. `index.html` tiene tres scripts en línea y un `onload` en el enlace de `fuentes.css`.
- `landing/README.md` y `landing/qa-*.mjs` respondían 200 en producción.
