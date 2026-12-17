# public-florist-showcase Specification

## Purpose

La landing pública permite conocer a MACA, explorar el catálogo y sus modelos 3D, consultar la forma de pedir y abrir un canal directo con el taller.

## Requirements
### Requirement: Navegación y medios del escaparate

La landing SHALL mantener visible la navegación, distinguir la pestaña elegida y ofrecer fotos y vistas 3D adaptadas a cada dispositivo.

#### Scenario: Abrir Berenice desde móvil

- **WHEN** la visitante abre el ramo y cambia a 3D
- **THEN** la foto y el GLB SHALL cargar con sus recursos ligeros y el botón SHALL permitir volver a la foto.

#### Scenario: Recorrer Nosotras en móvil

- **WHEN** la visitante recorre los retratos, el taller y el cierre en móvil con la cabecera principal fija
- **THEN** el título y los accesos del recorrido SHALL quedar visibles debajo de la cabecera principal. La foto de cierre SHALL quedar debajo de la firma. En el recorrido animado táctil cada gesto SHALL avanzar como máximo un tramo y el final SHALL devolver el desplazamiento normal.

### Requirement: Guía y actividad de la tienda

La landing SHALL conservar la guía animada y ampliar las publicaciones en contexto.

#### Scenario: Abrir Cómo pedir desde el inicio

- **WHEN** la visitante abre Cómo pedir en escritorio o móvil
- **THEN** la portada de la guía SHALL quedar centrada en su espacio visible desde el inicio y el enlace de seguimiento SHALL usar el mismo color que los otros accesos de la portada en cada ambiente.

#### Scenario: Consultar métodos de pago

- **WHEN** la visitante llega a «Paga como prefieras»
- **THEN** los métodos SHALL aparecer uno por vez en escritorio. En móvil SHALL aparecer progresivamente, en filas separadas, como los dos turnos de entrega.

#### Scenario: Abrir el estado de un pedido

- **WHEN** la visitante elige «Consultar estado de tu pedido» desde Cómo pedir o el pie de página
- **THEN** la landing SHALL abrir una página de seguimiento. Mientras la consulta por folio no esté disponible, la página SHALL señalar su disponibilidad pendiente y ofrecer el canal vigente con el taller.

#### Scenario: Ver publicaciones anteriores

- **WHEN** hay más publicaciones que las mostradas y la visitante solicita ver más
- **THEN** la landing SHALL añadirlas antes del Blog conservando el desplazamiento de la página.

### Requirement: Ajustes independientes de audio y luz

El panel SHALL permitir reproducir y cambiar pista, ajustar volúmenes y silenciar cada canal por separado.

#### Scenario: Sostener la luna

- **WHEN** termina la pulsación sostenida sobre la luna
- **THEN** el salto SHALL comenzar de inmediato y la vibración SHALL coincidir en los dispositivos que la admiten.

### Requirement: Public catalog preview contract example

The local contract example SHALL bind confirmation to an exact public catalog preview and current revision and check permissions again for every promotion or rollback.

#### Scenario: Restrict the catalog to public content
- **WHEN** a nonempty ordered candidate is previewed
- **THEN** only permitted public fields are projected in order and empty, duplicate or private entries are rejected

#### Scenario: Verify current price and media authorization
- **WHEN** a candidate contains stale or unauthorized prices, withdrawn images or invalid GLB references
- **THEN** the complete candidate is rejected before promotion

#### Scenario: Confirm and roll back against the live revision
- **WHEN** the candidate or current revision differs from the one previewed
- **THEN** confirmation fails without changing the prior revision
- **AND** rollback creates a new revision only if all resources are still authorized
