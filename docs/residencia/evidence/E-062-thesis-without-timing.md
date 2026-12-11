# E-062 — Tesis sin cronometraje y agradecimientos (#266)

Fecha: 11 de diciembre de 2026. Issue: [#266](https://github.com/IgnacioBarEsp/maca-cotizador/issues/266). Change: `close-thesis-without-timing`. Decisión: [D-052](../03-decisions.md#cierre-sin-cronometraje-11-de-diciembre-de-2026).

## Resultado

La tesis ya no anuncia el cronometraje. La línea base queda como la respuesta que una florista dio el 6 de diciembre de 2026 (dos tiempos de 60 y 87 segundos con su hoja, #23), y la hipótesis queda sin contrastar. El capítulo VI separa el tiempo activo, que es corto, del tiempo de respuesta, que la florista estimó entre 30 minutos y una hora y media, y atribuye a Ignacio, con D-052, que la tarea es corta pero la idea de hacerla les pesa. La capacitación y su prueba de uso siguen pendientes. Los agradecimientos nombran a las dos floristas por su nombre de pila y al asesor interno, cuyo nombre se toma de la portada privada.

## Revisiones

Dos revisiones de solo lectura, cada una en contexto limpio. Los informes completos se conservan fuera del repositorio.

| Revisión | Alcance | Hallazgos | Cierre |
|---|---|---|---|
| Revisión adversarial | Diff contra `19cc08f`, criterios de #266, #23 y el mensaje de Ignacio | 0 Blockers, 5 Majors, 11 Minors y 3 preguntas | Majors 2 a 5 corregidos; el 1 pasa a pregunta para Ignacio |
| Revisión de las correcciones | El diff corregido | 0 Blockers, 1 Major (faltaban esta evidencia y `readiness.json`), 7 Minors y 5 preguntas | Major cerrado con este archivo; Minors corregidos |

- **Major 1, ahora pregunta:** #266 pide explicar por qué se canceló el cronometraje. El mensaje de Ignacio no da el motivo, y la tesis no lo inventa: dice que lo canceló el autor. Ignacio debe darlo en su lectura final.
- **Major 2 corregido:** la apreciación sobre la demora se atribuye a Ignacio con D-052 y su fecha, sin negar que la florista diera una razón parecida.
- **Major 3 corregido:** el capítulo V, la sección 4.9, la guía 03 y el plan de horas ya no presentan la medición como vigente.
- **Majors 4 y 5 corregidos:** la spec admite los nombres de pila de las floristas solo en los agradecimientos y el estado «cancelada, con su decisión» en el capítulo IV.

## Comprobaciones

- `npm run openspec:validate`: 19 aprobados y 0 fallidos, con el change en modo estricto.
- Exportador: `node --test scripts/thesis/exportar.test.mjs` da 9 aprobadas y 1 fallida. La fallida comprueba cómo se resuelven en Windows las rutas `.exe` y falla igual en `19cc08f` sin este change, porque este entorno es Linux.
- `node scripts/thesis/exportar.mjs`, sin la portada privada: PDF de 165 páginas, ignorado por Git, con tres marcas «[pendiente: …]» (prueba de uso, manual y carta), ninguna «(por revisar)», y los agradecimientos con el marcador neutro del asesor.
- Enlaces relativos y anclas de los archivos Markdown cambiados: 0 rotos.

## Límites y pendientes

- **FAIL — gate de propuesta:** `npm run sdd:ready:propose -- --issue 266` no puede leer el issue en este entorno, que bloquea la consulta GraphQL de `gh issue view`, y #266 no tiene el bloque `pre-propose`. No se presenta como PASS.
- **SKIP — versión en Word:** se genera, pero no se revisó.
- **Ignacio:** la lectura final de los agradecimientos y posibles agradecimientos nuevos, el motivo de la cancelación, si la apreciación sobre la demora es suya o también de la florista, y el nombre con el que la florista prefiere aparecer.
- **Preguntas abiertas de la revisión:** si el objetivo 8 queda «Parcial» o «No cumplido», y si el corte «al 10 de diciembre» del resumen y la introducción debe mencionar la cancelación del 11.
- El resumen supera las 250 palabras desde antes de este change.

## Rollback

Revertir el commit restaura la tesis, las decisiones, los criterios, las guías y este índice; la portada y el PDF privados no están en Git.
