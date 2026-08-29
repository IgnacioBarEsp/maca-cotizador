## Context

El contexto de residencia ya está versionado en `docs/residencia`, con alcance, decisiones, requisitos, horas, historia y evidencia separados. Sin embargo, Ignacio sigue consultando seis documentos orientados a tareas que viven en el Desktop y resumen esos temas con datos del 24 de agosto. Al compararlos con la fuente vigente se encontraron tres derivas materiales: funciones internas reclasificadas como futuras, otra distribución de las 500 horas y una exclusión de aplicación móvil incompatible con la dirección universal actual.

El contexto afectado es **gobierno documental de la residencia**. Ignacio es dueño de las decisiones y horas reales; el repositorio es dueño de las fuentes sanitizadas; OpenSpec y Project Engineering OS son dueños del ciclo SDD y sus gates. La frontera contractual es: una guía puede resumir una fuente canónica, pero no reemplazarla, y un cambio no puede archivarse sin declarar que revisó todas las guías.

## Goals / Non-Goals

**Goals:**

- Mantener seis vistas cortas y navegables para decidir qué hacer sin consultar archivos históricos.
- Conservar una única fuente canónica por tema y hacer visibles los enlaces de propiedad.
- Crear una atestación estructurada, revisable y comprobable por cada cambio SDD.
- Fallar antes del archive readiness si falta una guía, una revisión, una justificación o la evidencia declarada.
- Conservar el gate original y todos sus argumentos después del nuevo control.

**Non-Goals:**

- Inferir semánticamente que un texto es verdadero sólo porque su fecha cambió.
- Generar automáticamente narrativas, decisiones, horas o minutas.
- Copiar datos privados o modificar los documentos históricos del Desktop.
- Cambiar Project Engineering OS, OpenSpec, alcance, estimación o arquitectura de producto.

## Decisions

### 1. Las seis guías serán vistas versionadas, no copias completas

Se crearán bajo `docs/residencia/guia` con los nombres que Ignacio ya reconoce. Cada una tendrá propósito, estado útil y una sección de fuentes canónicas. Los detalles extensos seguirán perteneciendo a `00-context-and-sources.md` hasta `07-technical-discovery.md` y a la evidencia.

**Alternativa descartada:** copiar y actualizar íntegramente los seis archivos anteriores. Duplicaría decenas de afirmaciones y volvería muy probable otra deriva.

### 2. Cada cambio tendrá `residency-state-review.json`

El artefacto vivirá junto a proposal/design/tasks/readiness dentro del change activo. Contendrá identidad del cambio e issue, fecha de revisión, evidencia existente y exactamente una entrada por guía con estado `updated`, `reviewed-no-change` o `not-applicable`, más una justificación concreta.

**Alternativas descartadas:** usar fechas de modificación, porque no prueban revisión; o una sola casilla booleana, porque no explica qué fue evaluado.

### 3. El validador será Node estándar y determinista

Un módulo sin dependencias verificará confinamiento del change, contrato JSON, presencia de las seis guías, unicidad, estados, justificaciones, fuentes canónicas y evidencia. Tendrá pruebas con fixtures temporales para el caso válido y fallos representativos.

**Alternativa descartada:** añadir otra dependencia de validación JSON. El contrato es pequeño, el repositorio debe reducir mantenimiento y Node ya está fijado.

### 4. El control se encadena antes del gate oficial

`sdd:ready:archive` ejecutará primero `residency:state:check` y después `project-os readiness-check --phase archive`. Los argumentos de archive seguirán llegando al segundo comando; el validador seleccionará el único cambio activo, coherente con la regla local de una sola iniciativa grande.

**Alternativa descartada:** modificar archivos gestionados dentro de `.project-os` o `.project-constructor`, porque violaría ownership y haría frágil una actualización del paquete.

### 5. La verdad semántica sigue requiriendo revisión humana o del agente

El script demuestra integridad y trazabilidad, no comprensión. La evidencia y la revisión adversarial deben comprobar que “updated” o “reviewed-no-change” son honestos. Un estado `not-applicable` no omite la guía: exige una razón.

## Risks / Trade-offs

- **Atestación formal pero contenido incorrecto** → revisión adversarial y evidencia enlazada siguen siendo obligatorias; el gate no se presenta como prueba semántica total.
- **Seis guías aumentan mantenimiento** → son cortas, enlazan fuentes y evitan replicar tablas grandes o inventarios privados.
- **Cambio legítimo bloqueado por más de un change activo** → el mensaje de error indicará seleccionar o archivar; la política local ya exige una sola iniciativa grande.
- **Argumentos de archive no llegan al gate original** → prueba de integración verificará el comando y el script conservará el orden; no se altera el binario de Project OS.
- **Compatibilidad Windows/macOS/Linux** → rutas se resuelven con APIs de Node y las pruebas no usan sintaxis exclusiva de PowerShell.

## Migration Plan

1. Crear las seis vistas con el estado del 28 de agosto y enlazarlas desde el índice.
2. Añadir validador y pruebas; demostrar primero el fallo por artefacto ausente.
3. Crear el artefacto de este change y demostrar la ruta válida.
4. Actualizar historia, decisión y sistema de evidencia.
5. Ejecutar readiness, archivo y PR normales.

Rollback: revertir los archivos de esta migración como una unidad. El comando anterior de `sdd:ready:archive` y todas las fuentes canónicas quedan recuperables por Git.

## Open Questions

Ninguna bloqueante. Las horas reales continuarán como dato manual de Ignacio y no serán inferidas por el gate.
