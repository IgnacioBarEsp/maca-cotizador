## ADDED Requirements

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

## MODIFIED Requirements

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
