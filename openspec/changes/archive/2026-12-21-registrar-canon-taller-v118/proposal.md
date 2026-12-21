# Propuesta: registrar canon del taller v1.18

## Why

Ignacio eligió el HTML final v1.18 el 21 de diciembre de 2026 como diseño vencedor de la Web, con mando sobre lo desplegado, v1.17, las guías y las alternativas en alcance WEB. El protocolo 08 era la fuente de proceso y las citas concretas de v1.17 fijaban la verdad visual anterior; faltaba registrar el canon v1.18 y los recados de #596, y README y descartadas aún lo nombraban como única referencia visual aprobada. Sin registrarlo, los cambios visibles seguirían comparándose contra una base que ya quedó atrás.

## What Changes

- Sustituir D-046 para WEB con D-064 (no es una mera precisión), preservar D-045 como historia sustituida por #216 y acotar D-047 al alcance que le corresponde.
- Declarar en [08](../../../../docs/residencia/ux/08-protocolo-de-diseno.md) el alcance del HTML final v1.18: manda sobre lo desplegado, v1.17, las guías y las alternativas en alcance WEB; v1.17 como línea base y piezas en tránsito; sin variantes nuevas para el canon, con revisión de diseño en cada cambio visible posterior.
- Incorporar en 08 los recados de producto ya resumidos en #596: selección con trazo dorado y círculo→estrella solo al elegir en listas, independiente del indicador visual de estado; estados v1.18 amarillo/azul/verde/lila/crema con texto o leyenda, diferenciados del legado P-53; sin píldoras en la web del taller, con excepción explícita de la consulta pública temática de la landing; hojas nacidas del control que restauran foco; vacíos dibujados; detalles iconográficos con nombre accesible; 851 px con barra superior única de escritorio, 1100 px para Clientes lista+ficha lado a lado y 1024 px como composición sin nuevo breakpoint de navegación; mismo efecto en escritorio; rejilla de espaciado en múltiplos de 4 px, escala tipográfica de 9 pasos y radio de control de 4 px como propiedad distinta; Día/Noche; movimiento de 120, 180, 220, 260, 400 y 800 ms; reducido conserva señales estáticas y limita efectos; Deshacer para borrados y acciones que mueven dinero y confirmación antes de lo irreversible; mínimos accesibles preservados; el canon de folio de la landing rige la consulta pública, no el talón ni el folio interno.
- Añadir en [11](../../../../docs/residencia/ux/11-galeria.md) la variante exacta v1.18 (P-134), elegida por Ignacio, y anotar su fuente privada sin enlaces ni rutas privadas.
- Alinear README y descartadas con la nueva referencia, conservando la historia de v1.17.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-experience`: la referencia visual y de comportamiento de la Web pasa a ser el HTML final v1.18; se añaden requisitos observables de canon, estados, hojas, vacíos, escritorio, temas, movimiento y salvaguardas de accesibilidad y reversión.

## Impact

Solo documentación versionada: `docs/residencia/03-decisions.md`, `docs/residencia/ux/08-protocolo-de-diseno.md`, `docs/residencia/ux/11-galeria.md`, `docs/residencia/README.md` y `docs/residencia/descartadas.md`, más los artefactos de este change. No hay cambios de producto, dependencias, configuración, red, GitHub, otras ramas ni roster. Riesgo: dejar contradicciones entre documentos; mitigación: revisar enlaces y fuentes activas y ejecutar validaciones de documentación. Rollback: descartar solo los cambios de este change.
