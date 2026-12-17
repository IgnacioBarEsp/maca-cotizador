# Elegir un ramo por flor y tamaño · #474

17 de diciembre de 2026 · [#474](https://github.com/IgnacioBarEsp/maca-cotizador/issues/474) · [dominio anterior](../../../product/shared/src/domain/catalog.ts) · [precios](../../../product/shared/src/domain/pricing.ts) · [proyección a cotización](../../../product/shared/src/domain/quote.ts).

## Diferencias que importan para Cotizar

La especificación anterior usa un multiplicador sobre las mismas líneas. En v1.17 un tamaño puede tener otras flores. Usar el índice de la receta base para identificar un insumo de otro tamaño puede conservar el precio correcto y señalar el material equivocado. La lectura debe entregar al motor la misma receta que identifica las líneas de cotización. No se aceptan campos de receta fuera del contrato en los registros antiguos.

El HTML separa dos decisiones en la galería. La tarjeta indica el mínimo entre tamaños que coinciden. Al abrirla se elige el primero que coincide, aunque cueste más. Una familia suma como máximo un ramo. Mixtos exige dos familias en un solo tamaño, incluso si otra combinación de tamaños del mismo ramo cubriría las dos familias.

La revisión de insumos se aplica a todo el ramo. Si falta el costo de un insumo en un tamaño, la tarjeta no anuncia como disponible el mínimo de los demás. Un precio cero puede seguir siendo válido en el formato de compra de #176. Para ofrecer un ramo en Cotizar, v1.17 exige un costo positivo. El lector separa estas decisiones y conserva el dato original.

## Límites

El lector parte de los datos que proporciona el taller. No incorpora identidades, recetas del catálogo privado ni muestras. El mapeo desde la carga privada, la escritura de recetas independientes y la presentación en pantalla se verifican por separado. Los controles de precios y los escritores de la versión distribuida siguen activos.

## Filtros y tamaños · #474

- Se conserva el nombre visible de la familia. Al agrupar y buscar se ignoran los espacios repetidos como en el catálogo existente. El HTML eliminaba solo espacios exteriores y podía clasificar como Mixtos dos escrituras de una misma flor.
- Un costo cero sigue admitido en los datos de compra. La tarjeta para cotizar pide revisar cualquier costo no positivo según v1.17. Una presentación desactivada conserva su importe en recetas existentes si el costo es válido. No se ofrece para nuevas líneas.

## Evidencia por escenario

Cada ramo cuenta una vez por familia y Mixtos exige dos familias en un mismo tamaño.

La búsqueda se combina con la flor y la tarjeta abre el primer tamaño coincidente aunque otro cueste menos.

La receta propia de cada tamaño conserva insumos, notas, color y presentación sin duplicar el multiplicador.

Al faltar un insumo se retira el importe de todo el ramo y al corregirlo se recupera el precio.

Se ejecutaron [las pruebas de selección](../../../product/shared/test/bouquet-filter117.test.ts) y [las de recetas](../../../product/shared/test/bouquet-size117.test.ts) con datos sintéticos. Contraste independiente en centavos.

| Caso | Costo | Referencia |
|---|---:|---:|
| 1,5 unidades de 200 con factor 2 y un adicional de 125 sin factor | 425 | 725 |
| Mismas líneas por 1,5 y redondeo final | 638 | 1.088 |
| Temporada, mismas unidades a 300 | 575 | 1.025 |
| Receta propia, dos unidades de una presentación de cinco a 1.500 por paquete | 600 | 1.200 |

El primer tamaño de rosa cuesta 600 en el ensayo de catálogo. La tarjeta muestra 200 por el segundo tamaño coincidente. Los 160 del lirio no intervienen en el mínimo con ese filtro. El grupo conserva el nombre visible y se recalcula si deja de existir una familia. Quitar un insumo de otro tamaño obliga a revisar el ramo. Al reponerlo se restablece el precio y sale del filtro de revisión. Ninguna operación escribe sobre el origen.

## Revisión independiente y reversión

Se investigaron cuatro hallazgos mayores. La proyección marca las variantes multiplicadas del modelo antiguo. Una receta explícita con multiplicador diferente de uno se rechaza. Se admiten decimales con ceros iniciales y se unifican las familias con espacios repetidos. Se descartó cambiar la regla del precio cero tras contrastarla con la condición de costo positivo de v1.17. La prueba cubre una presentación gratuita junto a una compra con precio. Entre los casos negativos están una presentación ausente o pendiente, color incompatible, identificador ambiguo, falta de tarifa normal y una receta ajena al contrato en una variante antigua.

Se reforzó la prueba de búsqueda con tres ramos. Uno coincide con ambos criterios, uno solo con el nombre y otro solo con la flor. Se verificó también Mixtos cuando el primer tamaño no es mixto. Revisión final sin bloqueantes ni mayores. Para revertir, retirar por PR los dos módulos de lectura y sus pruebas. El cálculo anterior se ejercitó con el contrato original. No cambia el formato guardado ni se introduce un escritor.

## Controles

PASS tipos de dominio y aplicación, 443 pruebas compartidas, incluidas 24 específicas, 1.986 de aplicación, 63 de scripts, 62 de constructor y dos comprobaciones de Project OS. OpenSpec estricto 44 de 44 antes del archivo. Sin nuevas dependencias. El doctor registró 14 PASS, 2 WARN y 13 SKIP. Los avisos corresponden al árbol en trabajo y la sincronización de deuda que el doctor no realiza. No se cuentan las omisiones como éxitos. Las conversiones de fin de línea de Git se revisan con el control de diferencias.
