## MODIFIED Requirements
### Requirement: Primera pintura sin esperar hojas de estilo
La página publicada SHALL llevar dentro de `index.html` las reglas que usa en reposo y SHALL funcionar con ellas hasta que llegue la hoja completa. La preparación del paquete SHALL comprobarlo con los valores finales de cada estilo, no con los de una transición a medias.

#### Scenario: Red lenta
- **WHEN** la hoja de estilos completa todavía no llega
- **THEN** la portada ya se ve con su forma, sus colores y su acomodo definitivos.

#### Scenario: Regla crítica ausente
- **WHEN** al preparar el paquete el estilo de algún elemento de la página en reposo cambia al llegar la hoja completa, aunque el elemento espere fuera de la pantalla o cambie con una transición
- **THEN** `landing/empaquetar.mjs` termina con error.

#### Scenario: Tarjetas que esperan fuera de la pantalla
- **WHEN** una tarjeta espera su entrada en una sección que el navegador todavía no dibuja y su estilo es el mismo antes y después de la hoja completa
- **THEN** la revisión del paquete pasa, sin importar en qué momento lee la tarjeta.
