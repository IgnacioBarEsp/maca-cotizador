Originating issue: [#108](https://github.com/IgnacioBarEsp/maca-cotizador/issues/108), sub-issue de [#71](https://github.com/IgnacioBarEsp/maca-cotizador/issues/71).

Cada tarea se marca solo cuando su evidencia existe.

## 1. Preparación

- [x] 1.1 Crear #108 con la Historia Original, la enriquecida y el bloque de readiness; agregarlo al Project y ligarlo a #71. Gate de propose: 13 PASS y 0 FAIL (14 de noviembre de 2026).
- [x] 1.2 Leer el Anexo XXVIII, la rúbrica del Anexo XXX, la tesis de ejemplo del ITESZ y el reporte preliminar entregado.

## 2. Redacción

- [x] 2.1 Redactar el plan de la tesis: estructura, rúbrica, reglas, verificación, calendario y herramientas.
- [x] 2.2 Redactar el capítulo I.
- [x] 2.3 Redactar las referencias en APA 7 con su tabla de verificación.
- [x] 2.4 Enlazar la tesis desde el índice de la residencia y la historia, y revisar las seis guías. Se actualizaron 00, 03, 04 y 05; 01 y 02 se revisaron sin cambio (`residency-state-review.json`, 18 nov 2026).

## 3. Calidad y cierre

- [x] 3.1 Verificar las citas.
  - Las cifras de INEGI y SIAP coinciden con el texto de sus documentos (páginas en la tabla de verificación).
  - Cada afirmación de Panko, Powell et al., Oldroyd et al. y la OCDE se limita a lo que se leyó de su fuente. Nielsen y Landauer se retiró porque no se leyó.
  - Kotler y Armstrong queda reservada para el capítulo III (14 nov 2026, después de las correcciones M1, M2 y M9).
  - La descripción de la OCDE se confirmó en el PDF del informe que proporcionó Ignacio: prólogo, p. 3 (18 nov 2026).
- [x] 3.2 Barrer datos privados de MACA y secretos en los archivos del change: 0 nombres, precios, recetas, teléfonos o correos (14 nov 2026).
- [x] 3.3 Hacer una revisión adversarial independiente y corregir sus Blockers y Majors.
  - Primera pasada (14 nov): 0 Blockers, 9 Majors, Minors y 3 preguntas. Todo se corrigió en el texto.
  - Re-verificación: M1 a M9 resueltos, sin Blockers ni Majors nuevos. Sus 6 Minors también se corrigieron:
    - la página de Powell;
    - el motivo de los precios altos;
    - la frecuencia de P6;
    - la tarea pendiente de la OCDE;
    - `design.md`;
    - la cifra de la ENDUTIH en las conclusiones.
- [x] 3.4 Resolver el efecto del ajuste de plataforma (web y Android, D-032) en el título registrado. Ignacio confirmó que el título se conserva; quedó registrado en #108 (issuecomment-6983530539, 18 nov 2026).
- [x] 3.5 Registrar en #108 la aprobación de Ignacio del texto del capítulo: «Apruebo» (issuecomment-6983530539, 18 nov 2026).
- [x] 3.6 Validar: OpenSpec estricto, `residency:state:check`, enlaces, sync, opsx y doctor; capturar la deuda y pasar `npm run sdd:ready:archive -- --change write-thesis-chapter-1 --run-local` sin FAIL.
  - Resultados (18 nov 2026): OpenSpec 12 de 12; state check PASS; 129 enlaces y 0 rotos; sync estable; opsx 32 PASS y 0 FAIL; doctor PASS.
  - Deuda: captura clean y gate pre-archive PASS.
  - Gate de archivo: 16 PASS; el único FAIL era esta tarea pendiente.

## Cierre del repositorio

Fuera de la lista de tareas:
- archivar;
- redactar el Purpose de la spec nueva;
- commits por rutas explícitas;
- PR que cierre #108, CI y merge.
