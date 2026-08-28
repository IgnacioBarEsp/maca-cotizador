## Context

El producto prometido requiere Android, iPhone y web con uso sin conexión y reconexión. Hay dos cuentas equivalentes que pueden cambiar información en paralelo. El usuario expresó preferencia por Expo/React Native, pero también pidió SDD y evitar selección prematura. #79 dejó el entorno y la fuente de verdad listos; este change produce investigación y una recomendación que debe ser aprobada antes de activar perfiles o instalar software.

## Goals / Non-Goals

### Goals

- Comparar alternativas de aplicación universal de forma proporcional a una residencia de 500 horas y un solo desarrollador.
- Hacer visibles las dependencias de offline, sincronización, privacidad, recuperación, dispositivos y costo.
- Convertir el siguiente paso en un ADR aprobado y un spike verificable, no en una suposición tecnológica.

### Non-Goals

- Aprobar arquitectura, proveedor, identidad, base de datos, backend o sincronización.
- Instalar dependencias de producto o activar perfiles condicionales.
- Construir pantallas, importar insumos privados o definir la fórmula de cotización.

## Decision Model

La alternativa A (Expo/React Native) es el candidato de estudio porque alinea la dirección pedida con un ecosistema móvil y web. Se mantiene como propuesta porque Expo SQLite persiste en móvil pero su soporte web está marcado alpha; una promesa de comportamiento igual en Android, iPhone, navegador de escritorio y navegador móvil requiere un spike de persistencia y una política de conflictos antes de escoger una solución de datos/sync.

La alternativa B (PWA/React y Capacitor) se conserva como respaldo web-first. La alternativa C (Flutter) es un control de portabilidad con costo de lenguaje/ecosistema. La decisión final deberá incluir al menos un plan de datos locales, sincronización, recuperación, pruebas en dispositivos y abandono de proveedor.

## Cross-context Contracts to Decide Later

| Contexto | Invariante que el ADR deberá resolver |
|---|---|
| Identidad | Las cuentas se distinguen; no hay privilegios distintos en la primera versión. |
| Datos locales | Cada mutación importante queda durable localmente antes de depender de internet. |
| Sincronización | El motor conserva una cola durable y hace push antes de pull. Para datos editables gana el último cambio aceptado por servidor; cotizaciones conservan revisiones, pedidos verifican la revisión esperada y pagos/anticipos son operaciones independientes. |
| Compartir | La representación para cliente excluye costos y márgenes en todas las plataformas. |
| Recuperación | Debe existir respaldo/restauración probado antes de operación real con datos de MACA. |

## Risks and Rollback

El mayor riesgo es tratar una opción de framework como solución de sincronización. Mitigación: la recomendación mantiene perfiles inactivos y exige un spike antes del ADR. El rollback de este change es solo documental: revertir la recomendación y continuar con la alternativa comparada; no hay datos, dependencias ni contratos de producción que revertir.

## Evidence Plan

- Fuentes oficiales de Expo, Capacitor y Flutter.
- Matriz de alternativas y criterios en `docs/residencia/07-technical-discovery.md`.
- Revisión adversarial: confirmar que no se instaló ni declaró una elección final.
- Validaciones de documentación y harness ya activas.
