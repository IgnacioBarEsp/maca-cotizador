# Criterios de aceptación por módulo

- **Estado:** vigentes desde el 13 de noviembre de 2026 (#36, change `define-product-data-model`).
- **Base:** [requisitos](02-requirements.md), [historias de usuario](ux/04-historias-de-usuario.md) HU-01 a HU-18, [decisiones](03-decisions.md) y el [modelo de datos](10-data-model.md).
- **Cómo se usan:** cada change de producto copia a su spec los criterios de su módulo como escenarios WHEN/THEN, y no cierra sin evidencia de cada uno: una prueba automatizada o, si la prueba depende de un dispositivo o de una persona, una prueba manual registrada con fecha, dispositivo y resultado. Un criterio sin evidencia no cuenta como cumplido.
- **Cobertura:** el [mapa de cobertura](12-acceptance-coverage.md) vincula las pruebas con los criterios de esta guía y los escenarios de las specs activas. `npm run acceptance:map:check` verifica el inventario y sus referencias.
- **Datos:** las pruebas usan datos ficticios. Los cinco casos de validación (D-030) usan material privado de MACA, así que corren desde la carpeta privada y solo se versiona su resultado, sin montos: "coincide" o "no coincide" por caso.

## Catálogo y recetas (#40, #41, #42, #43)

| ID | Criterio | Evidencia | Respaldo |
|---|---|---|---|
| CA-CAT-01 | Una usuaria crea, edita, busca (por nombre o sinónimo, sin distinguir acentos) y desactiva materiales, adicionales y modelos. Un nombre repetido se advierte. | Prueba de componente y de almacén | Requisitos de catálogo |
| CA-CAT-02 | Un material con `unitsPerPackage` 10 y paquete de $250.00 da un precio unitario de $25.00; 0.5 paquete cuesta $125.00 y 3 unidades, $75.00. Un paquete de 3 unidades de $100.00 usado 3 veces cuesta exactamente $100.00. | Prueba unitaria del cálculo | D-027, D-044, H2 |
| CA-CAT-03 | Una receta guarda líneas en unidades o en fracción de paquete, con alternativas y nota, y una variante ×2 duplica todas las cantidades. | Prueba unitaria | H4 |
| CA-CAT-04 | Cambiar el precio de un material actualiza el costo de todos los modelos que lo usan, sin editarlos uno por uno. | Prueba de integración | Requisitos de catálogo |
| CA-CAT-05 | Un adicional marcado sin factor suma su propio precio a las referencias. | Prueba unitaria | D-027 |
| CA-CAT-06 | Un material que usa alguna receta no se puede borrar, solo desactivar. | Prueba de almacén | Modelo, sección 4.2 |
| CA-CAT-07 | La importación del listado de insumos normaliza nombres y reporta duplicados y filas inválidas sin perder ninguna. | Prueba con un archivo ficticio | #43, H4 |

## Cotizador (#45, #46, #47, #48, #49, #50, #51, #91, #92)

| ID | Criterio | Evidencia | Respaldo |
|---|---|---|---|
| CA-COT-01 | En «Porcentajes de antes», con un costo de $100.00 y factores ×2.6, ×1.8 y ×1.75, las referencias son $260.00, $180.00 y $175.00. Con precio final $210.00, el factor efectivo es ×2.10 y el motivo es opcional. | Prueba unitaria | HU-02, D-012 |
| CA-COT-02 | Con solo líneas sin factor, el factor efectivo queda vacío. Si el precio final baja del costo sin factor o de la referencia más baja, se ofrece un motivo y se puede guardar y enviar con el campo vacío. | Pruebas unitaria y de integración | [Modelo, sección 4.5](10-data-model.md); [#416](https://github.com/IgnacioBarEsp/maca-cotizador/issues/416) |
| CA-COT-03 | En los cinco casos de validación, el costo y las referencias coinciden al centavo con la hoja. En el caso de diagnóstico, el sistema calcula el costo correcto y la diferencia queda documentada, sin montos. | Prueba con los casos privados; resultado en la evidencia | D-030, #24, #51 |
| CA-COT-04 | Cotizar desde un modelo no exige recapturar la receta, y ajustar cantidades en la cotización no cambia el modelo, salvo que la usuaria la guarde como modelo nuevo. | Prueba de integración | HU-01 |
| CA-COT-05 | Por presupuesto, se listan los modelos y cada uno de sus tamaños cuya referencia normal más baja, sin promociones, es menor o igual al presupuesto, también los que al 100 % quedan por debajo, del más cercano al más lejano y con su último precio cobrado. Se cobra el presupuesto o el 100 %, lo que sea menor, nunca menos que esa referencia. Si ninguno entra, se muestran los 3 más cercanos y el editor abre al 100 % con lo que se pasa. El presupuesto se guarda en la cotización (P-09, #48). | Prueba unitaria y recorrido | HU-04 |
| CA-COT-06 | Un borrador avisa cuando cambia el catálogo, un precio efectivo o la forma de calcular. Al actualizar, recalcula la sugerencia y conserva el importe y motivo escritos. Una cotización enviada mantiene su copia. | Prueba de integración | HU-05, #121 |
| CA-COT-07 | Una cotización desde cero puede guardarse como modelo nuevo, y una cotización acepta ajustes especiales de monto libre, con o sin factor. | Prueba de integración | #48, #49 |
| CA-COT-08 | Una cotización puede usar el precio de temporada de los materiales que lo tienen, y la línea registra que lo usó. | Prueba unitaria | D-027 |
| CA-COT-09 | La imagen de referencia queda en la cotización y pasa al pedido, comprimida a 400 KB como máximo y hasta 3 por cotización; no aparece en lo compartido salvo que se elija. | Prueba de integración y revisión manual | HU-03, D-022 |
| CA-COT-10 | La ficha de cliente se busca por teléfono o nombre y muestra su historial, incluido el de las fichas fusionadas. Dos fichas con el mismo teléfono generan una propuesta de fusión que se puede rechazar, y dos fichas sin teléfono se fusionan a mano. | Prueba de integración y simulador | HU-06, HU-16, D-013 |
| CA-COT-11 | Con costo $200 y base ×2.6, «Forma de calcular» muestra $416 en actualizado y $360 en el cálculo de antes para «Al 80 %». El modo guardado llega al otro teléfono y cada precio conserva su porcentaje y su factor. | Pruebas de interfaz, repositorio y Worker | #121, [E-020](evidence/E-020-prices-and-discounts.md) |
| CA-COT-12 | El mismo ramo ficticio, cotizado en el cálculo de antes, coincide al centavo con la copia recalculada del Excel en costo y referencias de los tres casos. | Comparación directa en la tesis | #121, [E-020](evidence/E-020-prices-and-discounts.md) |

## Nota al cliente (#53, #54, #93)

| ID | Criterio | Evidencia | Respaldo |
|---|---|---|---|
| CA-NOT-01 | Lo compartido de una cotización incluye descripción y precio final, y no incluye costo, factores, referencias, márgenes ni notas internas. | Prueba que revisa el texto generado | HU-14 |
| CA-NOT-02 | Se pueden compartir dos o más opciones del mismo grupo en un solo mensaje. | Prueba unitaria | HU-14 |
| CA-NOT-03 | Se comparte con la función de compartir del dispositivo, o se copia al portapapeles en web, sin enviar mensajes automáticos. | Prueba manual en Android y web | D-016 |
| CA-NOT-04 | El comprobante muestra folio, total, pagos, saldo, fecha, modalidad y estado, sin costos, márgenes ni imagen, salvo que se elija la imagen. | Prueba que revisa el texto generado | HU-12, HU-15 |
| CA-NOT-05 | El comprobante se puede volver a compartir cuando cambia el estado, con el estado nuevo. | Prueba de integración | HU-15 |

## Pedidos (#56, #57, #58, #59, #94)

| ID | Criterio | Evidencia | Respaldo |
|---|---|---|---|
| CA-PED-01 | Una cotización aceptada se convierte en un pedido con folio y con las líneas de la cotización, y una segunda conversión de la misma cotización, aun desde otro dispositivo sin conexión, recibe el pedido existente como conflicto. | Prueba del protocolo y del simulador | D-016, D-035 |
| CA-PED-02 | El folio es único aun sin conexión; un folio repetido tras restaurar un dispositivo se acepta con sufijo y se marca para revisión. | Prueba del protocolo | D-016 |
| CA-PED-03 | En mostrador, una sola acción deja la cotización aceptada y el pedido creado. | Prueba de integración | HU-11 |
| CA-PED-04 | Un pedido de plataforma se crea sin cotización ni anticipo, con su origen y su receta, y aparece en agenda, avisos y resumen de materiales. | Prueba de integración y del protocolo | HU-10, D-017 |
| CA-PED-05 | Los estados siguen las transiciones del modelo; entregado exige la fecha y hora efectivas y, en envíos o cuando recoge otra persona, el nombre de quien recibe (y su parentesco en envíos); cancelado exige el resultado. Una corrección a un estado anterior pide motivo y queda en el historial. | Prueba unitaria | HU-17, D-027, D-028 |
| CA-PED-06 | Cada pago guarda importe, forma, fecha efectiva, fecha de captura y quién lo capturó; el saldo se actualiza al guardar; una corrección se hace con una reversa del mismo importe, y una segunda reversa del mismo pago se rechaza. | Prueba del protocolo | HU-07, D-014 |
| CA-PED-07 | Dos anticipos registrados sin conexión en dispositivos distintos se conservan los dos. | Simulador de convergencia | D-035 |
| CA-PED-08 | Una edición o un pago sobre un pedido borrado en otro dispositivo se rechaza y la usuaria lo ve. | Prueba del protocolo | D-035 |
| CA-PED-09 | La florista encuentra un pedido escribiendo su folio, incluidos los folios con sufijo, para entregarlo a quien lo recoge con nombre y folio. | Prueba de componente | HU-18, D-016 |
| CA-PED-10 | Un pedido registra fecha, turno, modalidad, domicilio y referencias en envíos, y un costo de envío escrito a mano que la zona solo sugiere. | Prueba de integración | #58, D-027 |

## Seguimiento y reglas (#60, #95, #96)

| ID | Criterio | Evidencia | Respaldo |
|---|---|---|---|
| CA-SEG-01 | La agenda muestra hoy, mañana y la semana, con turno, modalidad, domicilio o recolección y saldo de cada pedido. | Prueba de componente | HU-08 |
| CA-SEG-02 | El resumen de materiales suma por material las cantidades de los pedidos en confirmado, en producción o listo del periodo, incluidos los de plataforma. | Prueba unitaria | #60 |
| CA-SEG-03 | Tras cada sincronización se recalculan los avisos locales en móvil, con texto genérico sin datos de clientes; se ve la hora de la última sincronización; en web hay alertas dentro de la app. | Prueba manual en Android y web | HU-08, D-015 |
| CA-SEG-04 | Cada día se ofrece un resumen de los pedidos de la jornada. | Prueba manual en Android | D-015, #96 |
| CA-SEG-05 | Incumplir una regla (anticipo, anticipación, turno, cambio de turno, liquidación antes de enviar o ventana de cancelación) muestra una advertencia y permite continuar solo con un motivo. Los valores se editan en ajustes. | Prueba de integración | HU-09, D-018 |

## Sesión con Mayra y Stephanie (#35, #23, #37)

| ID | Criterio | Evidencia | Respaldo |
|---|---|---|---|
| CA-SES-01 | Con el protocolo de #23, cada florista cronometra con su método actual cinco solicitudes, completadas con casos de práctica si faltan, y registra los tiempos en el formulario como línea base. Desde el 4 de diciembre de 2026 sustituye a la medición en la misma sesión; la tanda con la app es CA-CAP-01. Los extremos son los de D-050. **Cerrado sin completarse el 11 de diciembre de 2026 (D-052):** se canceló el cronometraje y la línea base quedó como la respuesta de una florista, con dos tiempos. | Respuestas del formulario de la línea base | #23, #35 |
| CA-SES-02 | Ellas revisan lo precargado (supuestos de precio, reglas, estados, envío, cancelación y el motivo de descuento), confirman o ajustan todos los plazos de retención (D-029 y D-044) y revisan el alcance con lo que no incluye; cada ajuste queda registrado y el alcance queda congelado. | Minuta de la sesión | D-027, D-043, #37 |

## Calidad, seguridad y despliegue (#62, #64, #65, #66, #97, #43)

| ID | Criterio | Evidencia | Respaldo |
|---|---|---|---|
| CA-CAL-01 | Las acciones esenciales (cotizar, convertir, registrar un pago y cambiar el estado) funcionan sin conexión y se sincronizan al reconectar. | Simulador y prueba manual en Android y web | D-021, D-035 |
| CA-CAL-02 | Con conexión y la app abierta, un cambio aparece en el otro dispositivo en unos 12 segundos; se mide con dos dispositivos, y más de 20 segundos es un defecto. | Prueba manual con dos dispositivos | D-035 |
| CA-CAL-03 | En web hay un aviso permanente mientras existan cambios sin sincronizar. | Prueba de componente | D-021 |
| CA-CAL-04 | Los datos del dispositivo se guardan cifrados (SQLCipher en móvil, IndexedDB cifrado con frase de acceso en web) y viajan solo por HTTPS. | Prueba del almacén y revisión de la configuración | D-020, D-033 |
| CA-CAL-05 | La app pide PIN o biometría, la sesión caduca, y un dispositivo revocado desde la otra cuenta borra sus datos locales al reconectar. | Pruebas negativas del servidor y prueba manual | HU-13, D-020 |
| CA-CAL-06 | Una cuenta fuera de la lista permitida, un token de otro proyecto o uno vencido no vinculan un dispositivo, también contra el despliegue. | Pruebas negativas | D-034, D-041 |
| CA-CAL-07 | Cada registro muestra quién lo capturó y cuándo; los pagos y las entregas muestran además su fecha efectiva. | Prueba de integración | D-014 |
| CA-CAL-08 | El ensayo de respaldo y restauración con dos dispositivos termina sin perder pagos ni revivir borrados, antes de cargar datos reales. | Ensayo registrado | D-036, D-039 |
| CA-CAL-09 | La exportación del negocio desde la app produce un archivo con catálogo, cotizaciones, pedidos y pagos. | Prueba de integración | D-036 |
| CA-CAL-10 | La retención borra los campos personales de la sección 6 del modelo en cada plazo configurado y conserva folio, fechas, montos, receta y origen; un borrado a petición no revive con una fusión. La fusión y la anonimización se prueban también con dos dispositivos. | Prueba unitaria y del protocolo; prueba con dos dispositivos | HU-17, D-019, D-029, D-041 |
| CA-CAL-11 | Los reportes de temporada muestran, para un periodo configurable, el número de pedidos entregados, su monto y los modelos más vendidos. | Prueba unitaria con datos ficticios | #66 |
| CA-CAL-13 | La suite automatizada (dominio, protocolo, servidor y app) corre en el CI de cada PR de producto y está en verde antes de cada merge. | CI | #62 |
| CA-CAL-16 | El catálogo y las recetas reales se cargan con la importación solo en las cuentas de MACA, después del ensayo de restauración. | Registro de la carga, sin montos | #43, D-039 |
| CA-CAL-15 | El despliegue de producción vive en las cuentas de MACA, con costo de USD 0 y su rollback documentado. Antes del piloto se revisan los gates de D-041 que siguen abiertos: la web sin conexión en iPhone, el registro deshabilitado en Firebase y la alineación de 16 KB. | Evidencia del despliegue | D-023, D-037, D-041 |

## Capacitación y medición posterior (#70, #63, #66)

Se verifican en la capacitación, alrededor del 15 de diciembre, así que no forman parte del change de calidad.

| ID | Criterio | Evidencia | Respaldo |
|---|---|---|---|
| CA-CAP-01 | La medición posterior repite el protocolo de #23: tras la entrega de la app y una demostración breve en la capacitación (#70, alrededor del 15 de diciembre), cada florista repite con la app sus mismos cinco casos, en el mismo orden, y registra los tiempos en el mismo formulario. Se compara con la línea base por florista y caso, con los extremos de D-050. **Cancelado el 11 de diciembre de 2026 (D-052):** no hay segunda tanda. La capacitación y la prueba de uso (CA-CAP-02) siguen pendientes. | Respuestas del formulario de la segunda tanda | #23, #66, #70 |
| CA-CAP-02 | En la prueba de usabilidad con tareas reales, en la capacitación, se registran las tareas, los errores y si cada una se completó sin ayuda. | Registro de la prueba | #63, #70 |

## Documentación y entrega (#68, #69, #70, #71, #72)

| ID | Criterio | Evidencia | Respaldo |
|---|---|---|---|
| CA-ENT-01 | Mayra y Stephanie completan sin ayuda, después de la capacitación, una cotización, su conversión a pedido, un pago y la entrega. | Sesión de capacitación registrada | #70 |
| CA-ENT-02 | El manual de usuario cubre cada módulo con capturas de datos ficticios. | Revisión del manual | #68 |
| CA-ENT-03 | Siguiendo solo el manual técnico, una persona que no participó en el desarrollo puede desplegar, respaldar y restaurar el sistema con las cuentas de MACA. | Revisión del manual | #69 |
| CA-ENT-04 | El reporte final sigue el formato del Anexo XXVIII y cita la evidencia del repositorio (E-001 en adelante). | Revisión del reporte | #71 |
| CA-ENT-05 | La carta de terminación y el acta de entrega están firmadas y su escaneo, en la carpeta privada. | Documentos firmados | #72 |
