## MODIFIED Requirements
### Requirement: El frente del 3D es la foto
Cada ramo en 3D SHALL verse de frente con los colores, el sello y los textos de su foto de tarjeta, y SHALL conservar la misma pintura desde cualquier ángulo.

#### Scenario: Girar un ramo
- **WHEN** la persona gira el ramo desde el frente
- **THEN** ninguna flor ni hoja de papel cambia de dibujo o de color, y el reverso muestra papel, sin restos de la foto

#### Scenario: Sello de MACA
- **WHEN** el ramo lleva el sello azul en la foto
- **THEN** la foto y el modelo muestran «MACA» en dorado

## REMOVED Requirements
### Requirement: La foto se vuelve 3D
**Reason**: La entrada ya no tiene la línea dorada del principio ni una segunda pintura que cambie al girar.
**Migration**: Lo reemplaza «La foto se vuelve 3D en un solo gesto», que conserva cerrar, tocar, el respaldo y la entrada con menos movimiento.

## ADDED Requirements
### Requirement: La foto se vuelve 3D en un solo gesto
Al entrar al 3D de un ramo por primera vez, la página SHALL mostrar primero el modelo con la misma imagen que la foto, en el mismo lugar, y SHALL darle volumen con una luz que se abre desde el centro hasta dejarlo girando.

#### Scenario: Relevo que no se nota
- **WHEN** el modelo termina de cargar y toma el lugar de la foto
- **THEN** el ramo se ve como en la foto, con las mismas flores, papeles y cinta en su lugar, sin moverse más de un píxel, sin cortes y sin pantalla vacía

#### Scenario: Volumen que nace de la foto
- **WHEN** la luz se abre desde el centro
- **THEN** las flores se levantan al pasar la luz, sin una línea que recorra la foto antes, y el ramo sigue de largo en su giro automático

#### Scenario: Cerrar a media entrada
- **WHEN** la persona cierra el ramo o vuelve a la foto antes de que termine
- **THEN** la página obedece al momento y, al volver a entrar, el ramo se ve completo

#### Scenario: Tocar el ramo mientras la cámara llega
- **WHEN** la luz ya cubrió el ramo y la persona lo toca o lo arrastra antes de que la cámara llegue a su lugar
- **THEN** el ramo obedece y conserva su tamaño, sin brincar

#### Scenario: Modelo sin la pintura fija
- **WHEN** el modelo o el visor no permiten la entrada nueva
- **THEN** la página usa el barrido dorado anterior y el ramo queda en 3D

#### Scenario: Entrada con menos movimiento
- **WHEN** el dispositivo pide menos movimiento
- **THEN** la foto cambia al modelo sin luz y sin giro automático
