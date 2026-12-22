# Auditoría vigente de alcance y titulación

Actualizada: **27 de noviembre de 2026**. Esta vista ayuda a defender la coherencia del proyecto. La confirmación formal corresponde al ITESZ.

> La residencia se entregó en diciembre de 2026. Esta guía queda como historia; el estado al día está en [«Empieza aquí»](../README.md#empieza-aquí).

## Dictamen de alcance

El proyecto es un sistema de información para cotizaciones y pedidos de una florería. Su título administrativo registrado es el siguiente; conservarlo con el alcance multiplataforma está pendiente de confirmación del asesor interno:

> Análisis, diseño e implementación de un sistema web para la gestión de cotizaciones y pedidos en MACA D'tallitos

**Alcance interno prometido:**
- catálogo, recetas y adicionales;
- tres formas de cotizar, con precios de referencia y precio final humano;
- ajustes, compartir e historial;
- ficha mínima de cliente;
- pedidos con folio y comprobante, incluidos los de canal externo;
- seguimiento con agenda y avisos;
- reglas operativas como avisos;
- pagos informativos;
- protección de datos;
- resumen de materiales y reportes de temporada.

Hay **dos posibilidades condicionadas** a terminar bien lo interno: la página pública de catálogo y el enlace público de seguimiento del pedido ([promesas](../01-promise-registry.md)).

**No es** ERP, punto de venta, procesador de pagos ni de reembolsos, facturación, contabilidad, inventario exacto ni un CRM con campañas o puntos. La ficha mínima de cliente (D-013) es un registro operativo, no un CRM. La dirección universal (Android, iPhone, tablet y web) amplía las superficies del mismo producto; no crea proyectos distintos ni modifica el título sellado.

## Coherencia de las 500 horas

La única distribución operativa vigente es la de [Backlog y horas](../05-backlog-and-hours.md): nueve fases y exactamente 500 horas en tareas hoja, redistribuidas el 29 de septiembre de 2026 para el alcance aprobado. Las épicas valen 0. Los cambios de gobierno (#79, #83, #85, #90, #100 y #103) y el ADR #88 no agregan horas oficiales. Las horas reales se documentan honestamente por separado, desde la bitácora privada.

Las tablas anteriores (de siete fases y la distribución previa al 29 de septiembre) se conservan solo como historia y no deben copiarse al reporte final como plan vigente.

## Evidencia para el reporte y titulación

Cada resultado relevante debe enlazar necesidad → issue → especificación → implementación → prueba o revisión → evidencia → PR. Los entregables de UX ([ux](../ux/README.md)) documentan la necesidad desde la perspectiva de las usuarias y de los clientes. Con esas capas se podrán justificar análisis, diseño, desarrollo, seguridad, pruebas, resultados y capacitación sin reconstruir el semestre de memoria.

El reporte final se escribe como tesis con el plan de la [tesis de residencia](../tesis/README.md): estructura del Anexo XXVIII, puntos de la rúbrica del Anexo XXX, un ciclo SDD por capítulo y solo fuentes verificadas. Los resultados (45 de 100 puntos) se alimentan con la evidencia de cada bloque. Los capítulos I (#108) y II (#113) están aprobados. Ignacio propuso conservar el título registrado («sistema web»), aunque el sistema también se instala en Android (D-032); queda pendiente de confirmación del asesor interno.

Para el cotizador, el reporte puede citar los casos privados comprobados, el recorrido local en Edge, el arranque del APK x86_64 en el emulador y los resultados de la API de QA con dos cuentas ficticias, incluida la CPU del Worker. El recorrido en Galaxy S21 y la sesión con las floristas requieren su propia evidencia, fechada y con el entorno identificado. [E-015](../evidence/E-015-build-quoter.md).

Para Pedidos, el reporte puede citar las pruebas locales y las comparaciones visuales de #123. QA, S21 y segundo teléfono requieren constancia propia. [E-017](../evidence/E-017-build-orders.md).

Antes del documento final se comprobará:

- que ninguna promesa ni decisión aparezca como terminada sin evidencia;
- que las horas no se dupliquen entre épicas y tareas;
- que el costo y los precios de referencia reproduzcan casos reales;
- que las pruebas con usuarias y dispositivos estén identificadas por plataforma;
- que no se expongan costos, recetas, clientes, audios ni datos de salud;
- que el título y los objetivos coincidan con los formatos oficiales.

## Pendientes institucionales que el software no resuelve

- Confirmación de cómo acreditar las horas remotas y si ciertas gestiones cuentan (#11, #14).
- Confirmación del título registrado por el asesor interno, Ricardo García Cruz, asignado en noviembre de 2026 (#12 resuelto).
- Ruta y requisitos exactos para usar la residencia como proyecto de Titulación Integral (#13).
- Escaneo del convenio firmado y acuses correspondientes (#78).

Estos puntos deben obtenerse del ITESZ con responsable y fecha. No bloquean el análisis técnico, pero sí pueden bloquear el cierre administrativo o la defensa de titulación.

## Riesgos actuales

| Riesgo | Control vigente |
|---|---|
| Fijar un precio incorrecto | El comportamiento está decidido (D-012). Los valores salen de su propia hoja como supuestos editables (D-027), y el motor debe reproducir al centavo cinco casos de validación (D-030). |
| Cerrar trabajo de producto sin la evidencia que le corresponde | Cada change de producto declara las superficies de producto que toca, y el gate de archivo le exige la evidencia de esos perfiles y una revisión de superficies en todo change. Una superficie omitida es un Blocker de la revisión adversarial (D-042, [E-010](../evidence/E-010-constructor-upgrade-profile-evidence.md)). |
| Entregar una interfaz que MACA no use | Desde #216 la única fuente de diseño es 08 (antes, el deck y el prototipo alfa, D-045); cada change con pantallas lleva su «Revisión visual», una prueba bloquea las palabras de sistema y la revisión adversarial incluye la mirada de florista ([E-014](../evidence/E-014-maca-experience.md)). |
| Confundir decisión, spike o prototipo con producto | La evidencia distingue decisión, simulación, plataforma e implementación. |
| Declarar soporte móvil sin trazabilidad | #85 conserva el resultado por superficie. Los builds exactos no se capturaron y son una deuda menor explícita. E-009 registra por superficie lo probado en el spike del ADR y lo que no se ejecutó, como el iPhone y los 16 KB, sin contarlo como aprobado. |
| Calendario | Riesgo aceptado por Ignacio: se mantienen todas las promesas sin revisión formal (D-024). La perspectiva contraria queda registrada. Tras la pausa del 5 de octubre al 13 de noviembre, el plan de cierre (D-043) ordena los bloques por valor, para que lo terminado primero ya sea útil. |
| Datos personales sin aviso de privacidad | Controles D-019 y D-020, recomendación escrita a MACA y ningún dato personal real hasta que confirme los plazos propuestos en la sesión del prototipo (D-029, D-039). |
| Que una cuota gratuita o un proveedor cambie | Arquitectura de USD 0 sin tarjeta, con consumo medido contra los límites ([ADR-001](../08-architecture-decision.md)). Cualquier pago sigue la [ruta de escalamiento](../09-scaling-path.md), con disparador medible y aprobación escrita de MACA (D-037). |
| Perder material para el reporte | Evidencia Markdown por cambio y revisión previa al archivo. |
| Alcance contradictorio | Registro único de promesas, decisiones numeradas y revisión de estas seis guías. |
| Exponer datos de MACA | Fuentes originales en carpetas privadas ignoradas y verificadas por el validador; solo resúmenes sanitizados. Si un archivo histórico contiene un valor privado, se sanitiza con nota sin reescribir el historial de Git (D-031). |

## Fuentes canónicas

- [Promesas del producto](../01-promise-registry.md)
- [Decisiones vigentes](../03-decisions.md)
- [ADR-001](../08-architecture-decision.md)
- [Backlog y horas](../05-backlog-and-hours.md)
- [Sistema de evidencia](../06-report-evidence-system.md)
- [Historia verificable](../04-history.md)
- [Tesis de residencia](../tesis/README.md)
