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

### Requirement: El frente del 3D es la foto
Cada ramo en 3D SHALL verse de frente con los colores, el sello y los textos de su foto de tarjeta, y SHALL conservar la misma pintura desde cualquier ángulo.

#### Scenario: Girar un ramo
- **WHEN** la persona gira el ramo desde el frente
- **THEN** ninguna flor ni hoja de papel cambia de dibujo o de color, y el reverso muestra papel, sin restos de la foto

#### Scenario: Sello de MACA
- **WHEN** el ramo lleva el sello azul en la foto
- **THEN** la foto y el modelo muestran «MACA» en dorado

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

### Requirement: La luz sale al soltar
En el celular, la página SHALL tener armado el 3D del ramo abierto antes de que la persona jale, sin mostrarlo ni exponerlo al teclado o al lector de pantalla, y SHALL empezar la entrada al soltar, sin esperar a que la foto llegue al centro.

#### Scenario: Ramo que ya se armó
- **WHEN** la ficha lleva abierta al menos un segundo y medio y la persona jala el botón y suelta
- **THEN** la luz empieza en menos de 0.4 segundos y el 3D acompaña a la foto hasta el centro, sin doble imagen ni salto

#### Scenario: Jalar antes de tiempo
- **WHEN** la persona jala antes de que el modelo esté listo
- **THEN** la página avisa que está cargando y la luz sale en cuanto el modelo llega

#### Scenario: Ahorro de datos
- **WHEN** el celular pide ahorrar datos
- **THEN** la página no arma el 3D hasta que la persona lo pide

#### Scenario: Salir sin pedir el 3D
- **WHEN** la persona cierra la ficha, abre otro ramo o gira el celular
- **THEN** el 3D que se había armado se retira y no queda ningún visor de más

### Requirement: Botón del 3D como los de la casa
El botón para entrar y salir del 3D SHALL ir sin relleno, con el borde y la tinta de los botones secundarios en Día, Atardecer, Noche y Madrugada.

#### Scenario: Ramo en reposo
- **WHEN** la persona ve la foto o el 3D en reposo
- **THEN** el botón deja ver el fondo de la tarjeta, igual que «Ver ramos»

#### Scenario: Ramo acercado
- **WHEN** la persona acerca el ramo y las flores quedan detrás del botón
- **THEN** el botón toma un fondo que mantiene legible su texto, y lo pierde al alejar el ramo

### Requirement: La luz sale al dar clic
En computadora, y en toda pantalla de 640 px o más de ancho, la página SHALL tener armado el 3D del ramo abierto antes de que la persona dé clic en «Ver en 3D», sin mostrarlo ni exponerlo al teclado o al lector de pantalla, y SHALL empezar la luz junto con el relevo de la foto.

#### Scenario: Ramo armado antes del clic
- **WHEN** la ficha lleva abierta al menos un segundo y medio y la persona da clic en «Ver en 3D» por primera vez en ese ramo
- **THEN** la luz se ve en el centro del ramo en menos de 0.2 segundos, sin doble imagen ni salto entre la foto y el 3D

#### Scenario: Llegar pronto al botón
- **WHEN** el mouse o el teclado llegan al botón antes de que el 3D se haya armado
- **THEN** la página lo arma en ese momento, sin esperar al clic

#### Scenario: Clic antes de tiempo
- **WHEN** la persona da clic antes de que el modelo esté listo
- **THEN** la página avisa que está cargando y la luz sale en cuanto el modelo llega

#### Scenario: Ahorro de datos en computadora
- **WHEN** el navegador pide ahorrar datos
- **THEN** la página no arma el 3D hasta que la persona lo pide

#### Scenario: Salir sin dar clic
- **WHEN** la persona cierra la ficha, abre otro ramo o cambia el tamaño de la ventana
- **THEN** no queda ningún visor de más en la ficha

#### Scenario: Doble clic
- **WHEN** la persona da doble clic en «Ver en 3D»
- **THEN** la luz sale una vez y el ramo queda en 3D

#### Scenario: Celular acostado
- **WHEN** la pantalla es ancha y baja, la foto está más arriba que el 3D y la persona toca «Ver en 3D»
- **THEN** la foto y el 3D bajan juntos, sin doble imagen

