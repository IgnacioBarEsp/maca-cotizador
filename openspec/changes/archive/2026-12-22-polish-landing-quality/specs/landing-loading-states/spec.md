## ADDED Requirements
### Requirement: Lo que la portada no usa llega después
La portada SHALL pintarse con los estilos que usa en reposo y pedir la hoja completa con el primer gesto y los apartados después de cargar, sin que nada cambie de aspecto.

#### Scenario: Llega la hoja completa
- **WHEN** la persona toca, desliza, mueve el ratón o usa el teclado por primera vez
- **THEN** la hoja completa se aplica y ningún elemento visible cambia de estilo

#### Scenario: Toque antes de tiempo
- **WHEN** la persona elige un apartado que todavía se está descargando
- **THEN** el toque se conserva y el apartado abre al llegar

#### Scenario: Apartado sin conexión
- **WHEN** el apartado no se puede descargar
- **THEN** la página se queda donde estaba, lo avisa y permite intentarlo otra vez

## MODIFIED Requirements
### Requirement: Primera pintura sin esperar hojas de estilo
La página publicada SHALL llevar dentro de `index.html` las reglas que usa en reposo y SHALL funcionar con ellas hasta que llegue la hoja completa.

#### Scenario: Red lenta
- **WHEN** la hoja de estilos completa todavía no llega
- **THEN** la portada ya se ve con su forma, sus colores y su acomodo definitivos.

#### Scenario: Regla crítica ausente
- **WHEN** al preparar el paquete el estilo de algún elemento visible cambia al llegar la hoja completa
- **THEN** `landing/empaquetar.mjs` termina con error.
