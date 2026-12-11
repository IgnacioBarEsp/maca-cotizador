Originating issue: #258.

Cada tarea se marca solo cuando su evidencia existe.

## Preparación

- [x] Verificar cada hallazgo contra su fuente. Evidencia: `brownfield-baseline.md` y `design.md`, D1.
- [x] Pasar el gate de propuesta. Evidencia: `npm run sdd:ready:propose -- --issue 258`, 13 PASS y 0 FAIL (11 dic 2026).

## Redacción

- [x] Corregir las contradicciones entre capítulos (factores, expediente, objetivo 6, respaldo y retención, versión, sesión con MACA, levantamiento). Evidencia: diff de la tesis.
- [x] Agregar las secciones 5.5.11 y 5.5.12 y las filas de Catálogo y Clientes en la Tabla 6.6. Evidencia: `capitulo-5-desarrollo.md` y `capitulo-6-resultados.md`; E-048 a E-056.
- [x] Responder las preguntas de investigación. Evidencia: `conclusiones.md`.
- [x] Unificar leyendas, mencionar cada tabla y figura antes de mostrarla y reducir citas repetidas y jerga. Evidencia: la prueba nueva del exportador y 0 referencias sin uso.
- [x] Evitar palabras y filas cortadas en las tablas del PDF. Evidencia: `scripts/thesis/maquetar.py` y revisión visual del PDF.

## Calidad y cierre

- [x] Exportar el F7 borrador y revisarlo página por página. Evidencia: `dist/tesis.pdf`, 165 páginas; 19 marcas «[pendiente…]» intactas.
- [x] Ejecutar las comprobaciones de documentación. Evidencia: `readiness.json`.
- [ ] Revisión adversarial independiente sin Blockers ni Majors abiertos.

El PR, la CI, la fusión y el cierre de #258 se registran en el issue después del archivo.
