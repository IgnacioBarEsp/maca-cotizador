# Tareas

## 1. Documentos del canon

- [x] 1.1 Registrar D-064 sustituyendo D-046 para WEB (no mera precisión), preservar D-045 y acotar D-047 en `docs/residencia/03-decisions.md`.
- [x] 1.2 Declarar alcance v1.18 y recados de #596 en `docs/residencia/ux/08-protocolo-de-diseno.md` sin duplicar canon ni tocar mínimos accesibles.
- [x] 1.3 Añadir la fila exacta v1.18 (P-134) en `docs/residencia/ux/11-galeria.md` con fuente privada sin enlaces ni rutas privadas.
- [x] 1.4 Alinear `docs/residencia/README.md` y `docs/residencia/descartadas.md` con v1.18 y línea base v1.17.

## 2. Validación documental

- [x] 2.1 Ejecutar `node ./.project-constructor/openspec.mjs validate --all --strict --no-interactive` o `npm run openspec:validate` y registrar la salida.
- [x] 2.2 Ejecutar `git diff --check` y los scripts de documentación activos aplicables (`residency:state:check`, `acceptance:map:check`); registrar resultados reales.
- [x] 2.3 Registrar en `readiness.json` solo evidencia de pruebas ejecutadas; mantener revisión independiente pendiente a Codex.

## 3. Cierre coordinado

- [x] 3.1 [Revisión adversarial independiente](https://github.com/IgnacioBarEsp/maca-cotizador/issues/596#issuecomment-7929586430).
Tras las tareas, ejecutar `npm run sdd:ready:archive -- --change registrar-canon-taller-v118 --run-local` y tramitar archivo, commit, push y PR fuera de esta fase.
