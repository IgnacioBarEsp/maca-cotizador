# landing-public-discovery Specification

## Purpose
Cómo se comparte, se encuentra y se lee la landing pública de MACA: una vista previa legible en los chats, una 404 que funciona en cualquier ruta, lo esencial de cada apartado sin JavaScript y datos para Google que solo dicen lo comprobado (#259).
## Requirements
### Requirement: Vista previa legible al compartir
La landing SHALL declarar una imagen para compartir opaca de 1200 × 630 px con el logotipo y ramos del sitio dentro del cuadrado central.

#### Scenario: Compartir el enlace en un chat
- **WHEN** una aplicación lee las etiquetas Open Graph de la portada
- **THEN** recibe una imagen opaca de 1200 × 630 px cuyo logotipo se distingue sobre fondo claro y oscuro

#### Scenario: Paquete sin la imagen
- **WHEN** el paquete de publicación no incluye la imagen o esta mide otra cosa
- **THEN** la comprobación del paquete falla y dice cómo generarla

### Requirement: Página no encontrada en cualquier ruta
La página 404 SHALL cargar sus estilos y su logotipo sin importar la profundidad de la ruta pedida.

#### Scenario: Ruta anidada inexistente
- **WHEN** la visitante abre una ruta anidada que no existe
- **THEN** ve la página 404 con los estilos y el logotipo de MACA y un enlace al inicio

### Requirement: Información esencial sin JavaScript
El HTML de la portada SHALL incluir zonas, horarios, formas de pago y preguntas frecuentes con los mismos textos que muestra cada apartado, sin repetirlos a la vista.

#### Scenario: Lectura sin JavaScript
- **WHEN** la portada se lee sin ejecutar JavaScript
- **THEN** se encuentran las zonas, los horarios, las formas de pago y al menos tres preguntas con su respuesta

#### Scenario: Un texto cambia en un solo lugar
- **WHEN** un texto repetido del HTML o un conteo fijo deja de coincidir con su fuente
- **THEN** la comprobación del paquete falla y nombra el texto

### Requirement: Datos del negocio comprobables
La landing SHALL publicar en sus datos estructurados solo valores que el sitio o la ficha pública de la tienda confirman sin contradicción.

#### Scenario: Horario contradictorio
- **WHEN** el horario del sitio y el de la ficha pública no coinciden
- **THEN** los datos estructurados omiten el horario hasta que MACA confirme cuál vale

### Requirement: Movimiento que se puede pausar
La franja de frases de Reseñas SHALL poder detenerse y reanudarse con toque, ratón y teclado.

#### Scenario: Pausar la franja
- **WHEN** la visitante activa el control de la franja
- **THEN** las frases se detienen y el control pasa a ofrecer que sigan

#### Scenario: Movimiento reducido
- **WHEN** el aparato pide movimiento reducido
- **THEN** la franja no se mueve

### Requirement: Publicaciones con origen claro
El apartado Redes SHALL decir que las publicaciones se cargan desde Instagram y Facebook, y cada tarjeta SHALL ofrecer un enlace con el nombre de la red y de la publicación.

#### Scenario: Recorrer las tarjetas con lector de pantalla
- **WHEN** la visitante recorre los enlaces de las tarjetas de Redes
- **THEN** cada enlace propio nombra su red y su publicación

### Requirement: Precio en los datos del negocio
Los datos para buscadores SHALL describir el precio con un texto cierto y no publicar cifras que MACA no haya confirmado.

#### Scenario: MACA no ha confirmado un rango
- **WHEN** un buscador lee los datos del negocio
- **THEN** encuentra «Precio según el ramo» y ninguna cifra

