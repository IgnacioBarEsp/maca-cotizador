# Precios y descuentos en Ajustes

## Intención

Que la florista pueda ver de dónde salen el precio completo y su ganancia, ajustar las referencias y conservar la forma de cálculo que usa en el Excel. La decisión corresponde a [#121](https://github.com/IgnacioBarEsp/maca-cotizador/issues/121).

## Enfoque

- La tabla E1 usa factores propios y conserva el protocolo v3. La selección muestra la regla del renglón.
- Con costo $200 y base × 2.6, La referencia anterior «80 %» se llama «Al 69 %» y sigue dando $360. Cada precio conserva sus dos valores. Los nombres porcentuales históricos se ajustan a la proporción real sin cambiar factores. Los nombres libres se conservan.
- La foto y el costo del ramo sirven de ejemplo para la tabla. Al editar un precio en su fila, el importe y la ganancia o pérdida se actualizan en vivo. G1 calcula un porcentaje del completo y permite agregar una fila. Se protege la marca promocional con el mismo contrato que los precios.
- El protocolo v3 protege la configuración de escritores anteriores. Los borradores avisan y conservan su copia hasta que la florista elija actualizarla. Las enviadas siguen congeladas.
- La evidencia compara la app con factores independientes con una copia privada de Excel y un ramo ficticio. #135 queda a cargo de la tarjeta con promoción y de los avisos de fechas.
