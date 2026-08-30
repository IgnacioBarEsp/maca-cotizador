# Auditoría vigente de alcance y titulación

Actualizada: **30 de agosto de 2026**. Esta vista ayuda a defender coherencia; no sustituye la confirmación formal del ITESZ.

## Dictamen de alcance

El proyecto es un sistema de información para cotizaciones y pedidos de una florería. Su título administrativo vigente es:

> Análisis, diseño e implementación de un sistema web para la gestión de cotizaciones y pedidos en MACA D'tallitos

El alcance interno prometido incluye catálogo, recetas, tres formas de cotizar, ajustes, compartir, historial, pedidos, seguimiento, pagos informativos, resumen de materiales y reportes de temporada. La página pública para clientes permanece condicionada a terminar bien lo interno.

No es ERP, punto de venta, procesador de pagos, facturación, contabilidad, inventario exacto ni CRM. La dirección universal Android/iPhone/web amplía las superficies del mismo producto; no crea tres proyectos distintos ni modifica el título sellado.

## Coherencia de las 500 horas

La única distribución operativa vigente es la de [Backlog y horas](../05-backlog-and-hours.md): nueve fases y exactamente 500 horas en tareas hoja. Las épicas valen 0; los cambios de gobierno como #79 y #83 no agregan horas oficiales; las horas reales se documentan honestamente por separado.

Las tablas anteriores de siete fases se conservan sólo como historia y no deben copiarse al reporte final como plan vigente.

## Evidencia para el reporte y titulación

Cada resultado relevante debe enlazar necesidad → issue → especificación → implementación → prueba/revisión → evidencia → PR. Con esas capas se podrán justificar análisis, diseño, desarrollo, seguridad, pruebas, resultados y capacitación sin reconstruir el semestre de memoria.

Antes del Word final se comprobará:

- que ninguna promesa aparezca como terminada sin evidencia;
- que las horas no se dupliquen entre épicas y tareas;
- que las fórmulas de precio reproduzcan casos reales;
- que las pruebas con usuarias y dispositivos estén identificadas por plataforma;
- que no se expongan costos, recetas, clientes o audios privados;
- que el título y los objetivos coincidan con los formatos oficiales.

## Pendientes institucionales que el software no resuelve

- Confirmación de cómo acreditar horas remotas y si ciertas gestiones cuentan.
- Asignación del asesor interno.
- Ruta y requisitos exactos para usar la residencia como proyecto de Titulación Integral.
- Escaneo del convenio firmado y acuses correspondientes.

Estos puntos deben obtenerse del ITESZ con responsable y fecha. No bloquean el análisis técnico, pero sí pueden bloquear el cierre administrativo o la defensa de titulación.

## Riesgos actuales

| Riesgo | Control vigente |
|---|---|
| Prometer una fórmula incorrecta | Cinco casos históricos y validación focalizada antes del motor. |
| Confundir spike con producto | Evidencia distingue simulación, plataforma y proveedor. |
| Declarar soporte móvil sin trazabilidad | #85 conserva resultado, dispositivo, sistema y fecha por superficie. Los builds exactos de Expo Go/Chrome no se capturaron y son una deuda menor explícita; no se afirma soporte definitivo. |
| Perder material para el reporte | Evidencia Markdown por cambio y revisión previa al archivo. |
| Alcance contradictorio | Registro único de promesas y revisión de estas seis guías. |
| Exponer datos de MACA | Fuentes originales fuera de Git y resúmenes sanitizados. |

## Fuentes canónicas

- [Promesas del producto](../01-promise-registry.md)
- [Decisiones vigentes](../03-decisions.md)
- [Backlog y horas](../05-backlog-and-hours.md)
- [Sistema de evidencia](../06-report-evidence-system.md)
- [Historia verificable](../04-history.md)
