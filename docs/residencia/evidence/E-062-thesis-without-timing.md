# E-062 — Tesis sin cronometraje y agradecimientos (#266)

Fecha: 11 de diciembre de 2026. Issue: [#266](https://github.com/IgnacioBarEsp/maca-cotizador/issues/266). Change: `close-thesis-without-timing`. Decisión: [D-052](../03-decisions.md#cierre-sin-cronometraje-11-de-diciembre-de-2026).

## Resultado

La tesis ya no anuncia el cronometraje. La línea base es la respuesta que una florista dio el 6 de diciembre de 2026: dos tiempos de 60 y 87 segundos con su hoja (#23). La hipótesis queda sin contrastar y no se reescribe.

El motivo de la cancelación queda registrado. Se pidieron los cinco casos a las dos floristas y solo llegó esa respuesta. Ignacio decidió no insistir, para no pedirles la tarea que evitan.

El capítulo VI separa el tiempo activo, que es corto, del tiempo de respuesta, que la florista estimó entre 30 minutos y una hora y media. Atribuye a Ignacio, con D-052, que la tarea es corta pero la idea de hacerla les pesa. Esa frase resume lo que ellas le contaron y su propia lectura, y la respalda el levantamiento (E-007, hallazgos H1 y H8).

El giro que pidió Ignacio entra como aporte por comprobar: que cotizar con la app les pese menos. Lo apoyan varias decisiones de diseño, como el cálculo desde la receta, los 10 toques y los sonidos de E-040, y las opiniones sobre las demostraciones. Su efecto con uso real se evalúa en la prueba de uso, con una marca pendiente.

El objetivo 8 queda no cumplido, como eligió Ignacio: no hubo tanda con el sistema, y la tesis conserva el protocolo, los dos tiempos y el motivo. La capacitación y su prueba de uso siguen pendientes. Los agradecimientos nombran a Daniela y a Stephanie por su nombre de pila, y al asesor interno, cuyo nombre se toma de la portada privada.

## Revisiones

Cinco revisiones de solo lectura, cada una en contexto limpio. Los informes completos se conservan fuera del repositorio.

| Revisión | Alcance | Hallazgos | Cierre |
|---|---|---|---|
| Revisión adversarial | Diff contra `19cc08f`, criterios de #266, #23 y el primer mensaje de Ignacio | 0 Blockers, 5 Majors, 11 Minors y 3 preguntas | Majors 2 a 5 corregidos. El 1 (motivo de la cancelación) se cerró con la respuesta de Ignacio |
| Revisión de las correcciones | El diff corregido | 0 Blockers, 1 Major (faltaban esta evidencia y `readiness.json`) y 7 Minors | Major cerrado con este archivo; Minors corregidos |
| Revisión del giro | Diff contra `4d4173b`: motivo, giro, «Daniela» y respaldo de la demora | 0 Blockers, 3 Majors, 7 Minors y 2 preguntas | Majors corregidos. La sección 6.4 ya no da por respaldado lo que E-007 no dice. La tesis ya no atribuye a las floristas una «resistencia» que no expresaron. Esta evidencia está al día. Minors corregidos |
| Revisión del objetivo 8 | Diff que marca el objetivo 8 como no cumplido | 0 Blockers, 0 Majors, 5 Minors y 2 preguntas | Minors corregidos, salvo que la Tabla 1.3 conserva el estado porque así se pidió. La elección de Ignacio quedó citada en D-052 |
| Comprobación final | El diff completo antes de archivar | Ver «Comprobaciones» | — |

## Comprobaciones

- `npm run openspec:validate`: 19 aprobados y 0 fallidos, con el change en modo estricto.
- `npm run sdd:ready:archive -- --change close-thesis-without-timing --run-local`: 0 FAIL.
- Exportador: `node --test scripts/thesis/exportar.test.mjs` da 9 aprobadas y 1 fallida. La fallida comprueba cómo se resuelven en Windows las rutas `.exe`. Falla igual en `19cc08f` sin este change, porque este entorno es Linux.
- `node scripts/thesis/exportar.mjs`, sin la portada privada: PDF ignorado por Git, con cuatro marcas «[pendiente: …]» (dos de la prueba de uso, el manual y la carta) y ninguna «(por revisar)». Los agradecimientos salen con el marcador neutro del asesor.
- Enlaces relativos y anclas de los archivos Markdown cambiados: 0 rotos.

## Límites y pendientes

- **FAIL, gate de propuesta:** `npm run sdd:ready:propose -- --issue 266` no puede leer el issue en este entorno, que bloquea la consulta GraphQL de `gh issue view`, y #266 no tiene el bloque `pre-propose`. No se presenta como PASS.
- **SKIP, versión en Word:** se genera, pero no se revisó.
- **Evidencia pendiente:** no hay en el repositorio versionado una cita textual de las floristas que diga que cotizar no les gusta o se les dificulta. Esa cita estaría en los chats de WhatsApp o en las transcripciones privadas de E-007 (F4). La tesis usa solo las descripciones resumidas de E-007 y la razón del 6 de diciembre en #23.
- **Ignacio:**
  - la lectura final de los agradecimientos y posibles agradecimientos nuevos;
  - si quiere, con su asesor, reformular la hipótesis en un cambio aparte.
- **Pregunta abierta de la revisión:** si el corte «al 10 de diciembre» del resumen y la introducción debe mencionar la cancelación del 11.
- El resumen supera las 250 palabras desde antes de este change.

## Rollback

Revertir los commits del change restaura la tesis, las decisiones, los criterios, las guías y este índice. La portada y el PDF privados no están en Git.
