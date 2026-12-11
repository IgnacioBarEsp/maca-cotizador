## 1. Worker

- [x] 1.1 Tope de cuerpo JSON por ruta con 413, por longitud declarada y por bytes leídos.
- [x] 1.2 Límite de tasa opcional por IP y por cuenta con 429 y binding en `wrangler.app.jsonc`.
- [x] 1.3 Cabeceras de diagnóstico solo con `DIAGNOSTICS=1`.
- [x] 1.4 Pruebas en `product/server/test/hardening.test.ts`; suite, `tsc` y `wrangler deploy --dry-run` en verde.

## 2. Landing

- [x] 2.1 Alojar model-viewer 4.0.0 y Draco de three 0.174.0 en `landing/vendor/` con su licencia y comprobar sus SHA-256.
- [x] 2.2 Quitar jsDelivr y `'unsafe-inline'` de `script-src`, con hashes para los scripts en línea.
- [x] 2.3 Rechazar en `qa-paquete.mjs` los archivos internos y los scripts en línea sin hash; documentar el paquete en `landing/README.md`.
- [x] 2.4 Verificar en Edge el 3D con texturas, la consola sin errores de CSP, la comparación visual y Lighthouse ([E-053](../../../docs/residencia/evidence/E-053-security-hardening.md)).

## 3. Cierre

- [x] 3.1 Documentar lo diferido, npm audit y la pregunta sobre revocar dispositivos.
- [ ] 3.2 Revisión adversarial independiente de código y diseño; resolver Blockers y Majors.
- [ ] 3.3 Publicar la landing y el Worker, y verificar cabeceras, 3D y sincronización en los sitios desplegados.
- [ ] 3.4 Ejecutar `npm run sdd:ready:archive -- --change harden-security-after-audit --run-local` y archivar con OpenSpec local.
