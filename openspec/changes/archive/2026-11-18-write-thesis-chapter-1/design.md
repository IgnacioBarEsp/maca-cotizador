## Context

La tesis es el reporte final de residencia (Anexo XXVIII del TecNM), calificado con el Anexo XXX. El profesor pide nivel de tesis: antecedentes, justificación e investigación con fuentes académicas. La tesis de ejemplo del ITESZ (2015) organiza el capítulo I en antecedentes, preguntas de investigación, definición y delimitación del problema, justificación, objetivos, hipótesis y limitaciones. La materia prima ya existe en el repositorio: requisitos, decisiones D-001 a D-044, evidencias E-001 a E-013 e historias de usuario.

## Goals / Non-Goals

**Goals:**
- Un capítulo I que cubra los rubros 7, 8 y 9 del Anexo XXVIII con la profundidad de la tesis de ejemplo. El rubro 5 es la introducción general de la tesis, y el capítulo solo tiene su propia introducción.
- Antecedentes respaldados por fuentes primarias leídas, citadas en APA 7.
- Problemas priorizados con un criterio explícito, objetivos medibles e hipótesis falsables.
- Un plan de tesis que haga repetible el mismo ciclo en los capítulos siguientes.

**Non-Goals:**
- Los capítulos II a VI y los preliminares.
- La exportación a Word o PDF.

## Decisions

1. **Estructura por capítulos que combina el Anexo XXVIII y la tesis de ejemplo.** El Anexo dice qué rubros se califican, y la tesis de ejemplo da la forma de capítulos que espera la academia. El rubro 6 (descripción de la empresa y del puesto) va en el capítulo II, como en el ejemplo.
2. **APA 7 con tabla de verificación.** Es el estilo más usado en el TecNM y la tesis de ejemplo usa entradas de estilo APA. Cada referencia registra qué se leyó y dónde, para que ninguna cifra dependa de un resumen secundario. Las que solo se verificaron por su registro bibliográfico quedan marcadas para leerse completas antes del cierre.
3. **Matriz de frecuencia por impacto, con escala anclada.** Es simple, explicable a las usuarias y trazable a la evidencia E-007. La prioridad mide importancia. El orden de construcción la combina con las dependencias entre funciones (D-043): el pedido nace de la cotización, y la cotización necesita el catálogo.
4. **Una sola variable dependiente y una regla de decisión descriptiva.**
   - Las tres hipótesis comparan la mediana del tiempo de cotización con la de la hoja, medida con el protocolo de #23 (CA-SES-01 para la línea base y CA-CAP-01 para la medición que decide).
   - Cubren todos los resultados posibles: igual o menos de la mitad; entre la mitad y el tiempo de la hoja; igual o más que la hoja.
   - La exactitud y los pedidos olvidados son indicadores complementarios, no hipótesis.
   - Con dos usuarias no se aplica estadística inferencial, y el capítulo lo declara.
5. **Roles en lugar de nombres.** Los nombres de las personas de MACA no se versionan. La versión que se entrega los inserta desde un archivo privado.
6. **El sistema es web y además Android.** El reporte preliminar dice «sistema web» y excluye la aplicación móvil nativa. La delimitación declara el cambio de alcance tecnológico del 3 de octubre (D-032) y su motivo: el mismo código genera la web y una aplicación instalable en Android. Su efecto en el título se consulta con el asesor interno (tarea 3.4).

## Risks / Trade-offs

- **[Cifra mal citada]** → solo fuentes leídas; tabla de verificación; la revisión adversarial intenta refutar cada cifra.
- **[Referencias verificadas solo por su registro]** → quedan marcadas y se leen completas antes del cierre de la tesis.
- **[El capítulo promete metas que el producto no alcance]** → la hipótesis alternativa y las limitaciones contemplan un resultado menor sin invalidar el trabajo.
