# Tesis de residencia profesional

**Entregada en diciembre de 2026.** Queda una actualización: cuando las floristas prueben la app con el diseño v1.18, el [capítulo VI](capitulo-6-resultados.md) sumará cómo la sintieron, sus opiniones y cuánto tardan en cotizar ([#66](https://github.com/IgnacioBarEsp/maca-cotizador/issues/66), [D-066](../03-decisions.md#presentación-pública-21-de-diciembre-de-2026)). Lo que sigue es la historia de los avances.

**Estado:** plan aprobado en lo general por Ignacio el 14 de noviembre de 2026. Capítulo I aprobado el 18 de noviembre (#108). [Capítulo II](capitulo-2-marco-contextual.md) aprobado el 27 de noviembre (#113). [Capítulo III](capitulo-3-marco-teorico.md) aprobado el 28 de noviembre (#115). [Capítulo IV](capitulo-4-metodologia.md) cerrado el 30 de noviembre de 2026 tras su revisión adversarial (#122). Desde esa fecha Ignacio revisa la tesis completa al final, en lugar de aprobar cada capítulo.

El capítulo V quedó archivado el 30 de noviembre de 2026 tras la revisión adversarial (#143). La selección del catálogo, los casos y el entorno de medición se confirmará con MACA para el capítulo VI.

La introducción general, las competencias y el glosario quedaron archivados el 30 de noviembre de 2026 tras la revisión adversarial (#143). La introducción y el capítulo I declaran provisional el diseño de medición, cuyas decisiones se confirmarán con MACA.

El 8 de diciembre de 2026 la tesis se puso al día para la revisión de avance del asesor interno (#205). El capítulo V describe el sistema a esa fecha. El [capítulo VI](capitulo-6-resultados.md) reúne la verificación técnica, la comparación con la hoja del taller y la línea base parcial del tiempo; los resultados con MACA siguen marcados como pendientes.

El 10 de diciembre de 2026 (#243) el capítulo VI pasó al corte de ese día, con el conteo de pruebas, el respaldo, la retención y los toques por tarea, y con marcas «[pendiente de medición: …]» donde van los resultados con MACA. Se agregaron la conclusión general, el trabajo futuro y los Anexos B a E; el rubro 13 se declara no aplicable en la introducción de los Anexos.

El 11 de diciembre de 2026 (#258) se corrigieron los hallazgos del corte adversarial: los capítulos V y VI coinciden en lo verificado y lo pendiente, el capítulo V suma los rediseños del 10 de diciembre y el sitio público, y las conclusiones responden las preguntas de investigación. Las marcas «[pendiente…]» siguen hasta tener la medición y los documentos de Ignacio y MACA.

El 11 de diciembre de 2026 (#266) Ignacio canceló el cronometraje ([D-052](../03-decisions.md#cierre-sin-cronometraje-11-de-diciembre-de-2026)). La tesis presenta la línea base como la respuesta de una florista y la hipótesis como no contrastada, y suma los agradecimientos. Quedan cuatro marcas «[pendiente: …]»: dos de la prueba de uso con la capacitación (tareas sin ayuda y esfuerzo percibido al cotizar), el manual entregado y la carta firmada ([E-062](../evidence/E-062-thesis-without-timing.md)).

La tarde del 11 de diciembre de 2026 (#71) la tesis pasó al corte de ese día (versión 1bd5eb6 de la rama principal): el capítulo V suma los rediseños de Cotizar y Enviar (E-057), las confirmaciones con «Deshacer» (E-059), el teléfono de quien recibe (E-067), la pregunta al cambiar de pestaña (E-066) y el esqueleto de carga (E-068), además de la protección del servicio integrada la noche del 10 (E-054) y la app web más ligera (E-065); el capítulo VI actualiza el conteo de pruebas a 1125, los toques de cotizar y enviar, y la verificación en QA; las conclusiones, la Tabla E.1, la introducción y el resumen nombran el mismo corte. El resumen quedó en 247 palabras. Las cuatro marcas «[pendiente: …]» siguen.

El 14 de diciembre de 2026 la tesis pasó al corte de ese día (versión 0b75a94 de la rama principal): el capítulo V suma lo integrado del 12 al 14 (E-064, E-069 a E-077 y E-079, la auditoría de seguridad #232 y las rondas P-24 a P-28); el capítulo VI actualiza el conteo de pruebas a 1740 y describe la auditoría de dependencias: avisos corregidos y los restantes de herramientas de desarrollo; las conclusiones dan por cumplidas las tres formas de cotizar en los entornos de prueba; el Anexo B sintetiza el manual técnico, el borrador del manual de usuario y las guías 06 a 11; y el capítulo I, el VI y las conclusiones dicen igual que la hipótesis queda sin contrastar (D-052). Las cuatro marcas «[pendiente: …]» siguen.

## Qué se entrega

El reporte final de residencia del TecNM (Anexo XXVIII), redactado como tesis profesional. Se entrega en PDF por Classroom a más tardar el 18 de diciembre de 2026. Lo califican los asesores interno y externo con el Anexo XXX.

## Estructura

La estructura combina tres fuentes: el Anexo XXVIII, la rúbrica del Anexo XXX y la tesis de ejemplo del ITESZ (Ingeniería en Sistemas Computacionales, 2015).

| Capítulo | Contenido | Rubro del Anexo XXVIII | Puntos (Anexo XXX) |
|---|---|---|---|
| Preliminares | Portada, agradecimientos, resumen, índices | 1 – 4 | 7 |
| [Introducción general](introduccion-general.md) | Contexto, propósito y guía de lectura | 5 | 2 |
| I. Generalidades | Planteamiento del problema, problemas priorizados, objetivos, justificación, hipótesis y limitaciones | 7, 8 y 9 | 11 |
| II. Marco contextual | MACA D'tallitos, su proceso y el puesto del residente | 6 | Sin puntaje propio en el Anexo XXX |
| III. Marco teórico | Fundamentos y herramientas, cada una con su historia, su justificación y sus fuentes | 10 | 10 |
| IV. Metodología | Desarrollo guiado por especificaciones (SDD), diseño centrado en el usuario y procedimiento de las actividades | 11 | 5 |
| [V. Desarrollo del sistema](capitulo-5-desarrollo.md) | Requisitos, arquitectura, datos, diseño de experiencia e implementación por bloques | 12 | 45 (con VI) |
| [VI. Resultados](capitulo-6-resultados.md) | Pruebas, métricas contra la línea base, usabilidad e impacto económico | 12 (el 13 no aplica: no hubo actividades sociales) | (con V) |
| [Conclusiones](conclusiones.md) | Conclusiones, recomendaciones y experiencia profesional | 14 | 15 |
| [Competencias](competencias.md) | Competencias desarrolladas o aplicadas | 15 | 3 |
| Fuentes de información | Referencias en APA 7 | 16 | 2 |
| [Anexos](anexos.md) | A. [Glosario](glosario.md); B. manual de usuario y C. carta de autorización, con su documento pendiente; D. registros de productos (no constan); E. relación de objetivos, actividades y evidencias | 17 y 18 | — |

Los capítulos V y VI pesan 45 de 100 puntos. Por eso se alimentan durante todo el desarrollo con las evidencias E-0xx y las capturas de antes y después.

El [apartado de comparación de precios del capítulo VI](capitulo-6-resultados.md#62-comparación-del-cálculo-con-la-hoja-del-taller) incorpora los resultados ficticios de #121. La redacción y aprobación del resto del capítulo sigue su ciclo.

## Cómo se escribe cada capítulo

Cada capítulo es un ciclo SDD propio. Hasta el capítulo III, el siguiente empezaba cuando Ignacio aprobaba el anterior. Desde el 30 de noviembre de 2026, Ignacio revisa la tesis completa al final y cada capítulo cierra con su revisión adversarial:

```text
issue -> propose -> redacción -> verificación de fuentes -> revisión adversarial
-> archive -> PR/CI/merge -> revisión de Ignacio de la tesis completa
```

**Reglas de redacción:**
- Español formal e impersonal («se analizó», «se diseñó»), como la tesis de ejemplo.
- Cada dato externo lleva cita APA 7 (autor, año) y aparece en [referencias.md](referencias.md).
- **Solo se citan fuentes que se leyeron**, con preferencia por fuentes primarias:
  - INEGI, SIAP y normas ISO;
  - artículos con DOI;
  - libros de referencia;
  - documentación oficial de cada herramienta.

  Una cifra que solo aparece en un blog no se usa.
- Las fuentes de MACA (audios, videos, hoja de cálculo y entrevistas) se citan como comunicación personal o como evidencia del repositorio (E-007, E-013), sin copiar precios, recetas ni datos personales.
  Las comunicaciones personales no van en [referencias.md](referencias.md), como indica APA 7. Se citan por el rol de la persona y la fecha, y su respaldo queda en la carpeta privada. Las citas textuales de las floristas se usan con su permiso y sin identificarlas (E-007, corrección de fecha de F11).
- En la tesis las personas de MACA se mencionan por su rol («la titular», «la socia»). Los nombres completos y los datos de contacto no se versionan; la versión que se entrega los toma de un archivo privado donde el formato los exige (portada, agradecimientos, comunicaciones personales).
- Tablas y figuras numeradas por capítulo (Tabla 1.1, Figura 3.2): número en negritas, título en cursivas y «*Nota.*» con la fuente. El texto las menciona antes de mostrarlas; una prueba del exportador lo comprueba.

**Verificación de cada capítulo:**
1. Cada cita tiene su referencia, y cada referencia se usa en el texto.
2. Las cifras coinciden con la fuente original (se registra la página o la sección).
3. Las decisiones del proyecto coinciden con [03-decisions](../03-decisions.md), y ninguna se contradice.
4. Cubre todos los rubros del Anexo XXVIII que le corresponden.
5. Una revisión adversarial independiente intenta refutar el capítulo: datos sin fuente, objetivos no medibles, hipótesis no falsables o contradicciones con el reporte preliminar.

## Calendario

| Capítulo | Borrador | Aprobación |
|---|---|---|
| I. Generalidades | 14 nov | 16 nov |
| II. Marco contextual | 17 nov | 19 nov |
| III. Marco teórico | 20 – 25 nov | 26 nov |
| IV. Metodología | 27 nov | 29 nov |
| V. Desarrollo del sistema | Se escribe con cada bloque; cierre el 10 dic | 11 dic |
| VI. Resultados, conclusiones y competencias | 12 – 14 dic (después de la sesión con MACA y de la capacitación) | 15 dic |
| Preliminares, anexos y PDF final | 15 – 17 dic | 18 dic (entrega) |

## Herramientas

- **Fuente:** Markdown en este folder, versionado y revisado como el resto del proyecto.
- **Exportación:** desde la raíz, ejecutar `node scripts/thesis/exportar.mjs`. El script usa Pandoc 3.14 y LibreOffice 26.8.2.2, incluidas las herramientas de automatización de LibreOffice. Genera `tesis.docx` y `tesis.pdf` en `docs/residencia/tesis/dist/`, una carpeta ignorada por Git.
- **Detección de herramientas:** `pandoc`, `soffice` y el intérprete UNO se buscan primero en `PATH` y después en sus ubicaciones habituales. Los nombres o rutas explícitas se fijan con `THESIS_PANDOC`, `THESIS_LIBREOFFICE` y `THESIS_UNO_PYTHON`. Cada herramienta ausente produce un diagnóstico propio que nombra su variable. La publicación del par DOCX/PDF es atómica y se serializa mediante un bloqueo en `dist/`; si falla la segunda sustitución, se restaura el par anterior.

### Portada y prueba del exportador

La portada usa marcadores por omisión. Para un ensayo con datos autorizados, usar `node scripts/thesis/exportar.mjs --cover ruta/al/archivo-privado.json`. El JSON admite las claves `documento`, `institucion`, `programa`, `titulo`, `alumno`, `control`, `etiquetaAsesorInterno`, `asesorInterno`, `etiquetaAsesorExterno`, `asesorExterno`, `empresa`, `lugarFecha` y `periodo`. Las claves omitidas conservan sus marcadores. La clave opcional `logos` asigna una imagen PNG o JPG a `arribaIzquierda`, `arribaDerecha`, `abajoIzquierda` o `abajoDerecha`; los logotipos institucionales tampoco se versionan. El archivo de portada se mantiene fuera de Git.

Ejecutar `node --test scripts/thesis/exportar.test.mjs` para comprobar marcadores, bibliografía, ensamblado, enlaces internos, detección de herramientas y publicación atómica. El exportador exige los capítulos I a V; agrega, si existen, la introducción, el capítulo VI, las conclusiones, las competencias y los anexos; incorpora las secciones complementarias que existan en el mismo worktree y consolida las entradas verificadas de `referencias.md`. Los enlaces a secciones del propio documento se convierten en anclas internas del PDF; los enlaces externos conservan su URL y los enlaces al repositorio privado se retiran. Las URL de la bibliografía se reconocen aunque estén escritas sin sintaxis de enlace.

El Anexo XXVIII fija la estructura. La plantilla toma del ejemplo del ITESZ el papel carta, Arial de 12 puntos, el interlineado de 1.5 y la sangría de primera línea en el cuerpo, la portada con etiquetas en negritas y logotipos en las esquinas, una página propia para cada capítulo y para los Anexos, con el título centrado en 36 puntos y los pies de tabla y figura en 10 puntos. Las citas y la lista de fuentes siguen APA 7 en lugar de la bibliografía numerada del ejemplo; ningún formato del ITESZ consultado fija el estilo de citas. Sin archivo de portada, los campos conservan sus marcadores. Los preliminares usan numeración romana (i, ii, …) y 3.0 cm de margen izquierdo; el cuerpo reinicia en 1 con 2.5 cm. El índice general incluye los índices de Figuras y de Tablas, que aparecen en ese orden y enlazan a su página. El resumen y los agradecimientos están redactados y van antes de los índices, en el orden del Anexo XXVIII. Los agradecimientos toman el nombre del asesor interno de la clave `asesorInterno` del archivo de portada, que debe incluir su título («Ing.») para coincidir con la Tabla 2.8.

LibreOffice 26.8.2.2 no escribe etiquetas de página en el PDF; se verifican los números visibles y los destinos de los índices. La portada alternativa con el estilo de las portadas de clase de Ignacio (Times New Roman, líneas y logotipos del TecNM y de ITIC) queda para después, a decisión suya del 8 de diciembre de 2026.

## Pendientes con el ITESZ

- **Asesor interno asignado:** Ing. Ricardo García Cruz (#12, resuelto en noviembre de 2026).
- **Título registrado («sistema web»):** Ignacio propuso conservarlo el 18 de noviembre de 2026; queda pendiente de confirmación del asesor interno, porque el sistema es web y además se instala en Android desde el mismo código (D-032). Desde el 8 de diciembre el texto de la tesis lo da por conservado, sin notas al asesor; la confirmación se pide de palabra.
- Confirmar el formato de citas que prefiere la academia. Se usa APA 7 mientras tanto.
- Confirmar con el ITESZ el encabezado, el periodo y los logotipos de la portada antes de la entrega; la plantilla conserva marcadores neutros. La versión de avance del 8 de diciembre toma el número de control y los nombres de los asesores de un archivo privado mediante `--cover`, y escribe la carrera como en la carta de presentación del ITESZ.
- Confirmar la ruta de Titulación Integral (#13).
