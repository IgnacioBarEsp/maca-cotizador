Originating issue: [#122](https://github.com/IgnacioBarEsp/maca-cotizador/issues/122), sub-issue de [#71](https://github.com/IgnacioBarEsp/maca-cotizador/issues/71).

Cada tarea se marca solo cuando su evidencia existe.

## 1. Preparación

- [x] 1.1 Crear #122 con la Historia Original, la enriquecida y el bloque de readiness; agregarlo al Project (En progreso, fase Documentación y entrega). Gate de propose: 13 PASS y 0 FAIL (28 de noviembre de 2026).
- [x] 1.2 Reunir fichas de fuentes verificadas para el método (desarrollo iterativo, deuda técnica, revisión de código, pruebas de usabilidad con pocos participantes) con URL y sección.

## 2. Redacción

- [x] 2.1 Redactar el capítulo IV con la numeración 4.1 a 4.8:
  - SDD con OpenSpec;
  - diseño centrado en las usuarias con el contrato visual;
  - el procedimiento de un cambio con un ejemplo archivado;
  - las herramientas de gestión y evidencia;
  - el cronograma y la estrategia de validación.
  - Hecho (28 nov 2026): `docs/residencia/tesis/capitulo-4-metodologia.md`, actualizado tras integrar #112 y #115.
- [x] 2.2 Agregar sus referencias en APA 7 con su verificación. Hecho (28 nov 2026): sección «Referencias del capítulo IV» de `referencias.md`, con su tabla de verificación; las fuentes internas usan 2026h a 2026t para no chocar con el capítulo III.
- [x] 2.3 Registrar el capítulo en el plan de la tesis, la historia y la guía 04, y revisar las seis guías en `residency-state-review.json`. Hecho (28 nov 2026).

## 3. Calidad y cierre

- [x] 3.1 Verificar las citas contra sus fichas y cada dato del proyecto contra su evidencia, decisión o cambio archivado. Hecho en la revisión y la re-verificación (28 nov 2026).
- [x] 3.2 Barrer datos privados de MACA y secretos en los archivos del change: nombres de personas, factores, precios, recetas, teléfonos, correos, identificadores y horas reales. Hecho (28 nov 2026): 0 nombres de personas de MACA, 0 montos y ninguna hora real.
- [x] 3.3 Hacer una revisión adversarial independiente y corregir sus Blockers y Majors. Hecho (28 nov 2026): primera pasada con 1 Blocker, 9 Majors, 16 Minors y 4 Questions; todo corregido y re-verificado sin Blockers ni Majors nuevos; los 8 Minors de la re-verificación también se corrigieron.
- [x] 3.4 Registrar en #122 la decisión de Ignacio del 30 de noviembre de 2026: revisará la tesis completa al final, en lugar de aprobar cada capítulo (https://github.com/IgnacioBarEsp/maca-cotizador/issues/122#issuecomment-7300156041).
- [x] 3.5 Validar: OpenSpec estricto, `residency:state:check`, enlaces, sync, opsx y doctor; capturar la deuda y pasar `npm run sdd:ready:archive -- --change write-thesis-chapter-4 --run-local` sin FAIL. Evidencia (30 nov 2026): validaciones registradas en `readiness.json` (18 passed y 0 failed en OpenSpec; 12 archivos Markdown y 68 enlaces relativos sin rotos; sync estable; opsx 38 PASS; doctor PASS), deuda `clean` capturada en `debt-assessment.json` y gate de archivo sin FAIL.

## Cierre del repositorio

Fuera de la lista de tareas:
- archivar;
- commits por rutas explícitas;
- PR que cierre #122, CI y merge.
