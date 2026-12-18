# Flores e insumos para la receta · #500

17 de diciembre de 2026 · [#500](https://github.com/IgnacioBarEsp/maca-cotizador/issues/500) · [Catálogo](E-496-catalogo-del-taller.md) · [Cantidades](E-484-cantidades-receta.md).

## Contraste con la referencia

La función stockList del HTML v1.17 presenta los insumos confirmados con precio vigente positivo y filtra solo por nombre. La función insert agrega una unidad cuando el insumo ya está en la receta. La [selección de la aplicación](../../../product/app/src/quote/pickSupply117.ts) vincula el resultado a la versión de catálogo y al ámbito exacto de la propuesta. El anfitrión debe renovar la búsqueda después de cada cambio y sustituir el catálogo cuando cambien las condiciones del taller.

- La búsqueda de nombre respetó el orden, ignoró mayúsculas y acentos y excluyó insumos pendientes, inactivos o sin precio vigente.
- Volver a elegir una flor sumó exactamente una unidad sin crear otra línea, modificar la segunda opción ni sustituir el precio manual.
- La selección anterior, otro catálogo, el cambio de taller o sesión y las compras incompatibles no modificaron la receta.

El [ensayo sintético](../../../product/app/src/quote/pickSupply117.test.ts) abre desde cero y recorre selección, costo, cantidad escrita y siguiente inserción. La prueba también verifica que ni un cambio de presentación, color, unidad o costo ni dos coincidencias ambiguas sean tratados como la misma compra. La regla para datos anteriores figura en [diferencias](../descartadas.md). Sin pantallas, registros nuevos ni conexión externa.

## Revisión y resultados

La primera prueba reutilizaba una selección vencida, omitía el cambio de ámbito de la segunda opción y leía la cantidad desde la fila en vez de la línea. Se corrigieron los casos y se exigió expresamente el rechazo de selecciones vencidas. La revisión independiente detectó dos errores reproducidos con los casos nuevos. Una compra con precio habitual cero y temporada positiva quedaba excluida. Una cantidad histórica de 1,2345678 pasaba a 2,23. La selección ahora verifica el importe efectivo. [La suma](../../../product/shared/src/domain/recipe-edit117.ts) conserva los siete decimales permitidos y rechaza superar el máximo. Se mantiene el redondeo anterior de los botones y de la escritura. El resultado válido sin coincidencias es una lista vacía. La segunda revisión confirmó el cierre.

PASS en tipos, diez casos específicos de selección, dieciocho de cantidades, 2087 de aplicación, 63 scripts y 537 de dominio. Preparación 13/13, constructor 62/62, OpenSpec estricto 43/43 y Project OS dos veces conforme. Doctor 14 PASS, 2 WARN por cambios locales y deuda en GitHub, 13 SKIP. Git normaliza finales de línea. En caso de regresión retirar el selector y su llamada por PR, conservar la precisión y volver a comprobar los importes del editor anterior. No hay datos que restaurar.
