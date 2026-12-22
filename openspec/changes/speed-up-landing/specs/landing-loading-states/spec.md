## ADDED Requirements

### Requirement: Primera pintura sin esperar hojas de estilo
La página publicada SHALL llevar dentro de `index.html` las reglas que usa su primera pintura y SHALL cargar la hoja completa antes de ejecutar sus scripts.

#### Scenario: Red lenta
- **WHEN** la hoja de estilos completa todavía no llega
- **THEN** la portada ya se ve con su forma, sus colores y su acomodo definitivos.

#### Scenario: Regla crítica ausente
- **WHEN** al preparar el paquete la primera pintura con las reglas críticas difiere de la pintura con la hoja completa
- **THEN** `landing/empaquetar.mjs` termina con error.

### Requirement: Una segunda visita reutiliza lo descargado
El paquete publicado SHALL nombrar sus scripts, estilos y datos con la huella de su contenido y SHALL servirlos con caché de un año.

#### Scenario: Volver a la página
- **WHEN** la persona vuelve a abrir la landing sin que haya una versión nueva
- **THEN** el navegador no vuelve a pedir los scripts, los estilos ni los datos del catálogo.

#### Scenario: Versión nueva
- **WHEN** cambia el contenido de un script
- **THEN** su nombre cambia y la página pide el archivo nuevo sin borrar la caché.
