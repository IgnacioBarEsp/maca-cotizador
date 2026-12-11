## 1. Worker

- [x] 1.1 Tope de cuerpo JSON por ruta con 413, por longitud declarada y por bytes leídos.
- [x] 1.2 Límite de tasa opcional por IP y por cuenta con 429 y binding en `wrangler.app.jsonc`.
- [x] 1.3 Cabeceras de diagnóstico solo con `DIAGNOSTICS=1`.
- [x] 1.4 Cliente ante 413 y 429: el cambio se conserva, se ve pendiente y se envía una vez (`product/app/src/sync/http-transport.test.ts`); la cola de fotos se detiene con 429.
- [x] 1.5 Pruebas en `product/server/test/hardening.test.ts`; suite, `tsc` y `wrangler deploy --dry-run` en verde.

## 2. Landing

- [x] 2.1 Alojar model-viewer 4.0.0 y Draco de three 0.174.0 en `landing/vendor/` con su licencia y comprobar sus SHA-256.
- [x] 2.2 Quitar jsDelivr y `'unsafe-inline'` de `script-src`, con hashes para los scripts en línea.
- [x] 2.3 Rechazar en `qa-paquete.mjs` los archivos internos y los scripts en línea sin hash; documentar el paquete en `landing/README.md`.
- [x] 2.4 Verificar en Edge el 3D con texturas, la consola sin errores de CSP, la comparación visual y Lighthouse ([E-054](../../../../docs/residencia/evidence/E-054-security-hardening.md)).

## 3. Cierre

- [x] 3.1 Documentar lo diferido, npm audit y la pregunta sobre revocar dispositivos.
- [x] 3.2 Revisión adversarial independiente de código y diseño: 0 Blocker y 1 Major, corregido ([E-054](../../../../docs/residencia/evidence/E-054-security-hardening.md#revisión-adversarial)).
- [x] 3.3 Dejar escritos los pasos de publicación y de reversa de la landing y del Worker ([design.md](design.md#migration-plan)).
- [x] 3.4 Ejecutar `npm run sdd:ready:archive -- --change harden-security-after-audit --run-local` y archivar con OpenSpec local.

La publicación no forma parte de este change. Al publicar se verifican en producción las cabeceras, un ramo en 3D, los 404 de los archivos internos, `/health` y una sincronización; el resultado se anota en #247.
