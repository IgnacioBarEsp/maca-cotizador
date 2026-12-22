# product-experience Delta

## ADDED Requirements

### Requirement: Motor único de gestos web con umbrales, scroll, sistema y zoom primero

La Web del taller SHALL usar un solo motor de gestos para las listas que lo admiten, sin un segundo motor en #656 ni manejadores duplicados por pantalla; la API mínima del motor SHALL compartirse con #656 para evitar oyentes dobles. El motor SHALL reconocer solo el puntero primario (botón 0), iniciar el deslizamiento a 9 px solo en horizontal cuando `|dx| > |dy| * 1.3`, ceder ante el desplazamiento vertical cuando `|dy| > 10` y `|dy| > |dx|`, usar `touch-action: pan-y pinch-zoom`, reservar un borde accesible del sistema (decisión de accesibilidad; sin afirmar una cifra literal de P-134) y no bloquear el zoom, el pinch ni el desplazamiento nativo. El umbral de pulsación larga SHALL ser 500 ms y se cancelará si el puntero se mueve más de 7 px antes. La bandeja izquierda SHALL revelar acciones y SHALL NOT ejecutar ninguna al soltar; su límite SHALL ser `n * 76 + 12` px, con apertura si `-x > lim * .45` o `(v < -.35 && -x > 28)`. El deslizamiento derecho SHALL existir solo en la Agenda, mostrar la acción antes de soltar y ejecutar si `x > min(110, w * .3)` o `(v > .5 && x > 48)`. Tras un gesto, el clic siguiente sobre la misma fila SHALL ignorarse durante 450 ms. Ante `pointercancel`, pérdida de captura, blur, pestaña oculta o Escape, el motor SHALL cancelar sin ejecutar, sin escribir, sin disparar clic y sin dejar transformación ni bandeja abierta; Escape durante un gesto activo SHALL NOT navegar.

#### Scenario: Umbrales exactos y prioridad al scroll y zoom

- **WHEN** un puntero primario se mueve 8 px en horizontal o más de 7 px durante la espera
- **THEN** no se inicia el deslizamiento ni se abre el menú por pulsación larga
- **AND WHEN** el movimiento vertical supera 10 px y supera al horizontal, o se hace scroll con una bandeja abierta
- **THEN** el gesto se cancela o la bandeja se cierra y el desplazamiento nativo continúa sin captura ni escritura
- **AND WHEN** un toque empieza en el borde accesible reservado del sistema o hay más de un puntero
- **THEN** el gesto del sistema, el zoom o el pinch no se interceptan.

#### Scenario: Deslizar izquierdo revela y nunca ejecuta

- **WHEN** la florista desliza a la izquierda una fila con acciones más allá de `lim * .45` o con velocidad negativa suficiente
- **THEN** se abre la bandeja con las acciones listadas y «Más» si hay menú, sin ejecutar ninguna acción ni escribir datos
- **AND** si no alcanza el umbral, la fila vuelve a su lugar sin acción.

#### Scenario: Deslizar derecho avanza solo en la Agenda

- **WHEN** la florista desliza a la derecha una fila de Agenda por encima de `min(110, w * .3)` o con velocidad `> .5` y más de 48 px
- **THEN** se ejecuta la acción de siguiente paso configurada, o se abre la hoja existente si el paso requiere cobro o receptor, y se ofrece Deshacer cuando corresponde
- **AND** en Cotizaciones, Catálogo u otras listas un deslizamiento derecho no ejecuta ninguna acción.

#### Scenario: Pérdida de puntero o Escape cancela sin escribir

- **WHEN** durante un gesto activo llega `pointercancel`, se pierde la captura, la ventana pierde foco, la pestaña se oculta o se pulsa Escape
- **THEN** la fila vuelve a su estado visual, no se ejecuta la acción, no se escribe en almacén local ni Worker y no se dispara clic
- **AND** un siguiente gesto puede iniciarse normalmente.

#### Scenario: El clic síntoma se ignora y el toque normal sigue funcionando

- **WHEN** tras deslizar o mantener presionado se emite un clic sobre la misma fila dentro de 450 ms
- **THEN** ese clic se ignora
- **AND WHEN** la florista toca la fila sin superar el umbral del gesto
- **THEN** la fila se abre como de costumbre.

### Requirement: Acciones listadas, equivalentes visibles y menú accesible

Cada gesto SHALL ser un atajo de una acción que ya existe como control visible o entrada de menú del renglón o de su hoja; el motor SHALL NOT inventar acciones, etiquetas ni permisos. Las superficies registradas serán: Agenda (bandeja `Cobrar`, `Archivar`, `Entrega`, `Más`; menú de siguiente paso, `Anotar pago`, `Cambiar la entrega`, `Ver la receta`, `Ver el comprobante`, `Copiar folio`, `Archivar`/`Sacar del archivo`, `Reactivar`/`Cancelar pedido`), Cotizaciones (bandeja `Compartir`, `Archivar`/`Sacar`, `Más`; menú de abrir, compartir, copiar mensaje, guardar como ramo nuevo, archivar/sacar, eliminar a Papelera y, si ya es pedido, ver comprobante, ver pedido y archivar/sacar), Catálogo (sin deslizar; menú `Cotizar este ramo`, añadir/quitar Favoritos) y las listas que #645/#647/#648/#651 expongan con acción visible equivalente. Mantener presionado 500 ms, clic derecho, tecla de menú o Mayús+F10 (`aria-keyshortcuts`) SHALL abrir el mismo menú del renglón; en teléfono como hoja inferior y en puntero fino desde 851 px junto al puntero. El menú SHALL tener título, elementos `role=menuitem`, recorrido con flechas/Tab, cierre con Escape/Cancelar/velo y retorno de foco al disparador; los objetivos táctiles y de menú serán de al menos 48 px. La Agenda de pared F7 de #656 SHALL conservar su propiedad y consumir este contrato para su menú y gestos locales, sin crear otro motor.

#### Scenario: Menú por pulsación, clic derecho y teclado

- **WHEN** la florista mantiene presionada una fila 500 ms, usa clic derecho, pulsa la tecla de menú o Mayús+F10 sobre la fila enfocada
- **THEN** se abre el mismo menú con las acciones listadas para esa fila y estado, y no se ejecuta ninguna acción por abrirse
- **AND** Escape, Cancelar o el velo cierran el menú y devuelven el foco a la fila de origen.

#### Scenario: Acción sin equivalente visible no se registra

- **WHEN** una lista o fila no tiene todavía un control visible o menú accesible con la acción que se pretende gestualizar
- **THEN** el motor no registra esa acción ni la inventa en la bandeja o el menú.

### Requirement: Foco alternativo, teclado, lector y movimiento reducido

Toda acción gestual SHALL tener camino equivalente visible y operable con teclado, con foco visible y orden lógico. Al abrir una hoja o ventana, el foco SHALL ir a su título o primer control y volver al control de origen al cerrarla; al cerrar menú/bandeja o cancelar un gesto, el foco SHALL volver al disparador. Si una acción elimina, reemplaza o deshabilita la fila de origen, el foco SHALL pasar a un control vecino o al título de la sección y un anuncio vivo SHALL explicar el resultado. Con `prefers-reduced-motion: reduce` o la preferencia `reduceMotion`/`still` de #651, el motor SHALL NOT ejecutar arrastre visual, rebote, escala, animación de hoja/popover ni fantasma; SHALL conservar señales estáticas, texto, foco, Deshacer y confirmación. Los mínimos de 08 (margen 20, objetivos 48, contraste Día/Noche, 200 % sin cortes ni desborde) SHALL cumplirse en las nuevas superficies y en el menú.

#### Scenario: Foco alternativo al desaparecer la fila

- **WHEN** una acción de gesto o menú archiva, elimina o reemplaza la fila enfocada
- **THEN** el foco no se pierde: pasa al control equivalente vecino o al título de la sección y se anuncia el resultado
- **AND** Deshacer está disponible con teclado y devuelve el elemento cuando corresponde.

#### Scenario: Movimiento reducido y texto al 200 %

- **WHEN** el sistema o la preferencia de #651 piden movimiento reducido y la florista usa un gesto o el menú a 360/390/1280 px con texto al 200 %
- **THEN** no hay desplazamiento, rebote, escala ni animación; las acciones, el foco, Deshacer y la confirmación siguen disponibles y ningún texto se corta ni desborda horizontalmente.

### Requirement: Recorridos J1–J3 montados en Edge con Worker local y D1 real aislado según `03-journeys`

El cambio SHALL demostrar J1, J2 y J3 completos con datos ficticios en Edge sobre la app real montada, con Worker real ejecutado localmente y D1 real aislado por suite con las migraciones existentes aplicadas, `HttpTransport`/push/pull reales y verificación de registros tanto en D1 como en el almacén local/IDB de la app tras recargar. La prueba SHALL entrar por la UI montada para todas las operaciones que afirma haber transitado y SHALL NOT mezclar operaciones ficticias presembradas de pedidos, cotizaciones, pagos, archivos o Papeleras con los resultados del recorrido; solo se admite un bootstrap sintético separado de identidad/dispositivo y, si hace falta, un catálogo mínimo cargado por la vía real del Worker, registrado como bootstrap y excluido de los asserts del resultado. Las acciones auxiliares (cancelar, reactivar, archivar, correcciones, otros estados, apagar/vencer enlaces, conflictos) SHALL probarse en suites separadas para no contaminar el camino principal de cada journey.

J1 SHALL seguir `03-journeys`: solicitud con referencia de Instagram, ensayo de las tres entradas de cotización (desde un ramo, por presupuesto y ramo especial), salida compartida sin costos internos ni datos privados, anticipo verificado con forma/fecha/quién lo capturó, organización de materiales/producción, entrega o espera de recolección y cierre con historial en la ficha de la clienta y reporte de temporada. J2 SHALL seguir `03-journeys`: compradora con diseño de referencia, transferencia con fecha y recibo/comprobante con folio, enlace público sin secretos ni datos privados, espera y recolección por otra persona con nombre y folio. J3 SHALL seguir `03-journeys`: origen plataforma explícito, domicilio con referencias, zona, turno y dedicatoria, saldo liquidado antes de que salga el envío cuando la regla lo exige, recepción con nombre, parentesco, fecha y hora, sin fotos ni firmas, confirmación pública de entregado y privacidad de datos. Las suites SHALL incluir red caída, timeout, reintento, conflicto, dos sesiones/contextos, permiso insuficiente, enlace apagado/vencido, móvil, escritorio, Día/Noche, 200 %, teclado, lector y movimiento reducido.

#### Scenario: J1 montado con gestos y escrituras verificadas

- **WHEN** la suite J1 parte de una referencia de Instagram ficticia, ensaya las tres entradas de cotización, comparte sin costos internos, confirma el anticipo y organiza producción en Edge contra el Worker local y D1 aislado
- **THEN** cada escritura confirmada existe en D1 e IDB/almacén local tras recargar, con folio, historial y pagos correctos, y el cierre muestra el historial de la clienta y el reporte de temporada
- **AND** los gestos de Agenda/Cotizaciones solo ejecutan acciones existentes, el saldo se solicita solo donde la comanda vigente/canon lo exige, y ninguna operación de bootstrap se cuenta como resultado transitado.

#### Scenario: J2 montado con transferencia, recibo y enlace público

- **WHEN** la suite J2 cotiza con referencia privada, comparte, acepta, aparta para una fecha, registra transferencia con fecha y recibo, activa el seguimiento y abre el enlace público con folio en un contexto anónimo
- **THEN** el recibo conserva folio, método, fecha y saldo, y el contexto anónimo solo ve datos públicos sin secretos, dinero, costos, teléfonos ni foto privada
- **AND** la recolección por otra persona registra nombre y folio; los cambios de estado se reflejan al refrescar y las operaciones quedan verificadas en D1 e IDB.

#### Scenario: J3 montado con origen plataforma, domicilio y confirmación pública

- **WHEN** la suite J3 captura un pedido con origen `plataforma` explícito, domicilio con referencias, zona, turno y dedicatoria, liquida el saldo antes de salir cuando la regla lo exige, avanza y registra la recepción con nombre, parentesco, fecha y hora
- **THEN** el pedido queda entregado con folio, historial y pagos correctos en D1 e IDB, y la confirmación pública muestra `Entregado` sin datos privados ni fotos o firmas de recepción
- **AND** los fallos de red, reintentos, conflicto y sesión cruzada se prueban en suites auxiliares separadas sin contaminar el camino principal.

#### Scenario: Cierre condicionado a todos los ports

- **WHEN** #648, #651, #653, #654, #655 o #656 no están integrados o sus contratos difieren de los consumidos por #657
- **THEN** los adaptadores dependientes permanecen pendientes con causa visible y J1–J3 no se declaran PASS de cierre
- **AND** las suites tempranas del motor y de contratos pueden ejecutarse en paralelo sin sustituir la cadena montada.
