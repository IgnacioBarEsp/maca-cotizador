## ADDED Requirements
### Requirement: Escenario amplio para girar un ramo
Al entrar al 3D de un ramo abierto, la página SHALL dar al modelo toda la tarjeta en el celular y la columna mayor en escritorio, sin que nada se desplace dentro.

#### Scenario: Girar con un dedo en el celular
- **WHEN** la persona toca «Ver en 3D» a 360 px de ancho y arrastra un dedo en cualquier dirección
- **THEN** el ramo gira, la tarjeta no se desplaza y «Ver foto» y «Pedir» siguen a la vista

#### Scenario: Acercar con dos dedos
- **WHEN** la persona separa dos dedos sobre el ramo y los levanta
- **THEN** el ramo se acerca y no sale girando al soltarlo

#### Scenario: Ningún ramo se corta al girar
- **WHEN** cualquiera de los ramos con modelo da una vuelta completa en la vista de reposo
- **THEN** cabe completo en el ancho del escenario

### Requirement: Salir del 3D sin perder el ramo
La página SHALL permitir volver a la foto con «Ver foto», con «atrás» del celular o con Escape, y cerrar el ramo con la X.

#### Scenario: Atrás en el celular
- **WHEN** la persona usa «atrás» con el 3D amplio abierto
- **THEN** regresa a la foto y el texto del mismo ramo, y otro «atrás» cierra el ramo

#### Scenario: Menos movimiento
- **WHEN** el dispositivo pide menos movimiento
- **THEN** la tarjeta cambia de tamaño sin animación y el modelo no gira solo
