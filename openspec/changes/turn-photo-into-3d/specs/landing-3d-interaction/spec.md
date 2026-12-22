## ADDED Requirements
### Requirement: La foto se vuelve 3D
Al entrar al 3D de un ramo por primera vez, la página SHALL mostrar primero el modelo con la misma imagen que la foto, en el mismo lugar, y SHALL darle volumen desde ahí hasta dejarlo girando.

#### Scenario: Relevo que no se nota
- **WHEN** el modelo termina de cargar y toma el lugar de la foto
- **THEN** el ramo se ve igual que en la foto, sin moverse más de un píxel, sin cortes y sin pantalla vacía

#### Scenario: Volumen que nace de la foto
- **WHEN** pasa el escaneo dorado y la luz se abre desde el centro
- **THEN** las flores se levantan al pasar la luz y el ramo sigue de largo en su giro automático

#### Scenario: Cerrar o girar a media entrada
- **WHEN** la persona cierra el ramo, vuelve a la foto o lo arrastra antes de que termine
- **THEN** la página obedece al momento y, al volver a entrar, el ramo se ve completo

#### Scenario: Modelo sin la segunda pintura
- **WHEN** el modelo o el visor no permiten la entrada nueva
- **THEN** la página usa el barrido dorado anterior y el ramo queda en 3D

#### Scenario: Entrada con menos movimiento
- **WHEN** el dispositivo pide menos movimiento
- **THEN** la foto cambia al modelo sin escaneo, sin luz y sin giro automático

### Requirement: El frente del 3D es la foto
Cada ramo en 3D SHALL verse de frente con los colores, el sello y los textos de su foto de tarjeta, y SHALL pasar a la pintura de giro sin un corte visible.

#### Scenario: Girar un ramo
- **WHEN** la persona gira el ramo desde el frente
- **THEN** la foto se desvanece poco a poco en la pintura completa y el reverso no muestra restos de la foto

#### Scenario: Sello de MACA
- **WHEN** el ramo lleva el sello azul en la foto
- **THEN** la foto y el modelo muestran «MACA» en dorado
