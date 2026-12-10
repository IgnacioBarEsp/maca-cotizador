# Línea base

En la rama de #235, `OrderDetail` muestra la hora en el resumen desplazable, junto a los datos de entrega. El avance comparte una fila con el estado y los formularios se insertan en el contenido. El pago normal conserva abierto el formulario tras guardar. La entrega confirma los datos de recepción sin una decisión específica por saldo. El historial, las correcciones, el comprobante y la agenda ya están disponibles.

La interfaz conserva los repositorios, operaciones, modalidades, montos y reglas de escritura vigentes. La decisión de este change se acota a la ficha y sus hojas.

La conversión ya muestra el encabezado y los nombres separados de A-21 (#208). Su recorrido web anterior fallaba antes del navegador por un recurso ausente y conservaba las expectativas previas. El saneamiento actualiza la prueba y reconcilia el requisito escrito con esa decisión.
