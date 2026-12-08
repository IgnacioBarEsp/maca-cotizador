Originating issue: #196.

Cada tarea se marca solo cuando su evidencia existe.

## Preparación

- [x] Ejecutar `npm run sdd:ready:propose -- --issue 196`. Evidencia: PASS 13, FAIL 0 (7 dic 2026).
- [x] Cotejar los extremos de los capítulos I y IV y del Plan 10. Evidencia: `brownfield-baseline.md`.

## Redacción

- [x] Alinear la medición de la sección 1.4 del capítulo I con el tiempo activo. Evidencia: párrafo «Medición» de la sección 1.4, con los extremos de la sección 4.7.3.
- [x] Añadir el tiempo de respuesta a los indicadores complementarios de 1.4. Evidencia: viñeta «Tiempo de respuesta en la práctica», atribuida a una de las floristas como comunicación personal.
- [x] Registrar D-050, la fila de la historia y la entrada del registro de actualizaciones. Evidencia: sección «Medición de la hipótesis» de `03-decisions.md`, fila del 6–7 dic en `04-history.md` y entrada del 7 de diciembre en la guía 04.

- [x] Corregir los hallazgos de la revisión adversarial. Evidencia: 1.4 con el protocolo vigente y la herramienta abierta (R-01, R-02); 4.8.2, conclusión del objetivo 8, CA-SES-01, guía 02 y Plan 10 alineados (R-02, R-04); «En la línea base» en lugar de «Antes del sistema» (R-05); umbral y extremo de los dos tiempos corregidos en #23 (R-03, R-06); regla de comunicaciones personales en el README de la tesis (R-07).

- [x] Corregir los hallazgos de la reverificación. Evidencia: nota de actualización al final de la sección 4.7.3, que conserva su corte y la Tabla 4.8 al 28 de noviembre (N-01, N-05); CA-CAP-01 describe la segunda tanda con el mismo formulario (N-02); el Plan 10 se conserva como antecedente con su nota (N-03); las tareas y `readiness.json` se cierran con su evidencia (N-04).

## Calidad y cierre

- [x] Ejecutar `npm run openspec:validate`. Evidencia: 19 passed, 0 failed (7 dic 2026).
- [x] Ejecutar `node --test scripts/thesis/exportar.test.mjs` y la exportación local. Evidencia: 6 pass, 0 fail; `node scripts/thesis/exportar.mjs` generó `dist/tesis.docx` y `dist/tesis.pdf`, ignorados por Git (7 dic 2026).
- [x] Ejecutar `npm run residency:state:check`. Evidencia: PASS residency-state-review (align-quote-time-measure) y PASS private-sources (8 dic 2026).
- [x] Revisar enlaces, neutralidad y ausencia de datos privados. Evidencia: 16 archivos Markdown tocados, 155 enlaces relativos y anclas, 0 rotos; el barrido de la revisión no halló nombres, teléfonos, precios, recetas ni rutas privadas.
- [x] Revisión adversarial independiente, con 0 Blockers y 0 Majors abiertos. Evidencia: https://github.com/IgnacioBarEsp/maca-cotizador/issues/196#issuecomment-7513796694.
