Originating issue: #266.

Cada tarea se marca solo cuando su evidencia existe.

## Preparación

- [x] Verificar la línea base y lo que dijo cada quien contra #23 y el mensaje de Ignacio. Evidencia: `design.md`, D1, y `brownfield-baseline.md`.
- [x] Intentar el gate de propuesta. Evidencia: `npm run sdd:ready:propose -- --issue 266` dio FAIL en este entorno: no puede leer el issue (la consulta usa GraphQL, que aquí está bloqueado) y #266 no tiene el bloque `pre-propose`. Se registra como límite en E-062; no se presenta como PASS.

## Redacción

- [x] Registrar D-052 y marcar D-050 como sustituida en parte. Evidencia: `docs/residencia/03-decisions.md`.
- [x] Poner en pasado lo que anunciaba el cronometraje en los capítulos I, IV, V y VI, la introducción, las conclusiones, el resumen, las competencias y el Anexo E. Evidencia: diff de la tesis.
- [x] Presentar la línea base como la respuesta de una florista, con su fecha, y la hipótesis sin contrastar. Evidencia: sección 6.4 y Tabla 6.3.
- [x] Separar el tiempo activo del tiempo hasta empezar y atribuir cada dato a su fuente. Evidencia: sección 6.4 y D-052.
- [x] Mantener pendientes la capacitación y la prueba de uso. Evidencia: sección 6.7, CA-CAP-02 y guías.
- [x] Escribir los agradecimientos a las dos floristas, por su nombre de pila (Daniela, como pidió Ignacio, y Stephanie), y al asesor interno. Evidencia: `scripts/thesis/preliminares.md`.
- [x] Documentar el motivo de la cancelación y el giro hacia lo pesado de cotizar, con su respaldo en E-007 y E-040 y una marca pendiente para la opinión de las floristas en la prueba de uso. Evidencia: secciones 1.4, 6.4 y 6.7, conclusiones y D-052.
- [x] Marcar el objetivo 8 como no cumplido, como eligió Ignacio, conservando el protocolo, los dos tiempos y el motivo. Evidencia: Tabla 1.3, conclusiones, Tabla E.1 y D-052.
- [x] Actualizar criterios, guías, plan de experiencia, plan de horas, historia e índice de la tesis. Evidencia: diff y `residency-state-review.json`.

## Calidad y cierre

- [x] Ejecutar las comprobaciones de documentación y del exportador. Evidencia: `readiness.json`.
- [x] Revisión adversarial independiente sin Blockers ni Majors abiertos en el change. Evidencia: [E-062](../../../../docs/residencia/evidence/E-062-thesis-without-timing.md).

## Fuera de alcance

- Quedan cuatro marcas «[pendiente: …]»: dos de la prueba de uso (sección 6.7), el manual y la carta (anexos). Deben llenarse o retirarse, con la frase de la nota de lectura del capítulo VI que las anuncia, antes de la entrega.
- Son de Ignacio: la lectura final de los agradecimientos y posibles agradecimientos nuevos.
- Evidencia pendiente: una cita textual de las floristas, de los chats de WhatsApp o de las transcripciones privadas, que diga que cotizar no les gusta o se les dificulta. El repositorio versionado solo tiene sus descripciones resumidas en E-007 y la razón del 6 de diciembre en #23.
- El resumen supera las 250 palabras desde antes de este change; recortarlo queda para la lectura final.

El commit, el empuje a la rama y el cierre de #266 se registran en el issue después del archivo.
