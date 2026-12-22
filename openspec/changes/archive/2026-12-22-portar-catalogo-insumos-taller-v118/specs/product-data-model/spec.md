## ADDED Requirements

### Requirement: Contrato único v1.18 de tamaños ocultos compatibles con base y variantes

El modelo de datos SHALL definir un solo contrato aditivo `sizes118` (versión 1) para los tamaños ocultos de un ramo, con referencias tipadas que distingan el tamaño base (`id: null`, centinela propio) de las variantes por su `id`, nunca por etiqueta ni alias, y con referencias canónicas deduplicadas y libres de colisión entre el centinela base y un `id` de variante como `base` o `Normal`. El contrato SHALL vivir anidado en `variants[0].sizes118` como única ubicación canónica, sin añadir un campo raíz desconocido a `model`; el lector v1.17 SHALL seguir validando `model` estricto en la raíz y tolerando la clave extra dentro de `isVariant`, y el contrato SHALL leerse mediante la proyección existente de Cotizar (`fromModel117`/`Size117`) sin crear listas paralelas de flags. Ocultar o mostrar SHALL cambiar solo el contrato, SHALL conservar `recipe`, `sizeName`, `variants[].label`, `multiplier` y `recipe117`, SHALL impedir dejar cero tamaños visibles y SHALL ser reversible sin reescribir cotizaciones ni pedidos previos.

#### Scenario: Ocultar el tamaño base y una variante
- **WHEN** la florista oculta el tamaño base `id:null` de un ramo con otra talla visible y oculta también una variante
- **THEN** el contrato contiene el centinela base y el `id` de la variante una sola vez cada uno, la proyección de Cotizar marca ambas tallas como ocultas y la lista visible conserva al menos una talla

#### Scenario: Escritor v1.17 reconstruye variants
- **WHEN** un escritor v1.17 guarda un ramo que tenía `sizes118` y reconstruye `variants` con solo `id`, `label`, `multiplier` y `recipe117`
- **THEN** el escritor actualizado conserva el contrato en la variante portadora y, si aun así llega sin él, la guarda del Worker reaplica el contrato previo por identidad de base/variante, poda referencias inexistentes y garantiza al menos un tamaño visible sin inventar receta

#### Scenario: Desocultar es explícito
- **WHEN** la florista pone de nuevo a la venta el último tamaño oculto y guarda desde v1.18
- **THEN** el contrato se escribe con la lista oculta vacía de forma explícita o se retira conforme al invariante de portador, y la guarda del Worker no vuelve a ocultarlo

#### Scenario: Referencias inválidas, duplicadas o alias
- **WHEN** un registro contiene referencias repetidas, una referencia a una variante que ya no existe, un contrato ausente o con versión desconocida, o una variante con `id` «base»
- **THEN** la lectura muestra todas las tallas sin romper el ramo, la normalización deduplica y poda solo referencias inválidas, y la clave canónica distingue base de la variante sin alias duplicados

#### Scenario: Receta y tamaño anteriores permanecen
- **WHEN** se oculta, vuelve a mostrar, renombra o recupera un ramo con tallas heredadas (multiplicador o `recipe117`) y con `sizeName`
- **THEN** cada talla conserva exactamente su receta, multiplicador, etiqueta y nombre de tamaño, y toda cotización o pedido previo sigue resolviendo su talla incluso oculta

### Requirement: Conservación de existencias, alias e historial en datos v1.18

Los datos de existencias y compras SHALL seguir usando `setting/global.shelf117`, las claves legadas de dos partes y las claves de presentación existentes, `stockAliases117` solo del servidor y el historial de movimientos de `changeStock541`, sin migración de esquema ni reescritura de registros previos. Un conteo SHALL actualizar solo las filas cambiadas en un lote atómico con revisión y autor; un reintento o duplicado no SHALL aplicar dos veces el mismo cambio; Deshacer SHALL registrar la reversa exacta; la pausa #615 de presentaciones SHALL conservarse y ningún registro de material, modelo, cotización, pedido, foto o historial SHALL perderse o duplicarse por este change.

#### Scenario: Conteo atómico y reversa
- **WHEN** se guarda un conteo con dos filas cambiadas y después se pulsa Deshacer
- **THEN** el historial registra el cambio y su reversa con el modo y autor correctos, las existencias vuelven al valor anterior y las demás filas y claves de presentación quedan intactas

#### Scenario: Presentación en pausa
- **WHEN** llega una escritura de `presentations` o de una fila de existencia con presentación durante la pausa #615
- **THEN** el Worker la rechaza con el motivo vigente y las filas legadas, los materiales y el historial siguen disponibles

#### Scenario: Rollback y lectura de datos previos y nuevos
- **WHEN** se revierte la interfaz y el contrato nuevo y se leen registros escritos antes y durante el change
- **THEN** los registros con `sizes118` se leen como todos visibles en v1.17 sin perder el campo crudo, y los registros previos sin el campo se leen como todos visibles en v1.18 sin pérdida de receta, existencias ni historial
