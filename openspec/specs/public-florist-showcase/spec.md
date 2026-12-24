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

### Requirement: La lectura pública de Mi página v1.18 conserva respaldo y privacidad

La landing SHALL seguir leyendo la página publicada desde el contrato público autorizado existente, sin un servicio nuevo; el modelo 3D que sube el taller SHALL llegar por la misma función de Pages y con las mismas reglas que sus fotos. Cuando la respuesta incluya la reseña destacada y metadatos opcionales válidos de reseña, la landing SHALL presentar la destacada arriba y el mazo de las demás reseñas visibles; cuando falten campos opcionales, la respuesta sea antigua o alguna reseña no sea válida, SHALL conservar la lectura compatible y el respaldo al paquete de la landing. La lectura SHALL usar sólo texto escapado/nodos `textContent`, conservar el texto alternativo de cada imagen, respetar movimiento reducido y no SHALL incorporar costos, recetas, materiales, notas, clientas, pedidos, cotizaciones, cuentas, fotos de referencia, reseñas ocultas, metadatos huérfanos, el ID de una reseña oculta ni claves fuera de la respuesta pública. Tampoco SHALL exponer recortes privados, capturas de diseño ni reseñas reales copiadas al repositorio; si la destacada almacenada está oculta o ya no existe, la landing SHALL usar la primera reseña visible o el respaldo del paquete sin revelar el ID oculto.

#### Scenario: Respuesta v1.18 con reseña destacada y mazo

- **WHEN** la landing recibe una respuesta pública válida con reseñas visibles, metadatos opcionales y una destacada almacenada que está oculta o ya no existe
- **THEN** muestra sólo reseñas visibles y usa la primera visible como destacada si la almacenada no es válida, sin revelar su ID ni metadatos ocultos
- **AND** una reseña oculta, un metadato huérfano o una clave inválida no se muestra ni se solicita su imagen

#### Scenario: Respuesta antigua o incompleta

- **WHEN** la landing recibe una respuesta con reseñas que sólo traen `key` y `alt`, o con metadatos opcionales parciales/inválidos
- **THEN** ignora sólo el metadato inválido y sigue mostrando la reseña con los campos válidos, usando la primera visible como destacada si no hay una válida
- **AND** no lanza un error visible para la visitante ni pierde el resto de la página publicada

#### Scenario: Sin página, error o tiempo agotado

- **WHEN** la lectura pública responde 404/error o supera el tiempo de espera
- **THEN** la landing conserva su paquete y sus reseñas como hoy, sin mostrar un aviso de error ni borrar el contenido empaquetado
- **AND** no se copian textos, capturas ni claves reales del paquete al repositorio ni a los fixtures

#### Scenario: Seguridad y accesibilidad de la lectura

- **WHEN** la respuesta contiene texto con caracteres HTML o metadatos de color/longitud fuera de regla
- **THEN** el texto se pinta como texto y los valores inválidos se descartan sin inyectar HTML
- **AND** cada imagen conserva texto alternativo, el movimiento se desactiva con movimiento reducido y la presentación no depende sólo del color
- **AND** ningún recorte privado, captura de diseño ni reseña real copiada al repositorio se expone o usa como fixture

### Requirement: Lo que publica el taller entra en los marcos de hoy

La landing SHALL mostrar la portada, los ramos, las reseñas, las publicaciones, el blog y las fotos que publica el taller con los marcos, tamaños y movimientos que ya usa su paquete. Un grupo que el taller no ha publicado SHALL verse igual que en el paquete.

#### Scenario: El taller no ha publicado un grupo

- **WHEN** la respuesta marca un grupo como no publicado
- **THEN** ese grupo SHALL mostrar el contenido del paquete, sin cambiar de lugar ni de tamaño

#### Scenario: Agregar o quitar una reseña

- **WHEN** el taller publica más o menos reseñas que las del paquete
- **THEN** cada reseña visible SHALL tener su Polaroid y los contadores SHALL decir el número real

#### Scenario: Publicación de redes con su enlace

- **WHEN** el taller publica el enlace de una publicación de Instagram o Facebook
- **THEN** la tarjeta SHALL usar la vista previa oficial de esa red
- **AND** si la vista previa no carga, el título y el enlace SHALL seguir disponibles

#### Scenario: Foto con otra proporción

- **WHEN** el taller cambia una foto por otra más alta o más ancha
- **THEN** la foto SHALL recortarse dentro del marco de hoy, sin cambiar el tamaño del marco

#### Scenario: Elegir la portada

- **WHEN** el taller elige los tres ramos de la portada
- **THEN** los tres lugares SHALL mostrar esos ramos y abrir su ficha
- **AND** un lugar sin ramo publicado SHALL quedar oculto

#### Scenario: Datos dañados

- **WHEN** la respuesta trae campos incompletos, de otro tipo o con HTML
- **THEN** la landing SHALL descartar solo lo inválido y seguir mostrando el resto sin ejecutar ese HTML

