## ADDED Requirements

### Requirement: La lectura pública de Mi página v1.18 conserva respaldo y privacidad

La landing SHALL seguir leyendo la página publicada desde el contrato público autorizado existente, sin una ruta ni un servicio nuevos. Cuando la respuesta incluya la reseña destacada y metadatos opcionales válidos de reseña, la landing SHALL presentar la destacada arriba y el mazo de las demás reseñas visibles; cuando falten campos opcionales, la respuesta sea antigua o alguna reseña no sea válida, SHALL conservar la lectura compatible y el respaldo al paquete de la landing. La lectura SHALL usar sólo texto escapado/nodos `textContent`, conservar el texto alternativo de cada imagen, respetar movimiento reducido y no SHALL incorporar costos, recetas, materiales, notas, clientas, pedidos, cotizaciones, cuentas, fotos de referencia, reseñas ocultas, metadatos huérfanos, el ID de una reseña oculta ni claves fuera de la respuesta pública. Tampoco SHALL exponer recortes privados, capturas de diseño ni reseñas reales copiadas al repositorio; si la destacada almacenada está oculta o ya no existe, la landing SHALL usar la primera reseña visible o el respaldo del paquete sin revelar el ID oculto.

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
