# Delta de product-quoting

## ADDED Requirements

### Requirement: Inicio, catálogo y Por monto v1.18

La Web del taller SHALL permitir iniciar una cotización desde cero (F1), desde un ramo del catálogo (F2) o por monto (F3). `Desde un ramo` SHALL buscar por nombre de ramo o flor, ofrecer la hoja de filtros con orden y selección múltiple de flores, y mostrar `Todos`, `Favoritos` y `Más vendidos`; `Por monto` SHALL ofrecer monto escrito, rangos, `Otro monto`, orden por precio y las ofertas que caben, con `No alcanzan` plegado y `Armar uno desde cero con $X`. Las tarjetas SHALL usar arcos con foto instantánea y cinta, precio o `Revisar precio`, corazón de favorito y estado vacío con causa y salida. Los tamaños ocultos del catálogo SHALL quedar fuera de tarjetas, conteos, filtros y ofertas. Elegir una oferta SHALL abrir el editor con el ramo, tamaño, receta y presupuesto/precio correspondientes; un error o reintento SHALL conservar la selección y los datos ya escritos.

#### Scenario: Buscar y filtrar desde un ramo

- **WHEN** la florista busca un ramo por nombre o flor y aplica flores y orden en la hoja de filtros
- **THEN** la lista muestra solo los ramos que cumplen, con chips de filtros activos quitables y su conteo
- **AND** al quitar un filtro o borrar la búsqueda vuelve la lista correspondiente sin perder la selección previa de otra pantalla

#### Scenario: Tamaños ocultos quedan fuera

- **WHEN** el contrato `sizes118` version:1 de #649 (referencias `{kind:'base'}|{kind:'variant',id}` dentro de `variants[0].sizes118`, base `id:null`) oculta una variante o el tamaño base y `fromModel117` asigna la propiedad derivada `Size117.hidden`
- **THEN** la única proyección v1.18 `visibleSizes118(bouquet)` excluye esos tamaños de tarjetas, conteos, filtros y ofertas de `Por monto` sin añadir campos a `model` ni a `quote` ni reescribir los tamaños guardados
- **AND** una cotización anterior que use el tamaño oculto conserva su receta, su opción y su precio sin reescritura, y el editor histórico sigue resolviéndolo con `forSize117`/`pricedSize117`
- **AND** #647 solo consume la propiedad derivada: no define los cinco flags ni un escritor o guarda de `sizes118`, que pertenecen exclusivamente a #649

#### Scenario: Por monto con ofertas y sin ofertas

- **WHEN** la florista escribe un monto en `Por monto`
- **THEN** ve primero los ramos que se pueden vender en ese monto o los más cercanos, con su precio y ganancia
- **AND** los que no alcanzan quedan en `No alcanzan` y puede armar uno desde cero con ese monto
- **AND** si no hay ninguno, el vacío explica la causa y ofrece la salida correspondiente

#### Scenario: Error o reintento al abrir catálogo o presupuesto

- **WHEN** falla la lectura del catálogo o el guardado de una selección
- **THEN** se explica qué pasó junto al dato, se conserva lo escrito y la selección, y se ofrece Reintentar
- **AND** un reintento correcto no duplica borradores ni cambia la opción elegida

### Requirement: Editor y tarjeta v1.18

La Web del taller SHALL presentar el editor en tablitas y hojas del canon: receta en hoja blanca con flores e insumos, cantidades, presentaciones, costo faltante y Deshacer; ganancia en hoja verde con costo, margen, temporada, margen elegido como etiqueta colgante que muestra el precio que da cada margen y descuento explícito en hoja verde; tarjeta kraft tocable con su hoja de opciones; y precio y acciones en recibo/ticket claro dentado. El encabezado SHALL mostrar el nombre del ramo o del encargo cuando exista y `Ramo a medida` como respaldo. El recibo SHALL mostrar un solo precio final con lápiz que abre su edición y, debajo, `Guardar y salir` y `Apartar pedido` como acciones del pie. `Guardar como ramo nuevo` no SHALL aparecer en la receta: SHALL ofrecerse solo en `⋮`, con permiso de catálogo, y abrir la hoja de guardado con retorno de foco. SHALL permitir dos opciones con su tamaño y receta propios, retirar una opción con Deshacer, foto privada por opción y foto de referencia tocable en `Desde cero`. El total tras descuento SHALL coincidir en editor y tarjeta y SHALL existir un solo precio final. Abrir, guardar, recargar, reintentar, compartir o entrar a `Apartar pedido` SHALL conservar la opción, receta, tamaño y foto elegidos. Al 200 % el reflujo SHALL partir solo entre palabras completas y nunca dentro de `medida`.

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

### Requirement: Compartir cotización v1.18 sin datos internos

La Web del taller SHALL compartir la versión de la opción elegida con el mismo total que muestra la tarjeta. El contenido público SHALL excluir costos, márgenes, referencias, notas internas, datos de otras opciones y fotos privadas no autorizadas. Un fallo o cancelación de la hoja de compartir SHALL conservar el borrador y no afirmar que se envió; el reintento SHALL reutilizar la misma operación sin duplicar escrituras. Los contratos existentes de compartir, texto, imagen y tarjeta pública SHALL preservarse.

#### Scenario: Compartir la opción elegida

- **WHEN** la florista elige una opción y abre `Compartir cotización`
- **THEN** la tarjeta y el texto usan el nombre, tamaño, precio y anticipo de esa opción
- **AND** no incluyen costos, márgenes, referencias internas, notas privadas ni foto privada sin autorización

#### Scenario: Fallo al compartir y reintento

- **WHEN** la hoja de compartir no abre o falla la preparación de la imagen
- **THEN** la cotización sigue siendo borrador, se conserva todo lo escrito y se explica el fallo junto a la tarjeta
- **AND** Reintentar no crea una segunda cotización ni duplica la escritura de envío

#### Scenario: Abrir, compartir y Apartar conservan la opción

- **WHEN** la florista abre la cotización desde Mis cotizaciones o Inicio, comparte y después toca `Apartar pedido`
- **THEN** la opción, receta, tamaño, precio y foto elegidos se conservan en los tres pasos
- **AND** la entrada a Apartar mantiene su contrato y no se implementa ni altera su flujo completo en este change

### Requirement: Mis cotizaciones v1.18, archivo y Papelera única de Más

La Web del taller SHALL mostrar Mis cotizaciones (F5) con búsqueda por ramo, clienta o folio sin distinguir mayúsculas ni acentos, y exactamente estos seis filtros en este orden y con estos rótulos: `Todas`, `Esperan respuesta`, `Sin compartir`, `Vencidas`, `Apartadas`, `Archivadas`. No SHALL añadir un séptimo filtro. Las filas SHALL usar hojas cuadriculadas con sello de estado y agruparse en `Esta semana` y `Antes` cuando corresponda. `Todas` SHALL incluir los estados previos legibles (`borrador`, `enviada`, `aceptada`, `rechazada`, `cancelada` y `answer117`) sin reescribirlos y excluir archivadas, cotizaciones en Papelera y borradores descartados; `Esperan respuesta` SHALL mostrar enviadas vigentes, `Sin compartir` borradores, `Vencidas` enviadas fuera de vigencia, `Apartadas` las ligadas a un pedido no cancelado, y `Archivadas` las archivadas fuera de Papelera. Cada fila SHALL ofrecer `Archivar`/`Sacar del archivo` y `Mover a la papelera` con alternativa visible y operable con teclado y lector de pantalla, no solo por gesto; la confirmación de `Mover a la papelera` y el aviso con Deshacer seguirán el patrón de la casa. La Papelera SHALL ser la única de Más, propiedad de F10 (#648); #647 no SHALL crear una Papelera paralela, un destino nuevo ni un filtro nuevo, y la recuperación SHALL ocurrir en esa única vista con la regla de #555 (administradora o Deshacer del mismo dispositivo dentro de 15 minutos). Archivar, sacar del archivo y mover/recuperar de Papelera SHALL conservar todos los datos, ser reversibles y no ejecutar purga, vaciado, borrado físico, limpieza automática ni cambio de retención. Los registros anteriores sin marca de archivo/Papelera SHALL leerse como no archivados y fuera de Papelera.

#### Scenario: Filtros exactos y búsqueda

- **WHEN** la florista abre Mis cotizaciones
- **THEN** ve exactamente `Todas`, `Esperan respuesta`, `Sin compartir`, `Vencidas`, `Apartadas` y `Archivadas`, con sus conteos y sin otro filtro
- **AND** al escribir parte de un ramo, clienta o folio sin acentos, ve las coincidencias de todos los estados con su estado visible

#### Scenario: Estados anteriores sin reescritura

- **WHEN** existen cotizaciones de los estados previos, incluidas aceptadas sin pedido, rechazadas, canceladas o con `answer117`
- **THEN** se leen y se muestran con su estado real, sin cambiar su `status`, `draft117`, `sent117`, `answer117` ni sus importes
- **AND** una aceptada sin pedido conserva la entrada para Apartar y una archivada o en Papelera no se mezcla con las activas

#### Scenario: Archivar, sacar del archivo y mover a la única Papelera de Más

- **WHEN** la florista archiva una cotización, la saca del archivo, la manda a la papelera desde la acción de su fila y después la recupera en Más → Papelera
- **THEN** cada transición es reversible, conserva folio, opción, receta, fotos y totales, y devuelve el foco al control correspondiente
- **AND** no existe un destino ni filtro nuevos de Papelera de cotizaciones: la recuperación ocurre en la única Papelera de Más que comparte F10
- **AND** mover a Papelera conserva el estado de archivo previo y Recuperar lo restaura; no se ejecuta purga, vaciado, limpieza automática ni cambio de retención
- **AND** archivar/mover tiene alternativa visible y operable con teclado y lector de pantalla

#### Scenario: Propiedad de la papelera en la coordinación con #648

- **WHEN** una cotización está en Papelera y se abre Más → Papelera
- **THEN** aparece en esa única vista bajo el contrato compartido de cotización (`kind: 'quote'`), junto a los demás tipos que F10 decida mostrar
- **AND** #647 no añade una ruta, un destino de navegación ni un séptimo filtro en Mis cotizaciones
- **AND** una colaboradora sin permiso de administración solo puede recuperarla con Deshacer dentro de los 15 minutos del mismo dispositivo; pasada la ventana, la vista pide a una administradora

#### Scenario: Error y reintento del historial

- **WHEN** falla la lectura del historial o una transición de archivo/Papelera
- **THEN** la pantalla explica qué pasó junto a la lista, conserva los datos ya escritos y ofrece Reintentar
- **AND** un reintento correcto reconcilia el mismo registro sin duplicar ni perder la cotización

### Requirement: Compatibilidad observable con clientes v1.17 y estados previos

El sistema SHALL conservar las cotizaciones canónicas sin campos nuevos ni cambio de `status`, de modo que un cliente v1.17 con su diccionario estricto siga leyendo, listando, enviando, aceptando y editando sus cotizaciones sin descartar filas. Las marcas de archivo y Papelera SHALL persistirse fuera de `quote` en la entidad lateral `quoteMarks118` y proyectarse sólo en la lectura v1.18; los clientes v1.17 SHALL ignorar esa entidad desconocida sin error. Un cliente v1.17 puede ver una cotización archivada o en Papelera como activa (degradación segura), pero nunca SHALL perderla ni impedir que el cliente v1.18 la proyecte con su marca. Las operaciones de marca nuevas SHALL ser idempotentes por `opId` y rechazar revisión obsoleta, cotización inexistente/borrada/anonimizada/descartada o permiso insuficiente sin alterar datos.

#### Scenario: Cotización marcada leída por ambas versiones

- **WHEN** un cliente v1.17 y uno v1.18 leen una cotización con fila lateral de archivo o Papelera
- **THEN** v1.17 valida la cotización canónica sin error y la muestra como activa sin perderla
- **AND** v1.18 la muestra en `Archivadas` o en la Papelera de Más según su marca, con todos sus datos intactos
- **AND** una cotización anterior sin fila lateral se lee en v1.18 como activa, no archivada y fuera de Papelera

#### Scenario: Edición v1.17 con marca lateral vigente

- **WHEN** un cliente v1.17 edita, envía o acepta una cotización que tiene fila lateral en v1.18
- **THEN** la edición se aplica sobre `quote` sin borrar ni cambiar la fila lateral
- **AND** v1.18 proyecta el contenido actualizado junto con la marca vigente

#### Scenario: Conflicto, reintento y transición rechazada

- **WHEN** dos dispositivos cambian la marca de la misma cotización, o un reintento repite el mismo `opId`, o se intenta marcar una cotización descartada/muerta
- **THEN** el conflicto de revisión se rechaza conservando el estado vigente y pide releer; el reintento idempotente no duplica efecto; la transición inválida se rechaza sin tocar la cotización ni la fila lateral
- **AND** ninguna ruta reescribe `status`, `draft117`, `sent117`, `answer117`, recetas, importes o fotos, ni ejecuta purga
