Originating issue: [#115](https://github.com/IgnacioBarEsp/maca-cotizador/issues/115), sub-issue de [#71](https://github.com/IgnacioBarEsp/maca-cotizador/issues/71).

Cada tarea se marca solo cuando su evidencia existe.

## 1. Preparación

- [x] 1.1 Crear #115 con la Historia Original, la enriquecida y el bloque de readiness; agregarlo al Project (En progreso, fase 8) y ligarlo a #71. Gate de propose: 13 PASS y 0 FAIL (28 de noviembre de 2026).
- [x] 1.2 Reunir fichas de fuentes verificadas por herramienta y por fundamento, con URL y sección.

## 2. Redacción

- [x] 2.1 Redactar el capítulo III: fundamentos (precio a partir del costo, diseño centrado en el usuario, aplicaciones locales primero, privacidad y ley de datos personales) y herramientas con la Tabla 3.1.
- [x] 2.2 Agregar sus referencias en APA 7 con su verificación y retirar Kotler y Armstrong (2018), reservada sin página verificada.
- [x] 2.3 Registrar el capítulo en el plan de la tesis, la historia y la guía 04, y revisar las seis guías en `residency-state-review.json`.

## 3. Calidad y cierre

- [x] 3.1 Verificar las citas: fichas con URL y sección; la ley leída en su texto vigente (artículos 1, 2, 5, 10 a 12, 14, 15 y 18); OpenStax 12.3 leída en el navegador; la Tabla 3.1 contrastada con los `package.json`.
- [x] 3.2 Barrer datos privados de MACA y secretos en los archivos del change: 0 nombres de personas de MACA, factores, precios, recetas, teléfonos, correos o identificadores; ninguna afirmación de cumplimiento legal (28 nov 2026).
- [x] 3.3 Hacer una revisión adversarial independiente y corregir sus Blockers y Majors: primera pasada con 1 Blocker, 12 Majors, 14 Minors y 6 Questions; la re-verificación dejó 20 resueltos, 7 parciales menores y ningún Blocker ni Major nuevo (28 nov 2026). Los parciales se corrigieron después: OpenStax en la lista principal, el término «centrado en el usuario», la razón de SQLite en el teléfono y el servidor, la descripción de SQLCipher y la versión de `expo-local-authentication`.
- [x] 3.4 Registrar en #115 la aprobación de Ignacio del texto del capítulo (issuecomment-7242472887, 28 nov 2026).
- [x] 3.5 Validar: OpenSpec estricto, `residency:state:check`, enlaces, sync, opsx y doctor; capturar la deuda y pasar `npm run sdd:ready:archive -- --change write-thesis-chapter-3 --run-local` sin FAIL. Evidencia (28 nov 2026): 14 de 14 specs y changes válidos, 44 enlaces relativos sin rotos, sync estable, opsx 34 PASS, doctor PASS, deuda `clean` y el gate de archivo sin FAIL.

## Cierre del repositorio

Fuera de la lista de tareas:
- archivar;
- commits por rutas explícitas;
- PR que cierre #115, CI y merge.
