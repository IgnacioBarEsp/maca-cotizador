## ADDED Requirements

### Requirement: Precio desde que sigue al catálogo
La landing SHALL mostrar «Desde» y la cifra de la lista pública de precios en la tarjeta y en el detalle de cada ramo que la lista incluya, y SHALL mostrar el ramo sin precio cuando la lista falta, falla o tiene más de 3 días.

#### Scenario: Ramo con precio
- **WHEN** la lista pública incluye el ramo Lyla con 85000 centavos
- **THEN** su tarjeta dice «Desde $850» y su detalle agrega que el envío se cotiza aparte

#### Scenario: Lista que no responde
- **WHEN** la petición de la lista falla o tarda
- **THEN** ninguna tarjeta muestra precio y el catálogo se ve como antes del cambio

#### Scenario: Lista vieja
- **WHEN** la lista se generó hace más de 3 días
- **THEN** la landing la ignora y no muestra precios

#### Scenario: Apagado general
- **WHEN** Ignacio apaga los precios en el servidor
- **THEN** la siguiente lista llega vacía y la landing deja de mostrar precios sin publicar un paquete nuevo
