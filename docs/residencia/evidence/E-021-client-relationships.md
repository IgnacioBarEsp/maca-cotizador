# E-021 — Clientes como personas (#134-A)

Change `client-relationships`. Avanza [#134](https://github.com/IgnacioBarEsp/maca-cotizador/issues/134) sin cerrarlo, porque 134-B y 134-C conservan su alcance. Las pruebas y capturas usan solo personas, teléfonos y ramos ficticios.

## Preparación

- PASS · 0.1. #121 se fusionó el 1 de diciembre de 2026 mediante #162 y no hay otro change activo. A #134 se le agregó el bloque `project-os-readiness:pre-propose` de 134-A sin reemplazar su texto. `npm run sdd:ready:propose -- --issue 134` obtuvo 13 PASS, 0 FAIL y 0 EXCEPTION. El borrador revisado pasó a `openspec/changes/client-relationships/` y la validación estricta es válida.

## Línea base

`npm test` sobre `main` en [6e090f8](https://github.com/IgnacioBarEsp/maca-cotizador/commit/6e090f8), antes de tocar código.

| Paquete | Archivos Vitest | Pruebas Vitest | Pruebas Node | Typecheck |
|---|---:|---:|---:|---|
| Shared | 10 | 103 | — | — |
| App | 42 | 397 | 9 | PASS |

- PASS · 0.2. Las cifras se tomaron en el worktree limpio del change, después de `npm ci`. No reutilizan las de E-019 ni las de E-020.
