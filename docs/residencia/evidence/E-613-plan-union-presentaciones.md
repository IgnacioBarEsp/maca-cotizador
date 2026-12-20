# E-613 · Plan de unión de insumos

[#613](https://github.com/IgnacioBarEsp/maca-cotizador/issues/613). El plan solo calcula las compras de destino, las equivalencias y las recetas que se deben revisar. Ignacio autorizó la unión preservando precios e historial.

## Verificación

- 88 pruebas de `merge-presentations117.test.ts`, `material-presentations.test.ts` y `quote.test.ts`. Tipado correcto. Se conservan cantidad, costo, unidad, decoración y receta de cada tamaño. Comprar por la raíz y elegir «Actual» conservan identidades distintas cuando sus compras difieren.
- Costos de temporada, colores, alias o recetas que no se pueden conservar se diagnostican antes de producir el plan. Una conversión de temporada superior al entero seguro deja la compra estacional para revisión, y el cálculo regular sigue disponible.
- Una equivalencia compuesta de color y compra se comprueba con el mapa de origen. Las listas convertidas pasan los límites de las recetas y variantes del diccionario. La misma entrada produce el mismo resultado sin escribir registros.
- Revisión independiente en dos rondas. Cero Blockers y cero Majors tras corregir la temporada fuera de rango, el marcador Actual y los límites de datos. Verificación final en el mismo contrato que está en `main`.
- OpenSpec estricto 46 PASS, doctor 14 PASS y cero FAIL, pruebas de residencia 45 PASS. OPSX y sincronía del constructor correctos.

## Reversión

El ensayo compara la copia anterior y el plan resultante sin modificar entradas. Las fichas conservan compatibilidad con el [contrato #607](E-607-contrato-presentaciones.md) y la [copia de ensayo #608](E-608-selector-presentaciones-web.md). Se puede retirar el plan antes de activar la unión. [#609](https://github.com/IgnacioBarEsp/maca-cotizador/issues/609) enseña la vista previa y comprueba la transacción, el saldo, su reversión con recibo y el respaldo desplegable. No se extrajeron catálogos reales.
