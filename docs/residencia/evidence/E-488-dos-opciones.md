# Dos opciones de la cotización · #488

17 de diciembre de 2026 · [#488](https://github.com/IgnacioBarEsp/maca-cotizador/issues/488) · [Precio](E-482-precio-automatico.md) · [Cantidades](E-484-cantidades-receta.md) · [Editor](E-486-editor-cotizacion.md).

El HTML mantiene una o dos opciones en la misma cotización. La composición une los contratos de receta, precio y revisión. El autor de código y pruebas fue DeepSeek V4.1 Flash 1214 mediante OpenCode Go. Codex ejecutó el contraste y las comprobaciones. Un revisor independiente volvió a examinar el resultado.

## Comprobaciones

- Al cambiar de tamaño o de receta solo se modificó la opción activa y se mantuvo la intención de precio.
- Al retirar una opción y deshacer se recuperaron el orden, la selección y las cantidades originales aunque el llamador hubiera cambiado su copia.
- Los eventos de otra sesión o revisión fueron rechazados y un costo pendiente o un descuento sin motivo en la opción inactiva impidieron preparar la revisión.
- El resultado de revisión quedó congelado sin claves de foto ni descripciones privadas y permitió elegir una opción distinta de la última consultada.

El monto orienta la sugerencia automática. Si queda por debajo del mínimo al cambiar la receta se vuelve al normal. Una selección escrita conserva su valor. Un importe fijo de cero se rechaza. Se verificaron la retirada de la última opción, el límite de revisión que impediría deshacer, la copia del estado de recuperación y el cambio de opción tras quitar una línea.

## Hallazgos

El primer ensayo dejó pasar un precio fijo de cero y supuso que el presupuesto invalidaba cualquier importe escrito por encima del monto. Se rechazó el cero y se ajustó el segundo caso a la regla de #482 con dos precios exactos y prueba negativa de presupuesto inválido. El revisor encontró que se conservaban referencias mutables. Se reprodujo la alteración de la opción retirada y se sustituyeron esas referencias por copias congeladas, incluidas las líneas, el ámbito y las tarifas. La prueba ahora modifica el original y exige restaurar la copia anterior. Se ampliaron las verificaciones de privacidad, ámbito y precio automático. Sin bloqueos ni hallazgos graves pendientes.

## Alcance

El escritor de una receta sigue siendo el responsable de los registros persistidos. El anfitrión deberá proporcionar una versión nueva por revisión y conservar el ámbito de sesión, propuesta y opción. No se guardan ni publican fotos, no se modifican pantallas y no se emite una reserva. Reversión por PR retirando la composición y sus pruebas. Los contratos previos siguen funcionando independientemente.

## Regresión

PASS en tipos de dominio y aplicación, 16 pruebas directas, 512 del dominio, 2033 de aplicación y 63 de scripts. Preparación 13/13, constructor 62/62, Project OS conforme dos veces y OpenSpec estricto 43/43 antes del archivo. Doctor 14 PASS, 2 WARN por árbol en edición y deuda remota, 13 SKIP. Git avisa de normalización a LF. Se corrigió la descripción de CA-NOT-02 en el [mapa de cobertura](../12-acceptance-coverage.md) manteniendo pendiente el envío conjunto real.
