Originating issue: [#143](https://github.com/IgnacioBarEsp/maca-cotizador/issues/143).

## 1. Preparación

- [x] 1.1 Confirmar #143 y su Project, el cierre de #122 y el gate de propuesta. Evidencia: 13 PASS, 0 FAIL y 0 EXCEPTION, sobre el worktree basado en `6a678bc`.
- [x] 1.2 Fijar el corte y registrar la numeración histórica de #143 y el estado de #121 y #134. Evidencia: `brownfield-baseline.md` y `design.md`.

## 2. Capítulo y figuras

- [x] 2.1 Incorporar el capítulo V, sus fuentes y su vínculo desde el índice de la tesis. Evidencia: capítulo y referencias en `docs/residencia/tesis/` y revisión de seis guías en `residency-state-review.json`.
- [x] 2.2 Cotejar afirmaciones y estados contra sus fuentes e inspeccionar los derivados. Evidencia: seis tablas, referencias verificadas y tres PNG de prueba inspeccionados, sin metadatos textuales ni EXIF. Barrido de privacidad registrado en `readiness.json`.
- [x] 2.3 Maquetar las figuras 5.1, 5.2, 5.3, 5.4 y 5.8. Se inspeccionaron los cinco diagramas, incluido el comparativo estructural de la figura 5.4. Las ocho figuras tienen número, título, nota y procedencia verificable.

## 3. Validación y revisión

- [x] 3.1 Ejecutar las validaciones de la entrega. Evidencia al 30 de noviembre de 2026: OpenSpec 18/0, 203 enlaces relativos sin roturas, constructor 354/0, residencia 24/0, arnés 17/0, sync estable, OPSX 38/0 y doctor PASS. Detalle en `readiness.json`.
- [x] 3.2 Registrar la revisión adversarial y corregir los Blockers, Majors y Minors. El registro de abajo identifica el commit de cada corrección.
- [x] 3.3 Capturar el assessment de deuda. `project-os debt capture` dio PASS, resultado `clean` y cero cambios en el registro.

El 30 de noviembre de 2026, hora de Ciudad de México, se ejecutó `npm run sdd:ready:archive -- --change write-thesis-chapter-5 --run-local` con las tareas completas. Resultado: 17 PASS, 0 FAIL y 0 EXCEPTION. OpenSpec 1.6.0 archivó el cambio e incorporó dos requisitos a `residency-thesis`. El nombre del directorio usa la fecha local. #143 conserva el trabajo restante del capítulo VI y del PDF.

## Revisión adversarial del 30 de noviembre de 2026

La revisión independiente sobre `3d057c4` registró 5 Blockers, 8 Majors, 4 Minors y 1 Question. Se aplicaron 17 correcciones. Q1 queda abierta.

| ID | Corrección o pendiente | Commit |
|---|---|---|
| B1 | E1, los nombres por porcentaje real y G1 quedan como parciales, con E-020 de la rama de #121. 134-A sigue pendiente. | `72eea0e` |
| B2 | Se registró el contraste de E1 verificado en Edge y las comprobaciones físicas pendientes. | `72eea0e` |
| B3 | Se documentó el segundo plan con diez ramos existentes, cero altas y el mismo diagnóstico. | `72eea0e` |
| B4 | Se corrigieron al 30 de noviembre el corte local y la fecha de la lista A en los documentos del cambio. | `72eea0e` |
| B5 | Se sustituyó la proporción comercial por la fórmula general y se verificó su ausencia del texto y las figuras. | `72eea0e` |
| M1 | Se distinguieron la secuencia prevista por D-043 y la integración efectiva del 28 y 29 de noviembre. | `72eea0e` |
| M2 | CA-CAT-07, la prueba del paquete en QA y la carga definitiva de CA-CAL-16 quedaron identificadas por alcance y entorno. | `72eea0e` |
| M3 | Se separaron la proyección pública, el envío físico, la simulación en Edge y la prueba automatizada del reenvío. | `72eea0e` |
| M4 | CA-CAL-01 quedó parcial por dispositivo y acciones. CA-CAL-03 quedó como comprobación del aviso web. | `72eea0e` |
| M5 | Se distinguieron los datos derivados ejercitados, los pendientes, la fusión parcial y el registro inicial de retención. | `72eea0e` |
| M6 | Se unificó Nielsen (1994) en III y V y se dejó una entrada de Moran y Gordon (2023). | `72eea0e` |
| M7 | Se añadieron localizadores directos y las fuentes de las dos tablas que usan E-020. | `72eea0e` |
| M8 | Se incorporaron las cinco figuras, se inspeccionaron los ocho PNG y se precisó la distribución del rubro 12. | `72eea0e` |
| m1 | Se sustituyeron los anglicismos y expresiones informales señalados. | `72eea0e` |
| m2 | Se separaron número, título en cursiva y nota en ocho figuras y seis tablas. | `72eea0e` |
| m3 | CA-PED-08 quedó asociado al borrado concurrente. CA-PED-05 y CA-PED-09–10 conservan su alcance. | `72eea0e` |
| m4 | Se distinguieron el indicador durante el arranque y el interruptor con reducción de movimiento activa. | `72eea0e` |
| Q1 | Abierta para la sesión con MACA. Se confirmarán el catálogo, los casos y el entorno que se usarán en la medición del capítulo VI. | Registrada en `72eea0e` |
