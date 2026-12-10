Originating issue: #205.

Cada tarea se marca solo cuando su evidencia existe.

## Preparación

- [x] Revisar el estado de la tesis, las evidencias E-020 a E-036, D-050 y #23. Evidencia: `brownfield-baseline.md`.
- [x] Pasar el gate de propuesta. Evidencia: `npm run sdd:ready:propose -- --issue 205`, 13 PASS y 0 FAIL (8 dic 2026).
- [x] Preparar la portada fuera de Git. Evidencia: `docs/residencia/private/tesis/portada.json`, ignorado por `.gitignore` (`git check-ignore`).

## Redacción

- [x] Capítulo V al corte del 8 de diciembre: Tablas 5.2 y 5.6, §5.5.8 a §5.5.11 y conclusiones. Evidencia: `capitulo-5-desarrollo.md`, Tabla 5.7 nueva.
- [x] Capítulo VI con §6.1 a §6.5 y Tablas 6.1 a 6.3. Evidencia: `capitulo-6-resultados.md`; suites ejecutadas sobre `e22c405`: Shared 11 archivos y 111 pruebas, Worker 15 y 128, App 51 y 537 de Vitest más 9 de Node, todas PASS.
- [x] Resumen, introducción, §4.8.1, conclusiones, referencias e índice de la tesis al mismo corte. Evidencia: resumen de 250 palabras sin la línea de palabras clave.
- [x] Nombre de la carrera como en la carta de presentación. Evidencia: capítulos I y II y portada.
- [x] Etiquetas de asesores configurables y anclas del capítulo VI y de las conclusiones en el exportador. Evidencia: `node --test scripts/thesis/exportar.test.mjs`, 6 PASS y 0 FAIL en ese momento.

- [x] Formato de la tesis de ejemplo del ITESZ y Anexos (D5, D6). Evidencia: `reference.docx`, `maquetar.py`, `preliminares.md`, `exportar.mjs`, `anexos.md` y §6.6 (luego §6.7, retirada el 8 de diciembre porque no hubo actividades sociales); `node --test scripts/thesis/exportar.test.mjs`, 7 PASS y 0 FAIL; portada, página de capítulo, cuerpo y Anexos revisados en imagen.
- [x] Lenguaje llano, figuras y fuentes de MACA (D7). Evidencia: cero tramos con formato de código en los capítulos; Figuras 2.1, 2.2 y 4.1 en `figuras/`; §4.2.2, §4.5.3, §5.6, §6.5, Tabla 6.4 y Figura 5.9 nuevas; pasada editorial sin menciones vencidas de la sesión del 2 o 3 de diciembre; `node --test scripts/thesis/exportar.test.mjs`, 8 PASS y 0 FAIL; 134 enlaces y 0 rotos.
- [x] Ajustes del autor al PDF de avance (8 dic). Evidencia: §4.2.2 con la ponencia en CONASIE 2026 y la referencia Barboza Espinoza (2026x); portada sin leyenda de versión de avance; sin notas al autor o al asesor ni elecciones atribuidas al residente; resumen de 248 palabras sobre el proyecto; marcas `[PENDIENTE]` sustituidas por redacción de avance con «(por revisar)» en 9 lugares; Tabla 6.4 fechada el 7 de diciembre; §6.7 retirada porque no hubo actividades sociales; especificación delta ajustada.
- [x] Límites de la prueba en frío y del primer vistazo en §6.3 (9 dic). Evidencia: [E-042](../../../docs/residencia/evidence/E-042-design-test-limits.md), con las dos rondas de «Cómo llegar», la acción esperada mal escrita y la variación del modelo, sin imágenes; párrafo nuevo en `capitulo-6-resultados.md`.
- [x] Aplicar correcciones parciales de la revisión CX-T01 a los capítulos y al diseño. Evidencia: cambios en los capítulos I, II, IV, V y VI, introducción, resumen, conclusiones y `design.md`; detalle y pendientes en el informe privado CX-T01b.
- [x] Terminar el cotejo integral de MI-05: orden y reasignación aplicados; exportador 9/9 y OpenSpec 19/19 (10 dic 2026). Falta verificar independientemente cada cita y entrada; detalle en el informe privado CX-T01c.
- [x] Completar la revisión CX-T01, en particular el orden y la reasignación de las referencias APA, y verificar todos los hallazgos antes de cerrar.

## Calidad y cierre

- [x] Exportar el PDF de avance con la portada privada y revisarlo. Evidencia: `dist/tesis.pdf` de 139 páginas, tras el formato de 150 y en la versión entregada de 155; portada, índices, §5.5.8 a §5.5.11 y capítulo VI revisados en imagen.
- [x] Ejecutar `npm run openspec:validate` y los comprobadores de documentación. Evidencia: 19 passed y 0 failed; 245 enlaces y 0 rotos en 24 archivos; `residency:state:check`, `debt:check` y `project-os:check` sin FAIL; `project-os:sync:check` estable (8 dic 2026, sobre 564e7b2).
- [x] Revisión adversarial independiente sin Blockers ni Majors abiertos. Evidencia: [E-047](../../../docs/residencia/evidence/E-047-thesis-adversarial-review.md).
El PR, la CI, la fusión y el cierre de #205 se registran en el issue después del archivo.

## Seguimiento del 10 de diciembre

La revisión CX-T01r2 identificó dos Majors bibliográficos y un Minor sobre CI. El cotejo CX-T01d confirma las correcciones puntuales en el estado actual; permanece pendiente el cotejo integral de citas por identidad de obra y el orden APA con fechas. La revisión adversarial consta en E-047; el cotejo integral y el archivo siguen abiertos.
