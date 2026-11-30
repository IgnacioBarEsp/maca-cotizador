# Precios y descuentos en Ajustes

## Intención

Que la florista pueda ver de dónde salen el precio completo y su ganancia, ajustar las referencias y conservar la forma de cálculo que usa en el Excel. La decisión corresponde a [#121](https://github.com/IgnacioBarEsp/maca-cotizador/issues/121).

## Enfoque

- «Forma de calcular» queda visible al pie. «Porcentajes actualizados» es el modo por defecto y deriva cada referencia de la base y su porcentaje. «Porcentajes de antes (como en tu Excel)» usa factores propios. La portada de Ajustes muestra el modo activo y el taller lo comparte entre teléfonos.
- Con costo $200 y base × 2.6, «Al 80 %» muestra $416 o $360 según el modo. Cada precio conserva sus dos valores. Las etiquetas históricas 80/75 inicializan los porcentajes correspondientes y los nombres libres parten de la proporción con la base.
- La pantalla explica el cálculo con un ramo del catálogo. La hoja permite probar un precio y ver ganancia o pérdida antes de guardar. Se protege la marca promocional con el mismo contrato que los precios.
- El protocolo v3 protege la configuración de escritores anteriores. Los borradores avisan y conservan su copia hasta que la florista elija actualizarla. Las enviadas siguen congeladas.
- La evidencia compara la app en el modo de antes con una copia privada de Excel y un ramo ficticio. #135 queda a cargo de la tarjeta con promoción y de los avisos de fechas.
