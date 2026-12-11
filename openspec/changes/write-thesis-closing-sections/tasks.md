Originating issue: #243.

Cada tarea se marca solo cuando su evidencia existe.

## Preparación

- [x] Revisar el estado de la tesis, el borrador F7 de T02, el Anexo XXVIII y las evidencias E-038 a E-050. Evidencia: `brownfield-baseline.md`.
- [x] Pasar el gate de propuesta. Evidencia: `npm run sdd:ready:propose -- --issue 243`, 13 PASS y 0 FAIL (10 dic 2026), tras quitar #71 y #66 de las dependencias porque no bloquean.

## Redacción

- [x] Capítulo VI al corte del 10 de diciembre, con la sección 6.6 y las Tablas 6.4 y 6.6 nuevas. Evidencia: `capitulo-6-resultados.md`; suites ejecutadas sobre `a68ae5a`: compartido 12 archivos y 115 pruebas, Worker 17 y 146, aplicación 56 y 622 de Vitest más 9 de Node, todas PASS.
- [x] Marcas «[pendiente de medición: …]» con su método en el capítulo VI y en las conclusiones. Evidencia: 13 marcas en el PDF exportado.
- [x] Conclusión general, objetivos 3, 7 y 8 al día y trabajo futuro. Evidencia: `conclusiones.md`.
- [x] Anexos B a E y rubro 13 declarado no aplicable. Evidencia: `anexos.md`.
- [x] Resumen, índice de la tesis, glosario, historia y guía 04 al mismo corte. Evidencia: diff del change.
- [x] Leyendas de tabla de anexo en el exportador. Evidencia: `node --test scripts/thesis/exportar.test.mjs`, 9 PASS y 0 FAIL.

## Calidad y cierre

- [x] Exportar el F7 borrador con la portada privada. Evidencia: `dist/tesis.pdf` de 161 páginas; índice con las Tablas 6.4 a 6.6 y E.1 y los Anexos A a E; copia privada `22010068_Ignacio_F7_BORRADOR-T03.pdf` (SHA-256 f8310a0b…).
- [x] Ejecutar `npm run openspec:validate` y los comprobadores de documentación. Evidencia: 19 passed y 0 failed; `residency:state:check` sin FAIL; `project-os:check` PASS; 118 enlaces relativos y 0 rotos (10 dic 2026).
- [ ] Revisión adversarial independiente sin Blockers ni Majors abiertos.
- [ ] Llenar las marcas con la medición (#66) o retirarlas antes de la entrega en Classroom.

El PR, la CI, la fusión y el cierre de #243 se registran en el issue después del archivo.
