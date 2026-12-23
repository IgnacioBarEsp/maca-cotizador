## ADDED Requirements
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
