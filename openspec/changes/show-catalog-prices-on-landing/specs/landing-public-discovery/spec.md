## ADDED Requirements

### Requirement: Precio desde que sigue al catálogo
La landing SHALL mostrar «Desde» con la cifra de la lista pública y, junto a ella, «El envío va aparte», en la tarjeta y en el detalle de cada ramo que la lista incluya. SHALL mostrar el ramo sin precio cuando la lista falta, falla, no es de producción o su comprobación tiene más de 3 días, y el mensaje de WhatsApp SHALL NOT llevar precio.

#### Scenario: Ramo con precio
- **WHEN** la lista pública de producción incluye el ramo Lyla con 85000 centavos
- **THEN** su tarjeta dice «Desde $850» y, junto, «El envío va aparte»

#### Scenario: Mensaje de WhatsApp
- **WHEN** la clienta abre WhatsApp desde un ramo con precio
- **THEN** el mensaje no lleva «$» ni cifra

#### Scenario: Lista que no responde
- **WHEN** la petición de la lista falla o tarda
- **THEN** ninguna tarjeta muestra precio y el catálogo se ve como antes del cambio

#### Scenario: Lista sin comprobar
- **WHEN** la última comprobación correcta de la lista tiene más de 3 días, aunque ningún precio haya cambiado
- **THEN** la landing no muestra precios

#### Scenario: Lista de QA
- **WHEN** la función de producción recibe una lista cuyo entorno no es producción
- **THEN** responde sin ramos y la landing no muestra precios

#### Scenario: Apagado de un ramo
- **WHEN** la florista apaga el interruptor de un ramo y el cambio llega al servidor
- **THEN** la cifra deja de verse en la landing a más tardar unos 7 minutos después, caché incluida

#### Scenario: Apagado general
- **WHEN** Ignacio apaga los precios en el servidor o borra la llave del KV
- **THEN** la landing deja de mostrar precios sin publicar un paquete nuevo
