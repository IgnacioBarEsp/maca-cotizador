## ADDED Requirements

### Requirement: Paridad del taller web con P-134

El taller web SHALL seguir P-134 en el marco, las pantallas, las acciones y las hojas del taller. La corrección SHALL conservar estados útiles, permisos, accesibilidad, sincronización y las operaciones de dominio. Las diferencias deliberadas SHALL quedar identificadas con su evidencia y aprobación.

#### Scenario: Revisar un grupo de pantallas

- **WHEN** se entrega un grupo para aprobación
- **THEN** aparecen las láminas comparables y una tabla de textos y controles a 390 × 844 y 1280 × 800 de día y de noche, con los mismos datos ficticios
- **AND** se presentan las hojas abiertas, el comportamiento sensorial probado y las diferencias que requieren decisión.

#### Scenario: Pasar de un grupo al siguiente

- **WHEN** se termina el grupo del marco y Cotizar o un grupo posterior
- **THEN** se aprueba el grupo con evidencia privada antes de cambiar las pantallas del siguiente
- **AND** las pruebas del grupo cubren dinero, permisos y datos, incluidos los casos negativos.

#### Scenario: Abrir y cerrar hojas, menús y avisos

- **WHEN** la florista abre o cierra una hoja, un menú o un aviso del editor web
- **THEN** la entrada y la salida siguen el movimiento del prototipo
- **AND** el modo reducido conserva el fundido, sin desplazar los elementos, y el sonido y la vibración siguen los ajustes.

#### Scenario: Integrar el cambio

- **WHEN** se aprueba integrar un grupo con su evidencia y la CI aplicable pasa
- **THEN** se conserva el rastro del grupo integrado y queda disponible una reversión sin purga de datos
- **AND** la publicación del sitio sigue siendo una acción manual con autorización aparte.

### Requirement: Descuento reversible y separado en borradores web v1.18

La web v1.18 SHALL conservar por separado el descuento y su motivo opcional. El precio base SHALL ser el manual si existe o el del margen elegido. El descuento SHALL aplicarse una vez al recalcular la base. Un precio pendiente no constituye un importe cobrable.

#### Scenario: Aplicar y reemplazar un descuento

- **WHEN** la florista aplica un descuento válido o cambia el monto en un borrador editable
- **THEN** el monto reemplaza al anterior y el precio final es la base menos el nuevo descuento
- **AND** no se exige motivo y su valor se mantiene privado
- **AND** Deshacer recupera el monto y el motivo previos sobre la receta y la base actuales, recalculando el importe cobrable.

#### Scenario: Añadir insumos y deshacer

- **WHEN** la florista elige la presentación y cantidad y añade un insumo desde un borrador web
- **THEN** la receta usa esa cantidad y el aviso informa la cantidad total de ese renglón y si falta el costo
- **AND** Deshacer revierte la cantidad añadida y conserva las demás ediciones
- **AND** el aviso nuevo reemplaza al anterior.

#### Scenario: Cambiar receta, margen o precio base

- **WHEN** cambia un insumo, la cantidad, el margen o el precio manual de una cotización descontada
- **THEN** se aplica el mismo descuento a la base correspondiente
- **AND** si vuelve a haber un precio cobrable se retira el aviso de revisión.

#### Scenario: Quitar y deshacer en un borrador nuevo o anterior

- **WHEN** la florista quita el descuento
- **THEN** regresa al precio base, o al margen elegido si el borrador anterior no guardaba la base
- **AND** el botón anterior anticipa el importe que quedará y el aviso permite Deshacer sin confirmación previa.

#### Scenario: Guardar un borrador que requiere revisar el precio

- **WHEN** la base iguala o queda por debajo del descuento
- **THEN** se conserva el borrador con importe cobrable nulo y se muestra «Revisar precio» en el editor y la lista
- **AND** Compartir y Apartar abren la hoja de descuento sin crear envío, folio ni pedido.

#### Scenario: Recuperar y proteger cotizaciones

- **WHEN** se guarda, se vuelve a abrir o se reintenta el borrador
- **THEN** el precio y la metadata del descuento quedan consistentes o se informa el error sin perder la última versión válida
- **AND** ningún cambio de descuento altera cotizaciones enviadas, pedidos o pagos.

## MODIFIED Requirements

### Requirement: Season prices in a quote

A quote SHALL be able to use its stored catalog season prices and each line SHALL record whether it used one. In a new web v1.18 quote, season mode SHALL start off and be editable only in a draft. A sent quote or order SHALL retain its frozen values.

#### Scenario: Turning season prices on

- **WHEN** the florist turns on «Precios de temporada» in an editable draft with an eligible recipe line
- **THEN** that line uses its stored season price through its last valid local day
- **AND** lines without a current season price keep their regular price and the displayed costs and margins recalculate without moving a manually entered base price.

#### Scenario: A recipe has no current season price

- **WHEN** none of the lines in the visible recipe has a current catalog season price
- **THEN** the switch does not appear.

#### Scenario: Reopen a draft or inspect a frozen version

- **WHEN** the florist reopens a draft with a saved season selection
- **THEN** that selection is retained and current catalog validity is applied to the editable draft
- **AND** changing the catalog does not change the frozen amounts of a sent quote or an order.

### Requirement: Editor y tarjeta v1.18

La Web del taller SHALL presentar el editor en tablitas y hojas del canon: receta en hoja blanca con flores e insumos, cantidades, presentaciones, costo faltante y Deshacer; ganancia en hoja verde con costo, margen, temporada, margen elegido como etiqueta colgante que muestra el precio que da cada margen y descuento explícito en hoja verde; tarjeta kraft tocable con su hoja de opciones; y precio y acciones en recibo/ticket claro dentado. El encabezado SHALL mostrar el nombre del ramo o del encargo cuando exista y `Ramo a medida` como respaldo. El recibo SHALL mostrar un solo precio final con lápiz que abre su edición y, debajo, `Guardar y salir` y `Apartar pedido` como acciones del pie. `Guardar como ramo nuevo` no SHALL aparecer en la receta: SHALL ofrecerse solo en `⋮`, con permiso de catálogo, y abrir la hoja de guardado con retorno de foco. SHALL permitir dos opciones con su tamaño y receta propios, retirar una opción con Deshacer, foto privada por opción y foto de referencia tocable en `Desde cero`. El total cobrable tras descuento SHALL coincidir en editor y tarjeta y SHALL existir un solo precio final cuando la cotización pueda compartirse. Un borrador con importe nulo SHALL mostrar «Revisar precio» y ofrecer la hoja de descuento antes de compartir o apartar. Abrir, guardar, recargar, reintentar, compartir o entrar a `Apartar pedido` SHALL conservar la opción, receta, tamaño y foto elegidos. Al 200 % el reflujo SHALL partir solo entre palabras completas y nunca dentro de `medida`.

#### Scenario: Ajustar receta, margen y descuento

- **WHEN** la florista cambia cantidades o añade un insumo, elige una etiqueta de margen y aplica un descuento en su hoja
- **THEN** cada etiqueta de margen muestra el precio que da, y el costo, la ganancia y el precio final se recalculan en el lugar
- **AND** el total del editor coincide con la tarjeta, el motivo del descuento se conserva si existe y no se muestra ninguna referencia interna en la tarjeta

#### Scenario: Dos opciones y tamaño

- **WHEN** la florista ofrece una segunda opción, cambia de tamaño o retira una opción y usa Deshacer
- **THEN** cada opción conserva su receta, tamaño, precio, descripción y foto privada
- **AND** Deshacer recupera la opción retirada con su selección y sin reactivar eventos anteriores

#### Scenario: Foto y tarjeta

- **WHEN** la florista toca la foto de `Desde cero` o la tarjeta para editar foto, cómo comprar, vigencia o folio
- **THEN** se abre el selector o la hoja correspondiente, la tarjeta se actualiza en vivo y al cerrar el foco vuelve al control de origen
- **AND** la foto privada solo sale en lo compartido si la florista la elige explícitamente

#### Scenario: Cierre, recarga o reintento conserva el borrador

- **WHEN** la florista guarda, cierra o recarga la página, o falla un guardado y lo reintenta
- **THEN** la opción elegida, receta, totales, descuento y foto privada se conservan sin duplicar la cotización
- **AND** si el guardado no se puede completar se ofrece seguir editando o reintentar sin perder lo escrito
