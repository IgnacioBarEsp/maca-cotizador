Originating issue: [#113](https://github.com/IgnacioBarEsp/maca-cotizador/issues/113), sub-issue de [#71](https://github.com/IgnacioBarEsp/maca-cotizador/issues/71).

Cada tarea se marca solo cuando su evidencia existe.

## 1. Preparación

- [x] 1.1 Crear #113 con la Historia Original, la enriquecida y el bloque de readiness; agregarlo al Project (En progreso, fase 8) y ligarlo a #71. Gate de propose: 13 PASS y 0 FAIL (27 de noviembre de 2026).
- [x] 1.2 Leer el rubro 6 del Anexo XXVIII en el plan de la tesis, el capítulo I, E-007 y las decisiones que el capítulo cita.

## 2. Redacción

- [x] 2.1 Redactar el capítulo II: empresa, giro, ubicación y mercado, organización y roles, proceso actual, problemática en contexto, sector, área de intervención y puesto del residente (borrador del 26 nov 2026).
- [x] 2.2 Resolver cada dato con dos versiones: la versión sin el dato de MACA donde la empresa no ha respondido; el asesor interno con su nombre; la Tabla 2.6 generalizada y sin la condición de salud de la sección 2.6, por falta de consentimiento.
- [x] 2.3 Agregar las referencias nuevas en APA 7, su tabla de verificación, las fuentes consultadas que no se usaron y la regla de letras a `referencias.md`.
- [x] 2.4 Corregir los ocho lugares que afirmaban que el título registrado se conserva: capítulo I (1.1.5), D-001, plan de la tesis, historia, guías 01, 04 y 05, y contexto y fuentes.
- [x] 2.5 Registrar el capítulo II en la historia y en la guía 04, agregar a la guía 02 los datos que solo MACA puede confirmar y revisar las seis guías: 01, 02, 04 y 05 actualizadas; 00 y 03 sin cambio (`residency-state-review.json`, 27 nov 2026).

## 3. Calidad y cierre

- [x] 3.1 Verificar las citas: cada fuente externa nueva se abrió el 26 nov 2026 y su página o sección está en la tabla de verificación; la revisión adversarial confirmó las cifras y corrigió las atribuciones.
- [x] 3.2 Barrer datos privados de MACA y secretos en los archivos del change: 0 nombres de personas de MACA, precios, recetas, teléfonos, correos ni domicilios (27 nov 2026).
- [x] 3.3 Hacer una revisión adversarial independiente y corregir sus Blockers y Majors: 0 Blockers, 5 Majors, 9 Minors y 3 Questions, todos corregidos en el texto (27 nov 2026). Majors: afirmaciones más fuertes que su fuente (1, el personal femenino del comercio no es dirección; 2, la falta de aviso de privacidad se limita a las fuentes revisadas; 3, quién avisa en la tienda), el título registrado (4) y los datos de MACA sin versión alternativa (5).
- [x] 3.4 Registrar la aprobación de Ignacio del texto del capítulo, con el asesor interno y el nombre de la carrera, en #113 (issuecomment-7233961220, 27 nov 2026).
- [x] 3.5 Validar: OpenSpec estricto, `residency:state:check`, enlaces, sync, opsx y doctor; capturar la deuda y pasar `npm run sdd:ready:archive -- --change write-thesis-chapter-2 --run-local` sin FAIL.
  - Resultados (27 nov 2026): OpenSpec 14 de 14; state check PASS; 97 enlaces y 0 rotos; sync estable; opsx 34 PASS y 0 FAIL; doctor PASS.
  - Deuda: captura clean y gate pre-archive PASS.
  - Gate de archivo: 16 PASS; el único FAIL era esta tarea pendiente.

## Cierre del repositorio

Fuera de la lista de tareas:
- archivar;
- commits por rutas explícitas;
- PR que cierre #113 y #12, CI y merge.
