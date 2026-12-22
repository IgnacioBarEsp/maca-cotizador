## ADDED Requirements

### Requirement: Catálogo v1.18 de flores, follaje e insumos con costo por revisar y ficha

La Web del taller SHALL presentar Flores e insumos agrupados por tipo (Flores, Follaje, Insumos, Adicionales, Surtidos y Otros) con buscador fijo, filtro por tipo, filas de libreta con el dibujo del insumo y el precio por unidad, paquete o temporada vigente, y SHALL destacar «Costo por revisar» en oro solo como texto cuando el costo esté pendiente o sin confirmar, reutilizando los campos existentes del material y `saveMaterial117`/`materialForm117`. La ficha SHALL exponer nombre, tipo, familia, unidad, paquete, costo, precio y vigencia de temporada, dibujo (`icon`/`color`), sinónimos, nota y foto privada, y SHALL conservar lo escrito ante un error de guardado o un rechazo sin crear un estado ni un flag nuevos de costo.

#### Scenario: Filtrar y revisar flores e insumos
- **WHEN** la florista entra a Flores e insumos y elige el filtro Insumos o busca por nombre o sinónimo
- **THEN** la lista muestra solo los materiales activos que coinciden, agrupados por tipo, con su precio vigente y el aviso «Costo por revisar» únicamente donde el costo está pendiente o sin confirmar

#### Scenario: Editar dibujo y temporada en la ficha
- **WHEN** la florista abre un material, cambia su dibujo o su precio y vigencia de temporada y guarda
- **THEN** la ficha y la fila reflejan los datos guardados en los campos existentes del material y desaparece el aviso de costo por revisar cuando el costo quedó confirmado

#### Scenario: El guardado falla o es rechazado
- **WHEN** el guardado del material falla por falta de conexión o por una revisión obsoleta
- **THEN** la ficha conserva lo escrito y el material vigente en el taller no cambia

### Requirement: Cubetas de existencias en Flores e insumos

La lista de Flores e insumos SHALL dibujar una cubeta para cada flor y follaje con agua proporcional a las existencias disponibles frente a lo que piden los pedidos activos (o un paquete cuando no hay pedidos), distinguir vacía, poca y llena, usar oro y texto cuando no alcanza para los pedidos, y SHALL incluir en el nombre accesible la cantidad disponible y el faltante. Las cubetas SHALL recalcularse después de guardar un conteo y al sincronizar, sin escribir en el catálogo ni en las existencias durante la lectura.

#### Scenario: Una flor sin existencias o con faltante
- **WHEN** una flor no tiene existencia anotada o tiene menos que la demanda de los pedidos activos
- **THEN** su cubeta se ve vacía o con agua de oro y el nombre accesible dice que no hay en el taller o cuánto falta para los pedidos

#### Scenario: El conteo cambia la cubeta
- **WHEN** la florista guarda en «En el taller» una existencia que cubre los pedidos de esa flor
- **THEN** al volver a Flores e insumos la cubeta muestra el nivel actualizado sin necesidad de recargar

#### Scenario: Los insumos no llevan cubeta
- **WHEN** la lista muestra una caja, cinta u otro insumo que no es flor ni follaje
- **THEN** la fila no dibuja cubeta y conserva su dibujo y precio

### Requirement: Conteo «En el taller» con un solo guardado y Deshacer

La Web del taller SHALL ofrecer «En el taller» para anotar existencias con renglones de −, número y + por material, agrupados entre «Para tus pedidos» y «Lo demás», con cantidades entre 0 y 99,999 y hasta dos decimales, y SHALL mostrar «Guardar n cambios» solo cuando hay filas distintas de lo vigente. El guardado SHALL ser un solo lote atómico con revisión, autor y permiso de catálogo reutilizando `savePurchases117`/`changeStock541`; SHALL conservar las cantidades previas si falla o hay falta de espacio, rechazar una revisión obsoleta sin pisar el conteo vigente, ofrecer Deshacer que revierte exactamente lo guardado, y mantener bloqueadas las filas con presentación por la pausa vigente (#615) sin afectar las filas legadas.

#### Scenario: Se guardan solo las filas cambiadas
- **WHEN** la florista ajusta dos renglones y deja los demás iguales y pulsa «Guardar 2 cambios»
- **THEN** solo se escriben esos dos conteos en un lote y el aviso ofrece Deshacer con las cantidades anteriores

#### Scenario: Un renglón inválido detiene el guardado
- **WHEN** la florista escribe una cantidad vacía, negativa o con más de dos decimales en un renglón
- **THEN** el renglón se marca, el foco va al campo inválido y no se guarda ningún conteo

#### Scenario: Rechazo, espacio o desconexión al guardar
- **WHEN** el guardado falla por falta de espacio, desconexión o rechazo del taller
- **THEN** las cantidades anteriores siguen guardadas y la pantalla conserva lo escrito para reintentar

#### Scenario: Reintento o doble toque del mismo guardado
- **WHEN** la florista repite el guardado del mismo lote tras una respuesta perdida o un doble toque
- **THEN** las existencias se ajustan una sola vez y no se duplican movimientos ni se pierde el conteo de otra teléfono

#### Scenario: Deshacer devuelve el conteo anterior
- **WHEN** la florista pulsa Deshacer después de guardar un conteo
- **THEN** las existencias de las filas guardadas vuelven a su valor anterior y la lista y las cubetas lo reflejan

#### Scenario: Fila con presentación en pausa
- **WHEN** la pantalla de conteo muestra una fila con presentación sujeta a la pausa #615
- **THEN** la fila no se puede guardar y el mensaje vigente lo explica sin bloquear las filas legadas

### Requirement: Compras por periodo con compras y modo de descuento reversibles

La Web del taller SHALL presentar Compras en una sola columna en pantallas de hasta 850 px, con los filtros Hoy, Mañana, 7 días, Todos y Fechas, el enlace «En el taller», los faltantes por pedido desplegables y la sección «Por preparar», conservando el cálculo vigente de faltantes, apartados y existencias de `purchases117`. Marcar una compra SHALL ser reversible con Deshacer y persistir sin cambiar las existencias; cambiar el modo de descuento (Al entregar, Al marcar listo o Manual) SHALL guardarse solo con permiso y revisión vigente y SHALL poder revertirse con Deshacer al modo anterior mientras siga siendo el último cambio, conservando el historial con el modo aplicado a cada movimiento.

#### Scenario: Marcar un faltante como comprado
- **WHEN** la florista marca un faltante en Compras y después pulsa Deshacer
- **THEN** la marca se guarda y se revierte sin alterar las existencias y sobrevive a recargar en el estado final

#### Scenario: Ver faltantes por día y pedido
- **WHEN** la florista elige el periodo Mañana o Fechas y despliega un faltante
- **THEN** ve los pedidos que lo requieren con su cantidad y el total faltante sin que la lista se parta en dos columnas en el teléfono

#### Scenario: Cambiar y deshacer el modo de descuento
- **WHEN** la florista con permiso de catálogo cambia el modo de descuento y pulsa Deshacer antes de otro cambio
- **THEN** el modo vuelve al anterior con una escritura protegida por revisión y los movimientos ya registrados conservan el modo con que se aplicaron

#### Scenario: Sin permiso o revisión obsoleta
- **WHEN** una colaboradora sin permiso de catálogo intenta guardar un conteo o modo, o el conteo leído quedó obsoleto
- **THEN** el cambio no se escribe y la pantalla muestra la causa sin perder lo escrito

### Requirement: Administrar ramos v1.18 con receta, tamaños ocultables y panel de flores

La Web del taller SHALL presentar Administrar ramos con tarjetas de la misma forma que Cotizar, buscador con «Por flor», segmento Todos/Favoritos/Por revisar sin la fila «Mi página» arriba y el número de tamaños que vende cada tarjeta; la ficha y la edición SHALL mostrar la receta como hoja de libreta con el dibujo de cada línea y los tamaños como tarjetas dibujadas con precio y estado de venta. La edición SHALL permitir renombrar, ocultar o poner a la venta, quitar y añadir tamaño en la misma tarjeta, conservar las recetas y multiplicadores anteriores, impedir dejar cero tamaños a la venta y ofrecer Deshacer al ocultar o quitar; ocultar un tamaño —incluido el tamaño base `id:null`— SHALL ser reversible y SHALL sacarlo solo de la elección nueva de Cotizar (F2/F3) sin romper la lectura de toda cotización o pedido previo. El panel «Añadir flores e insumos» SHALL entrar desde la derecha en teléfono, quedar junto a la receta en escritorio, agrupar por tipo, sumar con cada toque, permitir corregir con −/+ y resaltar lo añadido al cerrar sin cerrar el panel hasta «Listo». Se reutilizarán `saveBouquet117`/`saveModel` y las guardas de receta, duplicados y referencias.

#### Scenario: Ocultar el tamaño base y volver a mostrarlo
- **WHEN** la florista oculta el tamaño base de un ramo que tiene otra talla visible, guarda y después lo pone a la venta
- **THEN** el tamaño base deja de ofrecerse en la selección nueva de Cotizar, las cotizaciones y pedidos previos con `variantId:null` siguen legibles y al volver a mostrarlo conserva su receta, nombre y precio sin cambios

#### Scenario: Ocultar una variante y guardar desde v1.17
- **WHEN** una variante está oculta y el ramo se guarda con el escritor v1.17 que reconstruye `variants`
- **THEN** el flag oculto se conserva mediante la actualización del escritor y/o la recuperación del Worker, junto con `label`, `multiplier`, `recipe117` y `sizeName` anteriores, sin referencias duplicadas

#### Scenario: No se puede ocultar el último tamaño visible
- **WHEN** la florista intenta ocultar o quitar el último tamaño a la venta
- **THEN** la acción se rechaza con un mensaje claro y el tamaño sigue visible

#### Scenario: Renombrar o quitar un tamaño oculto
- **WHEN** la florista renombra un tamaño oculto o quita uno que ninguna cotización usa
- **THEN** el flag oculto sigue ligado a la misma identidad al renombrar y se poda la referencia al quitar, sin tocar recetas de otros tamaños

#### Scenario: Añadir varias flores desde el panel
- **WHEN** la florista abre «Añadir flores e insumos», toca una flor dos veces, corrige con − y toca «Listo»
- **THEN** la receta suma la cantidad correcta, el panel permanece abierto hasta «Listo», al cerrar resalta los renglones añadidos y el foco vuelve a «Añadir flores e insumos»

#### Scenario: Guardado o descarte fallido del ramo
- **WHEN** el guardado del ramo falla por rechazo o revisión, o la florista intenta salir con cambios
- **THEN** el borrador se conserva y salir pide confirmación en la ventana de la casa con Descartar, Seguir editando y guardar cuando corresponde, devolviendo foco al control de origen al cerrar

### Requirement: Foto del ramo con la forma final compartida y carga privada reutilizada

La Web del taller SHALL mostrar la foto del ramo en Administrar ramos con la forma final del canon P-134 (foto instantánea con marco de papel y cinta kraft) mediante una pieza visual compartida que Cotizar reutilizará al integrarse, sin duplicar variantes visuales ni editar las vistas de Cotizar en este change. La carga por URL o archivo SHALL reutilizar la preparación, compresión a lo sumo 400 KB, `photoKey` y el almacén KV privado existentes; un error de carga o de guardado SHALL conservar el borrador y permitir reintentar, y la foto SHALL seguir siendo privada hasta una acción explícita del taller.

#### Scenario: La foto del ramo usa la forma compartida
- **WHEN** se muestra un ramo con foto en Administrar ramos o en su ficha
- **THEN** la foto usa el marco de papel con cinta kraft de la pieza compartida y conserva un texto alternativo con el nombre del ramo

#### Scenario: Error al preparar o subir la foto
- **WHEN** la foto elegida por archivo o URL no se puede preparar, supera el límite o falla la conexión
- **THEN** se explica la causa junto a la foto y el borrador del ramo conserva el nombre, receta y tamaños escritos para reintentar

#### Scenario: La foto guardada sigue privada
- **WHEN** una florista guarda un ramo con foto y otra persona sin sesión del taller intenta obtenerla
- **THEN** solo el taller vinculado puede leerla mediante el contrato existente de imágenes privadas y el registro conserva únicamente `photoKey`
