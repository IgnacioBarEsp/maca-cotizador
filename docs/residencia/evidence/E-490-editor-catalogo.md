# Del catálogo al editor · #490

17 de diciembre de 2026 · [#490](https://github.com/IgnacioBarEsp/maca-cotizador/issues/490) · [Editor P-93](E-486-editor-cotizacion.md) · [Dominio de dos opciones](E-488-dos-opciones.md).

## Límites del adaptador

Inicio y Por presupuesto entregan la selección de ramo y tamaño. La aplicación debe asociarla al taller y a la sesión que la mostraron. El anfitrión proporciona la versión del catálogo y debe cambiarla al variar precios, compras o disponibilidad. La revisión de la propuesta se captura al presentar la acción. El ámbito de un evento anterior no se reemplaza con el actual para forzar su aceptación.

La entrada desde cero no necesita un costo ficticio. En una selección con presupuesto se vuelve a comprobar la oferta. El texto incompleto del precio debe poder editarse sin arrastrar el importe anterior a una versión compartible. La versión de revisión excluye el contacto y las claves privadas.

La vista y sus rutas permanecen sin cambios. Este adaptador no inicia escrituras, reservas, envíos ni operaciones sobre fotos. El escritor vigente solo conserva una receta. La conexión al guardado requiere verificar tamaños, reanudación, datos privados y conflictos entre dispositivos.

El anfitrión captura y conserva `state.pair.scope` por referencia. Una copia con los mismos campos se rechaza. Así, al reabrir incluso la misma propuesta en revisión cero se invalidan las acciones capturadas previamente.

## Escenarios comprobados

- Se abrió una receta vacía y se resolvieron ramo y tamaño desde catálogo o presupuesto, rechazando ofertas obsoletas, inventario pendiente y ámbitos ajenos.
- Una cantidad modificó solo su opción, el precio escrito sobrevivió al cambio de tamaño y la referencia automática volvió a calcularse al elegirla.
- Un importe incompleto en cualquiera de las dos opciones impidió preparar la revisión sin perder el texto ingresado.
- Tras retirar y recuperar una opción o línea se conservaron los valores y se avanzó la revisión, y la versión preparada coincidió con ambos precios sin incluir la clave privada.

## Ensayo y revisión adversarial

El primer ensayo falló en 10 de 13 casos por omitir el precio ofrecido. Tras corregir esa entrada, se distinguió la revisión de cada receta de la revisión de la propuesta. Las pruebas de recuperación exigen el contenido anterior y el avance de revisión que invalida los eventos antiguos.

La revisión independiente encontró cuatro problemas graves y dos menores. Se corrigieron el uso de acciones de una apertura anterior, la referencia compartida al texto de precio durante Deshacer, la omisión del color y la presentación en el nombre accesible y la falta de explicación al bloquear una rebaja. Se excluyeron tamaños indisponibles y se retiró la selección anterior durante la escritura incompleta. Se probaron dos líneas del mismo material, mutación posterior del mapa del llamador, una referencia privada de foto y dos aperturas con ámbitos iguales. La segunda revisión confirmó las seis correcciones.

## Diferencia pendiente antes de activar

[D-013 y D-044](../03-decisions.md) y P-93 presentan el motivo como opcional. El [contrato actual de precio y revisión](../../../openspec/specs/product-quoting/spec.md) todavía lo exige en ciertos casos. El adaptador conserva temporalmente esa restricción y explica el rechazo. Se anotó en [descartadas](../descartadas.md) para resolverla antes de conectar el editor. Reversión por PR retirando el adaptador y sus pruebas. La escritura previa sigue independiente.

## Regresión

PASS en 19 pruebas directas, 2055 de aplicación, 63 de scripts y 512 de dominio, con tipos de aplicación y dominio. Preparación 13/13, constructor 62/62, Project OS dos veces conforme y OpenSpec estricto 44/44 antes del archivo. Doctor 14 PASS, 2 WARN por cambios locales y deuda remota, 13 SKIP. Git normaliza finales de línea. No cambian las vistas verificadas en P-93 ni se activa el acceso a datos reales.
