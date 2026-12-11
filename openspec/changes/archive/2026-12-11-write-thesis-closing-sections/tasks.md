Originating issue: #243.

Cada tarea se marca solo cuando su evidencia existe.

## Preparación

- [x] Revisar el estado de la tesis, el borrador F7 de T02, el Anexo XXVIII y las evidencias E-038 a E-050. Evidencia: `brownfield-baseline.md`.
- [x] Pasar el gate de propuesta. Evidencia: `npm run sdd:ready:propose -- --issue 243`, 13 PASS y 0 FAIL (10 dic 2026), tras quitar #71 y #66 de las dependencias porque no bloquean.

## Redacción

- [x] Capítulo VI al corte del 10 de diciembre, con la sección 6.6 y las Tablas 6.4 y 6.6 nuevas. Evidencia: `capitulo-6-resultados.md`; suites ejecutadas sobre `a68ae5a`: compartido 12 archivos y 115 pruebas, Worker 17 y 146 de Vitest más 7 de Node, aplicación 56 y 622 de Vitest más 9 de Node, todas PASS; total 899.
- [x] Marcas «[pendiente de medición: …]» con su método en el capítulo VI y en las conclusiones. Evidencia: 16 marcas «[pendiente de medición: …]» en el PDF exportado (12 en el capítulo VI, 3 en las conclusiones y 1 en el resumen) y 3 «[pendiente: …]» (agradecimientos y Anexos B y C), sin ninguna «(por revisar)».
- [x] Conclusión general, objetivos 3, 7 y 8 al día y trabajo futuro. Evidencia: `conclusiones.md`.
- [x] Anexos B a E y rubro 13 declarado no aplicable. Evidencia: `anexos.md`.
- [x] Resumen, índice de la tesis, glosario, historia y guía 04 al mismo corte. Evidencia: diff del change.
- [x] Leyendas de tabla de anexo en el exportador. Evidencia: `node --test scripts/thesis/exportar.test.mjs`, 9 PASS y 0 FAIL.

## Calidad y cierre

- [x] Exportar el F7 borrador con la portada privada. Evidencia: `dist/tesis.pdf` de 163 páginas tras la revisión T03; índice con las Tablas 6.4 a 6.6 y E.1 y los Anexos A a E; copia privada del F7 en la carpeta privada de entrega, regenerada tras la revisión T03.
- [x] Ejecutar `npm run openspec:validate` y los comprobadores de documentación. Evidencia: 19 passed y 0 failed; `residency:state:check` sin FAIL; `project-os:check` PASS; 118 enlaces relativos y 0 rotos (10 dic 2026).
- [x] Revisión adversarial independiente sin Blockers ni Majors abiertos. Evidencia: [E-052](../../../../docs/residencia/evidence/E-052-thesis-closing-sections-review.md); 2 Majors y 8 Minors corregidos en `c528850`, Q2 queda para Ignacio.

## Fuera de alcance

- Llenar las 16 marcas «[pendiente de medición: …]» y las 3 «[pendiente: …]» (agradecimientos y Anexos B y C) no forma parte de este change: las primeras esperan la medición con MACA (#66) y las segundas las escribe Ignacio. Deben llenarse o retirarse antes de la entrega en Classroom.

El PR, la CI, la fusión y el cierre de #243 se registran en el issue después del archivo.
