# Ventas por temporada · #543

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/543) · [Galería](../ux/11-galeria.md) · [Recorridos](../ux/10-flujos.md) · [Compras](E-541-compras-web.md).

## Elección previa

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-110. Ventas por temporada de v1.17. |
| Huecos | Los tres periodos se agrupan sobre las fechas. El panel contiene el resumen y la lista. |
| Alcance | La fecha cambia la consulta en la misma vista. La barra acompaña a la cifra. |
| Símbolo | Ambas barras son informativas. El porcentaje y la cantidad se leen como texto. |
| Familia | Se conservan papel, tipografía, enlaces y contraste del HTML aprobado. |

F-19 web. Referencias `season`, `summaryWindow`, `seasonRows` y `salesSummary`. Desde Más, abrir Ventas por temporada y elegir fechas o un periodo. La consulta es de lectura. No hay acciones que alteren dinero o requieran deshacer.

## Resultados

- El cobro completo de $16.61 deja saldo cero en el pedido con envío del día seleccionado.
- El ramo sigue figurando por $15.60 en la clasificación aunque el pedido tenga envío.
- El atajo de siete días deja fuera el pedido de mañana y una fecha inicial posterior al final muestra el aviso.
- Al revocar la sesión durante la lectura se descarta el resultado y se rechaza la consulta.

Se probó el recorrido real de la interfaz con una cuenta sintética y transporte controlado, desde la cotización hasta el pedido. Tras anular el anticipo y cobrar la totalidad, el resumen muestra un solo pedido. En PC se probó la recogida de $15.60. En móvil se agregó un envío por $1.01. Las pruebas de dominio incluyen el último día del mes, año bisiesto, empates, pagos revertidos y redondeo a centavos. La lectura se interrumpe si hay pagos o pedidos ilegibles o en conflicto y no se guardan informes en el dispositivo.

## Hallazgos y recuperación

El primer cálculo contaba el envío en la clasificación de ramos. Se separaron el importe del ramo y el total del pedido. Se corrigieron las pruebas que usaban la cantidad de ingredientes como número de ramos, la anulación con signo incorrecto y el formato de los conflictos de sincronización. El error de cálculo muestra un aviso y permite cambiar de periodo o volver. Se registró la pantalla de la web en F-19. La revisión independiente de código y diseño no dejó bloqueantes ni problemas mayores. Comprobó las cuatro preguntas y un contraste mínimo de 3,63 a 1 en el borde de fechas. La segunda pasada incluye el ancho mínimo de los controles, el borde de las fechas y el aumento real al 200 %.

Aplicación 2380 y 63 pruebas de scripts. La compilación web de ensayo se probó en Edge 1366 × 850, WebKit 390 × 844 y a 360 × 800 con el texto ampliado. Capturas locales 543-shots-edge2, 543-shots-webkit2 y 543-shots-zoom2. Se descartó la primera captura estrecha como prueba de ampliación. Los avisos de color de consola y de la directiva interactive-widget en WebKit no impidieron los recorridos. Prueba física y auditoría extensa aplazadas.

Si hay una discrepancia, deshabilitar la consulta web y conciliar los importes con los pagos y sus anulaciones por folio. No hay que revertir cobros ni modificar pedidos para retirar la consulta. Ver [alcance del pedido](../descartadas.md).
