## MODIFIED Requirements

### Requirement: Pasada de producción para el celular

La landing SHALL conservar su diseño y sus animaciones y, en pantallas de 679 px o menos, SHALL cargar copias ligeras de los ramos 3D y de las canciones, cambiar la luz con una sola transición de página, mantener quietas y sin sombra las ramas de las orillas de Atardecer y acortar la cortina entre secciones a 1075 ms. Las ramas de Atardecer SHALL dibujarse en lienzo y SHALL NOT pedir cuadros mientras están apagadas o quietas.

#### Scenario: Cambio de luz en el celular
- **WHEN** la persona cambia de luz en una pantalla de 679 px o menos
- **THEN** ningún elemento arranca una transición de color propia y la luz anterior se funde con la nueva en `--sync-ms`.

#### Scenario: Copias ligeras
- **WHEN** se abre un ramo en 3D o suena una canción en el celular
- **THEN** se descargan `assets/3d-web-v2/movil/<id>.glb` y `assets/sonidos/movil/<id>.m4a`; tableta y computadora usan los originales.
- **AND** la copia del ramo conserva la malla del original, sin simplificarla.

#### Scenario: Ramas apagadas
- **WHEN** la página está en Día o Noche
- **THEN** las ramas de Atardecer no se construyen o no se dibujan, y vuelven a crecer igual al llegar a Atardecer.

## ADDED Requirements

### Requirement: Animaciones que no detienen la página
La landing SHALL mover sus pétalos, la cortina entre apartados, el emblema y las marcas de luz con animaciones que el navegador lleva a la GPU, y SHALL dejar de trabajar en el hilo principal cuando nada cambia en pantalla.

#### Scenario: Página en reposo
- **WHEN** la persona deja la portada quieta en Día o Atardecer después de la entrada
- **THEN** los pétalos siguen cayendo y ningún script pide cuadros de forma continua.

#### Scenario: Cambio de apartado
- **WHEN** la persona toca otro apartado y la cortina tapa la página
- **THEN** los colores del texto cambian de una vez debajo de la cortina y la cortina se ve igual que antes.

### Requirement: Ramos 3D solo cuando se piden
La landing SHALL descargar el visor y un modelo 3D cuando la vitrina queda a la vista y la página deja de moverse, o cuando la persona abre un ramo, y SHALL NOT hacerlo porque el dedo toque una tarjeta al deslizar.

#### Scenario: Deslizar el catálogo con el dedo
- **WHEN** la persona desliza la página apoyando el dedo en una tarjeta
- **THEN** no se descarga el visor ni el modelo de esa tarjeta.

#### Scenario: Pasar de largo la vitrina
- **WHEN** la vitrina 3D cruza la pantalla sin que la página se detenga
- **THEN** el visor no se monta hasta que la página queda quieta con la vitrina a la vista.
