# E-019 — Ajustes (#126)

## Alcance comprobado

- PASS · `npm run sdd:ready:propose -- --issue 126` obtuvo 13 PASS, 0 FAIL y 0 EXCEPTION. El gate confirmó la Historia Original, la Enriquecida y el bloque `project-os-readiness:pre-propose` del [issue #126](https://github.com/IgnacioBarEsp/maca-cotizador/issues/126) en Residencia MACA 2026.
- PASS · El prototipo v4 se revisó en el navegador, con las pantallas 1 (Ajustes), 7 (Preferencias), 12 (menú de Catálogo) y la barra de cinco pestañas.

## Línea base

`npm test` ejecutado el 29 de noviembre de 2026 en `4fe21a5`, antes de editar la app.

| Paquete | Archivos de Vitest | Pruebas de Vitest | Pruebas de Node | Resultado |
|---|---:|---:|---:|---|
| App | 32 | 267 | 9 | PASS |
| Shared | 9 | 93 | — | PASS |

- WARN · Faltaban las instalaciones locales de App y Shared. `npm ci --no-audit --no-fund` restauró las versiones fijadas y npm avisó que `glob@11.1.0` está obsoleto. Los archivos de dependencias conservaron su contenido.
