# Tesis de residencia profesional

**Estado:** plan aprobado en lo general por Ignacio el 14 de noviembre de 2026. Capítulo I aprobado el 18 de noviembre (#108). [Capítulo II](capitulo-2-marco-contextual.md) aprobado el 27 de noviembre (#113). [Capítulo III](capitulo-3-marco-teorico.md) aprobado el 28 de noviembre (#115). [Capítulo IV](capitulo-4-metodologia.md) cerrado el 30 de noviembre de 2026 tras su revisión adversarial (#122). Desde esa fecha Ignacio revisa la tesis completa al final, en lugar de aprobar cada capítulo.

El capítulo V quedó archivado el 30 de noviembre de 2026 tras la revisión adversarial (#143). La selección del catálogo, los casos y el entorno de medición se confirmará con MACA para el capítulo VI.

La introducción general, las competencias y el glosario quedaron archivados el 30 de noviembre de 2026 tras la revisión adversarial (#143). La introducción y el capítulo I declaran provisional el diseño de medición, cuyas decisiones se confirmarán con MACA.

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
| VI. Resultados | Pruebas, métricas contra la línea base, usabilidad, impacto económico y social | 12 y 13 | (con V) |
| Conclusiones | Conclusiones, recomendaciones y experiencia profesional | 14 | 15 |
| [Competencias](competencias.md) | Competencias desarrolladas o aplicadas | 15 | 3 |
| Fuentes de información | Referencias en APA 7 | 16 | 2 |
| Anexos | Manual de usuario, carta de autorización, [glosario](glosario.md) y evidencias | 17 y 18 | — |

Los capítulos V y VI pesan 45 de 100 puntos. Por eso se alimentan durante todo el desarrollo con las evidencias E-0xx y las capturas de antes y después.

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
- En la tesis las personas de MACA se mencionan por su rol («la titular», «la socia»). Los nombres completos y los datos de contacto no se versionan; la versión que se entrega los toma de un archivo privado donde el formato los exige (portada, agradecimientos, comunicaciones personales).
- Tablas y figuras numeradas por capítulo (Tabla 1.1, Figura 3.2), con título y fuente.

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
- **Exportación:** Word y PDF con Pandoc y el estilo de citas APA 7, sobre una plantilla con los márgenes, las letras y el interlineado institucionales. Instalar Pandoc requiere la aprobación de Ignacio; mientras tanto, el contenido se escribe en Markdown y no se pierde nada.

## Pendientes con el ITESZ

- **Asesor interno asignado:** Ricardo García Cruz (#12, resuelto en noviembre de 2026).
- **Título registrado («sistema web»):** Ignacio propuso conservarlo el 18 de noviembre de 2026; queda pendiente de confirmación del asesor interno, porque el sistema es web y además se instala en Android desde el mismo código (D-032).
- Confirmar el formato de citas que prefiere la academia. Se usa APA 7 mientras tanto.
- Confirmar la ruta de Titulación Integral (#13).
