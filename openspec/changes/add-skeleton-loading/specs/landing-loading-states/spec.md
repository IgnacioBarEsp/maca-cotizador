## ADDED Requirements

### Requirement: Publicaciones con esqueleto mientras Meta responde
Cada tarjeta de Redes SHALL mostrar un esqueleto con la forma de la publicación, y no texto de respaldo, mientras la vista previa de Instagram o Facebook carga, y SHALL mostrar la vista previa cuando esta avise que está lista.

#### Scenario: Meta tarda unos segundos
- **WHEN** la visitante abre Redes y la vista previa tarda más de 300 ms
- **THEN** ve el esqueleto en el lugar de la vista previa, sin el enlace de respaldo encimado, y la vista previa aparece con un fundido al estar lista

#### Scenario: Meta falla o no responde
- **WHEN** `embed.js` no carga o la tarjeta lleva 12 s en pantalla sin respuesta
- **THEN** el esqueleto se quita y la tarjeta dice que la vista previa no cargó, con un enlace al perfil de MACA en esa red

### Requirement: Catálogo con esqueleto hasta pintar los ramos
La cuadrícula del catálogo SHALL mostrar tarjetas de esqueleto, marcadas como ocupadas para el lector, hasta que se pintan los ramos, y SHALL ocultarlas cuando no hay JavaScript.

#### Scenario: Los ramos tardan
- **WHEN** `ramos.json` tarda más de 300 ms
- **THEN** la visitante ve tarjetas vacías con la forma de las del catálogo y después los ramos en su lugar

### Requirement: Esqueletos sin destello y con menos movimiento
Los esqueletos de la landing SHALL aparecer solo después de 300 ms de espera y SHALL quedar quietos cuando la visitante pidió menos movimiento.

#### Scenario: Menos movimiento
- **WHEN** el sistema pide `prefers-reduced-motion: reduce`
- **THEN** el esqueleto aparece sin pulso ni fundido
