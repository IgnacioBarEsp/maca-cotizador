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
- [x] Revisión adversarial independiente sin Blockers ni Majors abiertos en el change. Evidencia: [E-061](../../../../docs/residencia/evidence/E-061-thesis-final-cut-review.md); 2 Majors y 9 Minors corregidos en `7e351c7` y `2bcd34c`.

## Fuera de alcance

- Llenar las 19 marcas «[pendiente…]» no forma parte de este change: esperan la medición con MACA (#66), a Ignacio y a MACA. Deben llenarse o retirarse antes de la entrega en Classroom.

El PR, la CI, la fusión y el cierre de #258 se registran en el issue después del archivo.
