# Tareas: `measure-design-noise` (#214)

- [x] 1. Crear el change OpenSpec `measure-design-noise` con propuesta, TLDR, línea base, diseño, tareas y la spec nueva de `design-harness`, y validarlo en modo estricto.
- [x] 2. Escribir `scripts/design/noise.mjs` (parte pura y comando), `noise-page.mjs` (medida en el navegador) y `noise.test.mjs`; sumar `design:noise` y la prueba a `design:test`.
- [x] 3. Volver a medir los 94 pasos de la ola 1 con el comando versionado y comprobar 57 ruidosos, Clientes 0 de 8 y el detalle del pedido en FALLA; medir una pantalla real con Edge y compararla con la ola 1.
- [x] 4. Cambiar el protocolo 08 (pasos 1, 2 y 5, arnés y revisión adversarial) y el recordatorio de `hooks.mjs`.
- [x] 5. Agregar la lección «Las piezas de la casa no hacen una pantalla de la casa» a `09-aprendizajes-121.md`.
- [x] 6. Extender el gate de archivo a la fila «Vara» para los changes `ui` creados desde el 10 de diciembre de 2026, con pruebas negativas, sin romper los archivados.
- [ ] 7. Hacer la revisión adversarial de las dos mitades, código y diseño, y corregir los Blockers y Majors.
- [ ] 8. Redactar E-043, guardar el assessment de deuda y pasar `debt:check`, `residency:state:check`, `readiness-check --phase archive --run-local` y `project-os sync`.
