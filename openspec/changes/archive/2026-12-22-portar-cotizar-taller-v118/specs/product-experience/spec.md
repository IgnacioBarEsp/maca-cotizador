# Delta de product-experience

## ADDED Requirements

### Requirement: Cotizar y Mis cotizaciones web v1.18

La Web del taller SHALL usar el HTML final v1.18 (P-134, D-064) como referencia visual y de comportamiento de Cotizar y Mis cotizaciones para F1 Desde cero, F2 Desde un ramo, F3 Por monto y F5 historial. En Cotizar SHALL mostrar `¿Cómo quieres cotizar hoy?` con los modos `Desde cero` (`Ramo a medida`), `Desde un ramo` (`Elige uno del catálogo`) y `Por monto` (`Según el presupuesto`), seguidos de `Mis cotizaciones` con sus filas recientes y `Ver todas`; en escritorio SHALL ofrecer además `Para cotizar rápido` con favoritos y ramos más vendidos. SHALL conservar la entrada a `Apartar pedido` desde el editor y la opción elegida al abrirla. SHALL aplicar papel/tablitas, foto instantánea con cinta, hojas cuadriculadas y sello de estado con la tipografía, radios, rejilla, temas Día y Noche, selección dorada y ausencia de píldoras del canon. Las etiquetas de margen SHALL ser etiquetas colgantes que muestran el precio que da cada margen. En Mis cotizaciones, `Mover a la papelera` SHALL ser una acción accesible de la fila y la recuperación SHALL vivir en la única Papelera de Más (F10, #648), sin un destino ni filtro paralelos. Los mínimos de 08 SHALL cumplirse a 360, 390 y 1280 px, al 200 %, con teclado, foco visible y movimiento reducido; toda captura de evidencia SHALL usar referencias sintéticas locales y no se SHALL adjuntar material privado ni real al repositorio.

#### Scenario: Inicio Cotizar en teléfono y escritorio

- **WHEN** la florista abre Cotizar en la Web v1.18 a 360, 390 o 1280 px en Día o Noche
- **THEN** ve el título, los tres modos en el orden del canon, `Mis cotizaciones` con recientes y `Ver todas`
- **AND** en escritorio ve además `Para cotizar rápido` con los ramos favoritos y los más vendidos
- **AND** no hay píldoras, desborde horizontal ni acciones menores a 48 px

#### Scenario: Revisión visual de una pantalla visible

- **WHEN** se revisa una pantalla nueva o cambiada de este port antes de cerrar el change
- **THEN** la evidencia contiene la tabla `Revisión visual` con las cuatro preguntas respondidas y la elección P-134 de Ignacio
- **AND** contiene capturas a 360, 390 y 1280 px de Día y Noche, al 100 % y al 200 %, con foco, teclado, movimiento reducido y datos ficticios locales
- **AND** las 30 referencias visuales ficticias de la propuesta sirven de comparación de diseño sin versionarse, y las diferencias con 08 o con v1.17 quedan registradas en la galería P-134 sin abrir variantes nuevas

#### Scenario: La Web se usa con texto al 200 % o movimiento reducido

- **WHEN** la florista amplía el texto al 200 % o activa movimiento reducido
- **THEN** los rótulos, importes, etiquetas de margen, sellos y hojas se leen completos sin cortes ni superposición
- **AND** se conservan las señales estáticas, las salvaguardas de Deshacer/confirmación, los objetivos de 48 px y el retorno de foco
