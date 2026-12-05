Originating issue: #143.

Cada tarea se marca solo cuando su evidencia existe.

## Preparación

- [x] Revisar objetivos del capítulo I, construcción del capítulo V, bitácora y changes archivados.
- [x] Confirmar alcance: documentación únicamente y sin datos privados.

## Redacción

- [x] Redactar resumen de 200–250 palabras con palabras clave. Evidencia: 228 palabras sin la línea de palabras clave (`scripts/thesis/preliminares.md`).
- [x] Crear conclusiones por objetivo, recomendaciones y experiencia profesional. Evidencia: `docs/residencia/tesis/conclusiones.md`, con los nueve objetivos de 1.3.2 literales.
- [x] Separar actividades realizadas y programadas en capítulo IV. Evidencia: sección 4.8 de `capitulo-4-metodologia.md`.
- [x] Enlazar conclusiones desde el README de tesis. Evidencia: fila Conclusiones de `docs/residencia/tesis/README.md`.

## Calidad y cierre

- [x] Ejecutar `npm run openspec:validate`. Evidencia: 18 PASS, 0 FAIL.
- [x] Ejecutar `node --test scripts/thesis/exportar.test.mjs`. Evidencia: 6 PASS, 0 FAIL.
- [x] Ejecutar exportación local si las herramientas están disponibles. Evidencia: `dist/tesis.docx` y `dist/tesis.pdf` generados.
- [x] Revisar enlaces, neutralidad y ausencia de datos privados. Evidencia: 58 enlaces relativos y 0 rotos; revisión adversarial en https://github.com/IgnacioBarEsp/maca-cotizador/issues/143#issuecomment-7436894099.
