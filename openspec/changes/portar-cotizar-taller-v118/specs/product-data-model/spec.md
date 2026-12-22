# Delta de product-data-model

## ADDED Requirements

### Requirement: Persistencia lateral compatible de marcas de cotización

El sistema SHALL persistir las marcas reversibles de archivo y Papelera de una cotización en la entidad sincronizada nueva `quoteMarks118`, una fila por cotización con `id = quoteId`, sin añadir campos a `quote`, sin editar su `status`, `draft117`, `sent117`, `answer117`, recetas, importes ni fotos, y sin reescribir registros anteriores. La fila lateral SHALL tener `createdBy` y `createdAt` obligatorios, `quoteId` inmutable igual al id del registro, `archivedAt118` opcional (ausente o `null` = no archivada) y `binnedAt117` opcional (ausente o `null` = fuera de Papelera). El diccionario compartido y el Worker SHALL validar forma, campos desconocidos, instantes reales, coincidencia de `quoteId` y que la cotización exista viva y no esté descartada; el Worker SHALL rechazar valores inválidos, revisión obsoleta, operaciones no autorizadas o sobre cotización inexistente/borrada/anonimizada/descartada sin alterar el registro. Las escrituras SHALL ser patches exclusivos de marcador con `opId` idempotente y revisión protegida; SHALL usar el permiso de `quote` (sin permiso adicional) para archivar, sacar del archivo y mover a Papelera, y la regla de #555 para recuperar de Papelera (administradora o Deshacer del mismo dispositivo dentro de 15 minutos por `prevOpId`). No SHALL existir borrado físico, purga, vaciado ni cambio de retención.

#### Scenario: Crear, leer y quitar marcas sin tocar quote

- **WHEN** una cuenta archiva una cotización, la saca del archivo, la mueve a Papelera y la recupera
- **THEN** solo cambian `archivedAt118`/`binnedAt117` y la revisión de `quoteMarks118`
- **AND** el registro `quote` permanece idéntico en `status`, `draft117`, `sent117`, `answer117`, recetas, importes y fotos
- **AND** una cotización sin fila lateral se lee como activa, no archivada y fuera de Papelera

#### Scenario: Concurrencia, reintento y permisos

- **WHEN** dos dispositivos escriben marcas sobre la misma cotización, o se repite el mismo `opId`, o una colaboradora sin administración intenta recuperar fuera de su ventana de Deshacer
- **THEN** el segundo conflicto de revisión se rechaza con el estado vigente; el reintento idempotente no duplica efecto; la recuperación fuera de ventana se rechaza con la indicación de pedir a una administradora
- **AND** las operaciones rechazadas no cambian `quote` ni `quoteMarks118`

#### Scenario: Cotización muerta o descartada

- **WHEN** existe una fila lateral para una cotización borrada, anonimizada o con `discard117`, o se intenta marcar/descartar en combinación prohibida
- **THEN** la proyección ignora la fila huérfana y no muestra la cotización como activa
- **AND** el Worker rechaza iniciar archivo/Papelera sobre una cotización descartada y rechaza descartar una que está en Papelera, conservando las marcas existentes y todos los datos

#### Scenario: Respaldos y retención

- **WHEN** se ejecuta el respaldo diario/mensual o la retención con filas `quoteMarks118`
- **THEN** el respaldo incluye las filas de la tabla genérica `records` y la restauración las conserva
- **AND** la fila lateral no contiene datos personales y la retención no la usa para conservar datos de una cotización anonimizada; no se purga ni se reescribe ninguna cotización

### Requirement: Proyección compatible y convivencia de versiones

La lectura v1.18 SHALL proyectar `quote` + `quoteMarks118` en funciones puras para filtros, búsqueda, agrupación y Papelera, con `binnedAt117` con precedencia sobre la lista activa/archivada y `discard117` de #635 con precedencia de ocultamiento en Mis cotizaciones. Los clientes v1.17 SHALL seguir validando `quote` con su diccionario estricto y leyendo el registro sin la entidad nueva; la entidad `quoteMarks118` SHALL ser tolerada como registro desconocido por el motor de sincronización anterior (mismo patrón de `redemption` en #566). El contrato SHALL compartirse con el escritor de #635 (sin mover su `discard117` de `quote`) y con la Papelera única de F10 (#648), que consumirá `quoteMarks118`/`kind: 'quote'` sin crear otro almacén, destino o filtro.

#### Scenario: Lector v1.17 con filas laterales presentes

- **WHEN** el lector, el catálogo, las reglas, la ayuda o la Papelera de v1.17 reciben registros `quoteMarks118` además de las cotizaciones canónicas
- **THEN** ignoran la entidad desconocida sin lanzar error y siguen leyendo y editando todas las cotizaciones
- **AND** el Worker nuevo acepta las operaciones v1.17 sobre `quote` y conserva la fila lateral existente

#### Scenario: Proyección v1.18 y recuperación

- **WHEN** una cotización está archivada y se mueve a Papelera, o estaba en Papelera y se recupera
- **THEN** la proyección la saca de todos los filtros de Mis cotizaciones mientras está en Papelera y la muestra solo en la única Papelera de Más
- **AND** al recuperarla vuelve a `Archivadas` si conservaba `archivedAt118`, o a su estado activo si no estaba archivada

#### Scenario: Rollout y rollback ejecutables

- **WHEN** se publica primero el Worker compatible con el escritor nuevo apagado, después la UI v1.18, y luego se revierte la UI o el Worker
- **THEN** la UI v1.17 sigue leyendo y editando las cotizaciones sin pérdida y las filas laterales quedan inertes y recuperables si vuelve v1.18
- **AND** una operación lateral rechazada por un Worker anterior no modifica `quote`; no se requiere migración de datos ni limpieza destructiva

### Requirement: Proyección de visibilidad v1.18 de tamaños

La visibilidad de tamaños del catálogo v1.18 SHALL resolverse con el contrato `sizes118` version:1 de #649 (referencias `{kind:'base'}|{kind:'variant',id}` dentro de `variants[0].sizes118`, base `id:null`), cuya proyección `fromModel117` asigna la propiedad derivada `Size117.hidden`, y con una sola función pura `visibleSizes118(bouquet)` en `product/shared/src/domain/bouquet-size117.ts` que consulta esa propiedad derivada. #647 SHALL consumirla sin persistir campos nuevos en `model` ni en `quote`, sin reescribir tamaños guardados y sin crear su propio escritor o guarda de `sizes118`, que pertenecen exclusivamente a #649. La proyección SHALL alimentar tarjetas, conteos, filtros y ofertas de `Por monto` sin duplicar reglas y sin quitar los tamaños ocultos de `Bouquet117.sizes`, de modo que `forSize117`/`pricedSize117` mantengan la continuidad del editor y de las cotizaciones históricas.

#### Scenario: Tamaño base y variantes ocultas en la proyección

- **WHEN** `fromModel117` proyecta un ramo con `Size117.hidden` derivado para una variante o para el tamaño base (`id:null`)
- **THEN** `visibleSizes118` excluye exactamente esos tamaños y conserva los demás sin mutar el ramo ni sus recetas
- **AND** una cotización anterior que use el tamaño excluido conserva su receta, opción y precio sin reescritura
- **AND** ningún registro `model` o `quote` recibe campos nuevos por esta proyección y #647 no añade los cinco flags, escritor ni guarda de `sizes118`
