# landing-3d-interaction Specification

## Purpose
Definir cómo se pasa de la foto al 3D en un ramo abierto de la landing, cómo se gira y se acerca con los dedos o el ratón, y cómo se vuelve sin perder el pedido.
## Requirements
### Requirement: Jalar para ver en 3D
En el celular, el ramo abierto SHALL mostrar su texto sobre el escenario, sin panel aparte, y SHALL entrar al 3D al jalar el botón o el texto hacia abajo y volver a la foto al deslizar el botón hacia arriba.

#### Scenario: Jalar hacia abajo
- **WHEN** la persona jala el botón al menos un tercio del camino, o le da un tirón corto, y suelta
- **THEN** el botón llega al pie con la indicación para volver, el texto se va con el dedo y el ramo queda en 3D

#### Scenario: Arrepentirse a medio camino
- **WHEN** la persona suelta antes de un tercio del camino sin tirón
- **THEN** la foto, el texto y el botón regresan a su lugar

#### Scenario: Sin jalar
- **WHEN** la persona toca el botón, o lo activa con teclado o lector de pantalla
- **THEN** cambia entre foto y 3D igual que al jalar

#### Scenario: Letra muy grande
- **WHEN** los textos o los dos botones no caben a lo ancho o a lo alto de la tarjeta
- **THEN** la tarjeta se desplaza y el botón dice «Ver en 3D» o «Ver foto», sin pedir que se jale

### Requirement: Escenario amplio para girar un ramo
Al entrar al 3D de un ramo abierto, la página SHALL dar al modelo toda la tarjeta en el celular y la columna mayor en escritorio, sin que nada se desplace dentro.

#### Scenario: Girar con un dedo en el celular
- **WHEN** el ramo está en 3D a 360 px de ancho y la persona arrastra un dedo en cualquier dirección
- **THEN** el ramo gira, la tarjeta no se desplaza y el botón para volver y «Pedir» siguen a la vista

#### Scenario: Acercar con dos dedos
- **WHEN** la persona separa dos dedos sobre el ramo y los levanta
- **THEN** el ramo se acerca y no sale girando al soltarlo

#### Scenario: Ningún ramo se corta al girar
- **WHEN** cualquiera de los ramos con modelo da una vuelta completa en la vista de reposo
- **THEN** cabe completo en el ancho del escenario

### Requirement: Salir del 3D sin perder el ramo
La página SHALL permitir volver a la foto con su botón, con «atrás» del celular o con Escape, y cerrar el ramo con la X.

#### Scenario: Atrás en el celular
- **WHEN** la persona usa «atrás» con el 3D amplio abierto
- **THEN** regresa a la foto y el texto del mismo ramo, y otro «atrás» cierra el ramo

#### Scenario: Menos movimiento
- **WHEN** el dispositivo pide menos movimiento
- **THEN** la foto y el 3D se relevan sin animación y el modelo no gira solo

