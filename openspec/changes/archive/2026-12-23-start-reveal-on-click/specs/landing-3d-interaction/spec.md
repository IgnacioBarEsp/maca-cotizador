## ADDED Requirements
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
