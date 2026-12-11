# E-007 — Proceso real de MACA incorporado como evidencia y decisiones

- **Estado:** archivado. El change `reconcile-maca-process-evidence` quedó en `openspec/changes/archive/2026-09-30-reconcile-maca-process-evidence/`; la CLI usa la fecha UTC, que en hora local seguía siendo 29 de septiembre. Tiene registrados los hallazgos, el mapa de decisiones, la reestructura del backlog y las revisiones adversariales. Por la decisión D-027 no se envió el Google Form: las preguntas se resolvieron con evidencia y por diseño. Se integró a `main` con el [PR #99](https://github.com/IgnacioBarEsp/maca-cotizador/pull/99) el 30 de septiembre de 2026.
- **Fecha de inicio:** 29 de septiembre de 2026.
- **Issue / Project:** [#90](https://github.com/IgnacioBarEsp/maca-cotizador/issues/90) / [Residencia MACA 2026](https://github.com/users/IgnacioBarEsp/projects/2).
- **Cambio OpenSpec:** `reconcile-maca-process-evidence`.
- **Objetivo y promesa relacionada:** convertir el material de septiembre en hallazgos sanitizados y decisiones trazables antes del ADR #88. Toca todas las promesas internas, en especial cotizador, pedidos y seguimiento.
- **Datos privados:** las fuentes viven en la carpeta privada del repositorio, ignorada por Git y verificada por el validador. Aquí solo hay conclusiones. No hay nombres de clientes o destinatarios, teléfonos, domicilios, mensajes de tarjeta, datos de salud, datos bancarios, montos ni precios por material.

## Fuentes privadas utilizadas

| ID | Fuente (descripción sanitizada) | Fecha | Uso |
|---|---|---|---|
| F1 | Video del proceso de cotización, de unos 6 minutos, grabado sobre la hoja en uso | recibido el 1 sep 2026 (grabado el 31 ago) | Flujo AS-IS, hoja en uso, criterio de precio |
| F2 | Video del apartado, pago, seguimiento y nota, de unos 2.5 minutos | 1 sep 2026 | Flujo de anticipo, confirmación, recolección y nota |
| F3 | Tres audios sobre control y seguimiento, más el audio del 24 de agosto sobre fracciones | 24 ago y 1 sep 2026 | Dolores de control, fracciones, conceptos generales |
| F4 | Transcripciones completas e interpretación escrita por Ignacio | 28 sep 2026 | Base textual; se verificó que cubren toda la duración de cada archivo |
| F5 | Siete capturas del proceso (conversación, fórmulas, respuesta del cliente) | 1 sep 2026 | Confirmación visual de F1 y F2 |
| F6 | Ejemplo de nota de cliente escrita a mano | 28 sep 2026 | Campos que hoy registran por pedido |
| F7 | Capturas del perfil y las historias destacadas de Instagram: políticas, horario y pagos (11 ago); pedidos, envíos, ubicación, asesoría y testimonios (2 sep) | 11 ago y 2 sep 2026 | Reglas publicadas y comportamiento de clientes |
| F8 | Hoja de pedido de la plataforma de pedidos florales a la que MACA está afiliada | 9 sep 2026 | Segundo canal de pedidos |
| F9 | Exportación del libro "COTIZADOR" y listado de flores | 24 ago 2026 | Fórmulas, pestañas y catálogo |
| F10 | 22 fichas técnicas de modelos | 24 ago 2026 | Estructura de recetas |
| F11 | Audios y video sobre el cotizador; el audio más largo dura 4:58 y el video, 2:32 | recibidos el 10 ago 2026 (fecha de grabación desconocida) | Antecedentes de factores y descuentos; citas del capítulo VI de la tesis |
| F12 | Spec privado aprobado: entrevista de 21 preguntas, red team de 13 hallazgos y 33 decisiones | 29 sep 2026 | Decisiones que este change versiona |

**Corrección de fecha de F11 (11 de diciembre de 2026).** Hasta esta fecha F11 se registraba como material de julio de 2026. Era un error. Las capturas de la conversación en la que se recibieron los archivos muestran que llegaron el 10 de agosto de 2026, y las duraciones que muestran coinciden con las de los archivos (4:58 el audio y 2:32 el video). No se sabe cuándo se grabaron, por eso se escribe «recibidos». Se corrigieron este documento, [E-008](E-008-historical-recipe-sanitization.md), el capítulo VI de la tesis y los documentos de UX. No cambian el inicio del levantamiento ni el de la residencia. Las dos citas textuales que usa el capítulo VI se comprobaron contra el audio y el video originales. Ignacio indicó que tiene el permiso de las floristas para citar sus palabras sin identificarlas, y que lo confirmará con ellas por protocolo.

**Método.** El asistente no escucha audio directamente. Se usaron las transcripciones de Ignacio (F4), se comprobó con `ffprobe` que cubren la duración completa de cada archivo y se extrajeron fotogramas de F1 y F2 para verificar lo que aparece en pantalla. Las interpretaciones se marcan como tales.

## Hallazgos

Estados:
- **Confirmado:** lo muestran al menos dos fuentes o una fuente directa sin ambigüedad.
- **Contradictorio:** hay fuentes en conflicto.
- **Pendiente MACA:** requiere su confirmación.
- **Resuelto sin MACA (D-027):** se decidió con evidencia o por diseño, como supuesto reversible, y se revisa con ellas en la prueba del prototipo (#35).

### H1. Flujo AS-IS de cotización y pedido — Confirmado (F1, F2, F5, F7)

1. El cliente escribe, casi siempre por Instagram, y recibe un saludo automático con el horario y la indicación de agendar por WhatsApp.
2. Envía una imagen del diseño que quiere. Puede ser de MACA, de otra florería o una idea propia.
3. Ellas identifican la receta (conocida en sus modelos, estimada en los demás), la capturan en la hoja, ven el costo y los precios de referencia y deciden el precio final. A veces lo discuten entre las dos.
4. Responden con el precio y una descripción breve. En el caso observado enviaron dos opciones y el cliente eligió una.
5. El cliente pide apartar para una fecha. Ellas le envían la publicación "¿Cómo comprar?" (9 diapositivas).
6. El cliente paga el anticipo por transferencia o depósito, o en efectivo en la tienda. El efectivo lo recibe otra persona de la tienda por las tardes y les avisa. Ellas verifican el pago en el banco, confirman de recibido y preguntan si será recolección o envío (el envío tiene costo según la zona).
7. El día previo acuerdan la hora de recolección.
8. La nota a mano se hace solo a veces. Cuando se hace, a veces se fotografía para el cliente y se pega en el pizarrón de producción; lo demás queda en la memoria. Escribirla a mano da pereza y, cuando cotizan desde casa, no tienen las hojas de nota a la mano; prefieren algo digital (F2).
9. El saldo se liquida al recoger o antes de enviar.

### H2. Semántica de precios — Confirmado; puntos abiertos resueltos sin MACA (F1, F5, F9, F11)

- **Las etiquetas "80 %", "100 %" y "75 %" son margen sobre el costo.** Los multiplicadores son ×1.8, ×2.6 y ×1.75. El "100 %" originalmente era ×2.0 (F1). En el material recibido el 10 de agosto lo describieron como "unos 2.5 puntos" (F11) y la hoja actual usa ×2.6, sin que la etiqueta se renombrara. **Resuelto sin MACA (D-027):** la captura de la fórmula en su hoja en vivo muestra ×2.6 (F5), igual que el libro exportado (F9). El ×2.5 no cambia el diseño, porque los factores son editables.
- **Práctica.** Casi siempre parten de la referencia base. En el material recibido el 10 de agosto (F11) describieron las dos más bajas como descuento para clientes recurrentes; en septiembre, como opción para ramos sencillos o semanas de flor barata. La industria les recomienda ×3.5 y no lo usan.
- **El precio final lo deciden ellas.** En el caso observado en F1, el precio cobrado equivalió a **≈×2.16** del costo, entre las referencias ×1.8 y ×2.6. Los montos se conservan solo en la fuente privada.
- **Política de catálogo.** Mantienen altos los precios de flor a propósito y no los actualizan en cada compra, para no perder dinero si la flor sube. Solo los suben en temporada alta.
- **Cantidades.** Lo que se compra por paquete variable (follaje, surtido y algunas flores) se captura como fracción del paquete (0.3, 0.5); lo demás, por pieza.
- **Redondeo — resuelto sin MACA (D-027):** el precio final lo escribe la usuaria, así que el redondeo no afecta el cálculo. Su hoja tampoco redondea.

### H3. Hallazgos de la hoja de cálculo — Confirmado (F9, F1)

- **Herramienta.** Es un Google Sheets usado desde una tablet, con tres pestañas; la pestaña del cotizador está protegida. Lo recibido es una exportación.
- **La pestaña `CALCULO PRECIO` parece histórica** (todas sus cantidades en cero). Usa otro esquema: flores ×3 e insumos ×2 más 16 % de IVA, con otros precios. Su subtotal de insumos omite tres filas (coronas y topping). **Resuelto sin MACA (D-027):** se trata como histórica. Su esquema con IVA no se implementa porque la facturación está fuera de alcance.
- **La pestaña de copia del cotizador** usa ×2.5 para el "100 %". Una de sus filas toma el precio unitario de otro insumo y le faltan filas. Parece una copia vieja o la hoja de la segunda opción. Por esa fila, su cotización es un caso de diagnóstico y no de validación al centavo (D-030).
- **En la pestaña del cotizador:**
  - un insumo calcula su precio unitario multiplicando en lugar de dividir; no se nota porque su paquete trae una pieza;
  - la columna de temporada "14 de febrero" no la usa ninguna fórmula y tiene valores inconsistentes. **Resuelto por diseño (D-027):** cada material tiene un precio de temporada opcional que ellas llenan, y los valores de esa columna no se migran;
  - no hay redondeo ni mano de obra, y el envío se suma aparte.

### H4. Recetas — Confirmado (F10, F9, F11)

- **Estructura.** 22 fichas, cada una con receta floral, técnica, empapelado y tiempo.
- **Unidades.** Tallo, paquete, fracción de paquete, varita, manojo, pliego de papel, cuadro de pellón y metro de listón.
- **Variantes y alternativas.** Hay alternativas entre flores y notas de color, y una versión "jumbo" que duplica flores e insumos.
- **Datos incompletos.**
  - Solo una ficha tiene tiempos.
  - Hay insumos de receta que no aparecen en el cotizador.
  - Un modelo mencionado en F11 no tiene ficha.
- **Listado de flores.** Clasifica flores, surtidos, eucaliptos e insumos, con variantes de escritura entre fuentes.

### H5. Datos que hoy registran por pedido — Confirmado (F6, F2)

La nota a mano incluye:
- nombre, teléfono y medio de contacto (WhatsApp, Facebook, Instagram, visita, otro);
- descripción del ramo con su costo, y el envío con su costo;
- total, anticipo y restante, cada uno en efectivo o transferencia;
- mensaje;
- estatus (pagado, entregado);
- recolección o envío, horario, domicilio y referencias;
- medio de entrega (taxi, repartidor, otro), costo de entrega y quién recibe.

En el ejemplo, el anticipo superó el 50 %.

### H6. Políticas publicadas — Confirmado, con puntos Contradictorio (F7)

- **Anticipo y anticipación:** anticipo de 50 % para agendar y pedido con al menos 48 h (en otra publicación, "2 días").
- **Liquidación:** en recolección, al recoger; en envío, antes de salir. Nunca contra entrega. En envíos la liquidación es por transferencia o depósito; el efectivo, solo en tienda y antes del turno.
- **Envíos:**
  - a Zamora y zona centro de Jacona, con costo según la zona;
  - dos turnos sin hora exacta, y los lunes desde las 12:30;
  - sin entregas en domingo ni días festivos, salvo fechas especiales;
  - el turno no se cambia la noche previa ni el mismo día;
  - el repartidor espera 10 minutos;
  - un reenvío se paga de nuevo;
  - la entrega se confirma con evidencia.
- **Recolección:** se guarda 1 h; se reagenda avisando con 3 h. Un tercero puede recoger con **nombre completo y número de pedido**, que hoy no existe.
- **Reclamos:** 15 minutos en envíos, o al momento en tienda. Solo reclama el cliente, no el destinatario de una sorpresa.
- **Cancelación:** con al menos 48 h. El anticipo no se reembolsa. Con pago completo se ofrece crédito de 80 % (válido 3 meses y fuera de temporadas altas) o reembolso de 50 %.
- **No son error:** la variación natural de la flor, la sustitución por una similar con aviso al cliente, ni la variación de papel dentro de la misma gama.
- **Pagos:** efectivo en tienda, transferencia, depósito y tarjeta con terminal.
- **Contradictorio:**
  - el turno 1 inicia a las 11:00 en una publicación y a las 11:30 en otra;
  - una publicación dice "no hay reembolsos bajo ninguna circunstancia" y otra ofrece reembolso de 50 %;
  - los horarios no coinciden entre publicaciones. La publicación de horario marca atención de 10:30 a 18:00, sin cotizar ni agendar fuera de ese horario; la de ubicación marca la tienda abierta hasta más tarde; y el saludo automático menciona otros días y horarios.
- **Resuelto por diseño (D-027):**
  - Turnos y regla de los lunes: son ajustes precargados y editables. El turno 1 se precarga con "¿Cómo comprar?", la publicación que envían al apartar.
  - Horarios: las 18:00 parecen ser el horario para cotizar y agendar, y el cierre posterior el de la tienda (interpretación). El sistema no depende de ese horario.
  - Reembolsos: el sistema no reembolsa; al cancelar registra el resultado.

### H7. Canales, actores y clientes — Confirmado (F2, F7, F8, F11)

- **Canales de pedido:** Instagram, WhatsApp, Facebook, visita a tienda y la plataforma de afiliación.
- **Pedidos de plataforma:** llegan con receta propia, bloque de entrega, tarjeta de mensaje y una lista de verificación antes de salir a ruta (incluye nombre, firma y parentesco de quien recibe).
- **Persona de tienda:** otra persona recibe efectivo y entrega recolecciones, sin usar ningún sistema.
- **Adicionales:** venden regalos de otras marcas y ofrecen asesoría sin costo para armar el ramo.
- **Fidelidad:** en Instagram declaran "guardamos historial de sus compras para regalos o descuentos".
- **Testimonios:** muestran clientes recurrentes, algunos que dicen que volverán a comprar, y envíos encargados desde otra ciudad. No se copian sus textos.

### H8. Dolores observados — Confirmado (F3, F4)

- Ya se les olvidó un pedido. Se dieron cuenta porque el cliente escribió para preguntar; lo resolvieron a tiempo y el cliente no lo notó (F3).
- No tienen recordatorios.
- Confunden qué domicilio corresponde a cada pedido.
- No siempre mandan comprobante.
- Todo se lleva de memoria o en notas sueltas.
- Hay clientes que preguntan una y otra vez por su pago y su pedido, y ellas no pueden responder mientras producen. A quien la pide le envían su nota, porque recibirla lo tranquiliza (F3).
- En el material recibido el 10 de agosto ya describían al cliente que insiste en recibir la cotización mientras ellas están ocupadas; cotizar a mano les lleva tiempo y les resulta tedioso (F11; citas textuales en el capítulo VI de la tesis).
- Les gustaría que el cliente viera el estado de su pedido. El deck no lo prometía: lo condicionado era el catálogo público.

### H9. Privacidad — Confirmado (F1–F12)

- **No hay aviso de privacidad** en ninguna de las fuentes.
- **Datos personales que el sistema guardaría:** nombres, teléfonos, domicilios, mensajes de tarjeta y datos de destinatarios.
- **Datos sensibles en las fuentes:** una fuente describe una condición de salud de una clienta. No se reproduce en ningún artefacto versionado.

### Correcciones a la interpretación escrita (F4)

- Donde las notas dicen "3.5 %", "2.6 %", "1.8 %" y "1.75 %" se trata de **multiplicadores**, no de porcentajes.
- Donde dice "75 %, 85 % y 100 %" debe decir 80 %.
- El "precio al 80 %" no es el 80 % del precio al 100 %: ×1.8 queda 30.8 % debajo de ×2.6.

## Decisiones derivadas

Las decisiones completas viven en [03-decisions](../03-decisions.md). El detalle de la entrevista y el red team se conserva en el spec privado (F12).

| Decisión | Resumen | Hallazgos |
|---|---|---|
| D-012 | Precio con referencias por factores editables y precio final humano con factor efectivo y motivo; la validación reproduce costo y referencias; snapshot con aviso; presupuesto por rango de referencias | H2, H3 |
| D-013 | Ficha mínima de cliente (sustituye D-004), con límites, fusión por teléfono y descuento manual con motivo | H7 |
| D-014 | D-003 se mantiene; auditoría de captura y fecha efectiva | H1, H7 |
| D-015 | Agenda Hoy/Mañana/Semana con avisos locales; la agenda es la fuente de verdad | H8 |
| D-016 | Folio de dispositivo más consecutivo y comprobante compartible; enlace público condicionado | H6, H8 |
| D-017 | Pedidos de canal externo capturados a mano; venta de mostrador en un paso | H7 |
| D-018 | Reglas operativas como avisos configurables con motivo | H6 |
| D-019 | Privacidad y retención; sin datos reales hasta que MACA defina plazos | H9 |
| D-020 | Seguridad del dispositivo: bloqueo, sesión con caducidad y revocación | H9 |
| D-021 | Web sin conexión acotada, con aviso de pendientes | Red team (F12) |
| D-022 | Imagen de referencia interna, comprimida y limitada | H1 |
| D-023 | Cuentas y costos a nombre de MACA después de la residencia | Red team (F12) |
| D-024 | Se mantienen todas las promesas y el riesgo de calendario queda aceptado | F12 |
| D-025 | Gobierno del backlog y validación con MACA; la validación por Google Form quedó sustituida por D-027 | F12 |
| D-026 | Protección de fuentes privadas dentro del repositorio | F1–F12 |
| D-027 | Preguntas mínimas: cada duda se resuelve con evidencia o por diseño, sin Google Form ni acceso al Sheet | F1–F11 |
| D-028 | Evidencia de entrega: nombre, parentesco, fecha y hora, sin fotos ni firmas | H6, H7 |
| D-029 | Plazos de retención propuestos, 24 meses y 30 días, que MACA confirma en la capacitación | H6, H7, H9 |
| D-030 | Validación del cálculo con cinco casos al centavo (la cotización del video, la cargada en el libro y tres armadas con fichas) y un caso de diagnóstico (la pestaña copia) | H2, H3, H4 |

## Resolución de las preguntas sin MACA

El 29 de septiembre de 2026, Ignacio pidió resolver con el material existente todo lo posible antes de preguntar a MACA (D-027). Cada tema que iba en el Google Form, y cada pendiente que dependía de MACA, quedó así:

De las 20 preguntas del Form, 17 se resolvieron sin MACA. Las dos de retención (15 y 16) se convierten en una sola confirmación en la capacitación, y el acuerdo con el alcance (19) se muestra en la prueba del prototipo.

| Tema | Resolución | Base | Issues |
|---|---|---|---|
| Factor del "100 %" | ×2.6 es el vigente; los factores son editables | F5, F9 | #25, #46 |
| Pestaña copia con ×2.5 | Sin impacto: los factores son editables y el sistema permite mandar varias opciones al mismo cliente | H1, H3 | #25 |
| Pestaña `CALCULO PRECIO` | Se trata como histórica. Su esquema con IVA no se implementa porque la facturación está fuera de alcance | H3 | #25 |
| Redondeo | No se redondea, igual que su hoja; la usuaria escribe el precio final | H2, H3, D-012 | #46 |
| Mano de obra y merma | No se agregan, igual que su hoja; las absorben el precio final y el ajuste especial | H3 | #26, #46, #48 |
| Fracciones y compra suelta o por paquete | Cada material tiene su unidad de compra (pieza o paquete con piezas) y la cantidad admite decimales | H2, H4, F9 | #26, #41 |
| Persona autorizada para cambiar precios | Las dos usuarias, con las mismas capacidades | D-003, D-014 | #26 |
| Adicionales | Cada artículo indica si se multiplica por el factor; lo marcan al cargar el catálogo | H7 | #26, #40 |
| Columna "14 de febrero" | Precio de temporada opcional por material, que ellas llenan. Los valores de la columna no se migran | H3 | #26, #40 |
| Estados del pedido | Pendiente de anticipo, confirmado, en producción, listo (para recoger o en espera de envío), en camino (solo envíos), entregado y cancelado. Usan las palabras que ellas mencionan en sus audios | H1, F2, F3 | #27, #57 |
| Horario y turnos | Ajustes precargados y editables | H6 | #27, #58, #95 |
| Zonas y costos de envío | El costo se escribe en cada pedido, como hoy; la tabla de zonas es opcional | H6 | #26, #58 |
| Reembolsos y cancelación | El sistema no reembolsa. Al cancelar se registra el resultado (crédito, reembolso o ninguno) con una nota | H6, D-013 | #27, #57, #59 |
| Evidencia de entrega | Nombre, parentesco, fecha y hora; sin fotos ni firmas. El nombre y el parentesco de quien recibe se anonimizan con los del destinatario | D-028, D-029 | #57, #58, #97 |
| Volumen de pedidos de la plataforma | No hace falta: la captura manual sirve con cualquier volumen | D-017 | #94 |
| Dispositivo para cotizar | Tablet y celular; la app es universal | H3, F1 | #34, #88 |
| Acceso de solo lectura al Sheet | No se pide; ver la sección siguiente | F1, F9 | #21 |
| Cinco cotizaciones de validación | Cinco casos al centavo: la cotización del video (única con precio cobrado), la cargada en la pestaña principal del libro (que sea una venta real es un supuesto) y tres armadas con fichas. La pestaña copia es un caso de diagnóstico por su fila defectuosa | D-030, F1, F5, F9 | #24, #51 |
| Acuerdo con el alcance | Se muestra en la prueba del prototipo | D-027 | #35 |
| Modelo sin ficha y tiempos de armado | El tiempo es un campo opcional y el modelo se carga con el catálogo | H4 | #42, #43 |
| Línea base de tiempos | Se mide en la misma sesión que la prueba del prototipo, sin preguntas. La medición posterior usa el mismo protocolo, para que la comparación sea válida | D-027 | #23, #35, #63, #66 |
| Aviso de privacidad | No hay aviso en las fuentes. La recomendación escrita de D-019 se entrega en la capacitación, sin pedir respuesta | H9 | #70, #97 |
| **Plazos de retención** | **Lo único que decide MACA.** Propuesta en D-029, que confirman en la capacitación | D-019, D-029 | #70, #97 |

Todo lo "resuelto sin MACA" es un supuesto reversible: si en la prueba del prototipo o en la capacitación algo no corresponde, se corrige en los ajustes o con una decisión nueva.

## Validación con MACA (D-027)

- **Decisión de Ignacio (29 de septiembre de 2026):** no se envía el Google Form ni se pide acceso al Sheet. Según Ignacio, MACA confía en que él resuelva y proponga lo óptimo; solo se le pregunta lo que únicamente ella puede decidir.
- **Texto preparado:** el Form de la tarea 6.1 queda como antecedente en `openspec/changes/archive/2026-09-30-reconcile-maca-process-evidence/maca-form-draft.md`, que se archiva con el change.
- **Por qué no se pide el Sheet:**
  - El libro exportado coincide en filas y fórmulas con la hoja en vivo que se ve en el video del 31 de agosto (F1, F9). Trae todas las fórmulas y dos cotizaciones cargadas; los precios de la hoja en vivo no se ven en el video.
  - La hoja no guarda historial: cada cotización se escribe sobre la anterior.
  - Con acceso de solo lectura no se ve el historial de versiones.
- **Lo que queda con MACA:**
  - En la capacitación (#70) confirman los plazos de D-029 antes de cargar datos reales, y reciben la recomendación escrita sobre el aviso de privacidad (D-019), que no requiere respuesta.
  - En la prueba del prototipo (#35) revisan lo precargado:
    - los supuestos de precio: ×2.6 vigente, sin redondeo, mano de obra ni merma, adicionales con opción de factor y temporada opcional;
    - los estados del pedido;
    - turnos y reglas, envío cobrado por pedido y resultado al cancelar;
    - el alcance, con su lista de lo que no incluye;
    - qué acciones necesitan hacer sin conexión (gate 2 del discovery).
- **Riesgo declarado:** el ADR #88 (16 de octubre) decide antes de la prueba del prototipo (30 de octubre). Para el gate 2 se toma el supuesto más exigente: todas las acciones esenciales sin conexión (D-002). Así, la revisión en #35 solo puede relajarlo, no invalidar la arquitectura.
- **Ajustes en GitHub (tarea 6.3, 29 de septiembre de 2026):** Ignacio aprobó la lista exacta de la sección H del plan de backlog. Se ejecutaron 27 operaciones con `gh`, todas correctas:
  - #21 se cerró como *not planned* y su hora pasó a #24;
  - #25, #26 y #27 se cerraron como completados, resueltos sin MACA, cada uno con su resolución en un comentario;
  - #24 y #51 se reescribieron sin la etiqueta `maca`, y #24 y #46 dejaron de estar bloqueados;
  - ocho issues recibieron una actualización en su sección Enriquecida.
- **Verificación de los ajustes:**
  - La Historia Original quedó intacta en los 11 issues editados, comparada con un snapshot privado tomado antes de ejecutar.
  - Títulos, etiquetas, estados y campos del Project coinciden con la lista.
  - Las tareas hoja suman 500 h y las épicas 0 h, con las mismas sumas por fase.
  - El ensayo de rollback en dry-run, sin mutaciones, enumera lo mismo que se ejecutó: 11 cuerpos, 2 títulos, 2 etiquetas, 4 reaperturas, 6 estados, 2 valores de horas y 2 fechas.
  - El registro quedó en un [comentario de #90](https://github.com/IgnacioBarEsp/maca-cotizador/issues/90#issuecomment-5902171714).

## Protección de fuentes privadas

- **Regla de ignorado:** `.gitignore` incluye la carpeta de fuentes de MACA. Como `.gitignore` pertenece al proyecto, su hash quedó registrado en `.project-constructor/state.json` con `project-os sync`; `sync --check` vuelve a `IN_SYNC`.
- **Validador:** `scripts/check-residency-state.mjs` verifica con `git check-ignore --no-index` y `git ls-files` que las tres carpetas privadas designadas estén ignoradas y sin archivos rastreados. Funciona aunque las carpetas no existan.
- **Pruebas:** `npm run residency:state:test` da 16/16. Cinco casos son nuevos:
  - regla presente: pasa;
  - regla ausente: falla;
  - archivo forzado con `git add --force`: falla;
  - archivo forzado con otra combinación de mayúsculas en la ruta: falla;
  - raíz sin Git: falla, sin declarar un éxito.
- **Aislamiento de las pruebas:** los repositorios de prueba no leen la configuración global de Git y las carpetas temporales se borran al terminar.
- **Resultado en el repositorio:** `PASS private-sources: 3 carpetas privadas ignoradas y sin archivos rastreados`.

## Entregables UX

Se registran en [docs/residencia/ux](../ux/README.md):
- protopersonas: la primaria y los arquetipos de clientes;
- mapas de empatía;
- journeys;
- historias de usuario.

## Reestructura del backlog

- **Plan versionado:** `openspec/changes/archive/2026-09-30-reconcile-maca-process-evidence/backlog-restructure.md`.
- **Aprobación de Ignacio:** otorgada el 29 de septiembre de 2026 para la lista completa A–F, incluidas las fechas objetivo (tarea 5.2).
- **Ejecución (29 de septiembre de 2026):** 158 operaciones con `gh`, todas correctas.
  - #9 se cerró como *not planned* con comentario y quedó Archivado.
  - Se reescribieron 34 issues y 9 épicas conservando su Historia Original; la verificación contra el snapshot dio 43/43.
  - Se crearon **#91** (ficha mínima de cliente), **#92** (imagen de referencia), **#93** (folio y comprobante), **#94** (pedidos de canal externo), **#95** (reglas operativas), **#96** (avisos locales), **#97** (retención y borrado) y **#98** (posibilidad condicionada: enlace de seguimiento).
  - Se redistribuyeron 46 horas. Se enviaron 43 actualizaciones de fecha objetivo y 42 cambiaron el valor; la de #70 ya tenía la fecha nueva.
  - #22, #29 y #30 se cierran como completados al integrarse el change.
- **Verificación:** con `gh project item-list`, las tareas hoja suman **500 h** y las 10 épicas **0 h**. Por fase: 32 / 36 / 47 / 77 / 102 / 30 / 64 / 64 / 48 y 0 en trabajo futuro.
- **Rollback:** antes de ejecutar se guardó un snapshot completo de issues y campos del Project en la carpeta privada; GitHub conserva además el historial de ediciones de los cuerpos.
- **Ensayo de rollback en dry-run**, sin mutaciones: un script compara el snapshot con el estado actual y enumera lo que revertiría. El resultado coincide con lo ejecutado:
  - 43 cuerpos por restaurar;
  - #9 por reabrir;
  - 4 estados (#9, #21, #27 y #46);
  - 12 valores de horas;
  - 42 fechas objetivo (la de #70 no cambió);
  - #91 a #98 por cerrar como *not planned*.
- **Aprobación:** Ignacio aprobó la lista completa A–F en esta sesión de trabajo antes de la ejecución: primero la eligió en una pregunta de aprobación y después la confirmó por escrito ("apruebo A-F Completo"). La ejecución ocurrió después, el mismo 29 de septiembre de 2026. La aprobación y su resultado quedaron también en un [comentario de #90](https://github.com/IgnacioBarEsp/maca-cotizador/issues/90#issuecomment-5893956172).
- **Decisiones posteriores de Ignacio (29 de septiembre de 2026):**
  - #91 a #97 llevan el milestone de los demás issues de su fase: #91, #92 y #93 → M5; #94, #95 y #96 → M6; #97 → M7. Se verificó con `gh issue view`.
  - #98 queda sin milestone, igual que las otras posibilidades condicionadas (#74 y #75).
  - La hora estimada de #18 se deja como está.

## QA, revisión adversarial y horas reales

### Validaciones del perfil activo (tarea 7.2, 29 de septiembre de 2026)

| Validación | Comando | Resultado |
|---|---|---|
| OpenSpec estricto | `npm run openspec:validate` | PASS: 6 passed, 0 failed |
| Pruebas del validador de residencia | `npm run residency:state:test` | PASS: 16/16 (5 nuevas) |
| Revisión de guías y fuentes privadas | `npm run residency:state:check` | PASS `residency-state-review` y PASS `private-sources` |
| Constructor: sync, OPSX y deuda | `npm run project-os:check` | `IN_SYNC`; OPSX 21 PASS y 0 FAIL; deuda PASS |
| Doctor | `npm run project-os:doctor:json` | 14 PASS, 0 FAIL, 13 SKIP (perfiles inactivos) y 2 WARN esperados: árbol de trabajo con el change en curso, y el doctor no sincroniza GitHub |
| Idempotencia en segunda ejecución | `npm run project-os:bootstrap` | `IN_SYNC`, mutación no, `state=stable` |
| Enlaces relativos y dos saltos | Comprobador Markdown de solo lectura | 0 enlaces rotos. El README raíz lleva al índice de residencia, y este a E-007, las promesas y la UX |

Tras las correcciones de la revisión adversarial, las validaciones se repiten y su resultado final queda en `readiness.json`.

**Ensayo del gate de archivo (29 de septiembre de 2026).** Antes de pedir el envío del Form se ejecutó `sdd:ready:archive --run-local` para descubrir faltantes. La primera ejecución dio 14 PASS y 4 FAIL:

| FAIL | Clasificación | Resolución |
|---|---|---|
| `change.specs` | Defecto del change: el delta de `residency-document-maintenance` copiaba "MUST" del requisito original y el gate exige "SHALL". | Se cambió a "SHALL", con la misma fuerza normativa. OpenSpec estricto sigue pasando. |
| `readiness.placeholders` | Falso positivo: la palabra "todo" del texto del rollback coincide con el patrón `TODO`. | Se reescribió la frase. |
| `change.tasks` | Defecto del plan: la tarea de commits, PR, CI y merge no puede tener evidencia antes del archivo. | Pasó a la sección 8, fuera del gate, como en el change anterior. |
| `readiness.evidence` | Esperado: falta el envío del Form (`maca-form-sent`). | Depende de la tarea 6.2. |

La segunda ejecución dio **16 PASS y 2 FAIL esperados**: la evidencia `maca-form-sent` y las tareas 6.2 y 7.5. La 7.5 se marca al ejecutar el archivo.

**Después de D-027.** La evidencia `maca-form-sent` se sustituyó por dos evidencias verificadas: `maca-questions-resolved` y `d027-backlog-adjustments`. La revisión adversarial se reabrió para verificar el cambio de rumbo. La tercera ejecución dio **16 PASS y 2 FAIL esperados**: la tarea 7.5 y la revisión adversarial de D-027, que estaba en curso.

**Gate final y archivo.** Con la revisión adversarial aprobada y la tarea 7.5 marcada, `sdd:ready:archive --run-local` dio **18 PASS y 0 FAIL**. El change se archivó con la CLI local de OpenSpec, que actualizó las specs principales:
- `maca-process-reconciliation`, nueva, con 5 requisitos;
- `residency-document-maintenance` y `residency-source-of-truth`, con 1 requisito modificado cada una.

La CLI emitió un aviso que no bloquea: la sección "Why" del proposal supera los 1000 caracteres. Es de forma y se acepta tal cual, porque el texto ya pasó la revisión. Después del movimiento, los 8 enlaces relativos del change archivado se ajustaron a la nueva profundidad, como en el change anterior.

### Búsqueda dirigida de datos privados (tarea 7.3)

La primera búsqueda cubrió patrones de teléfono (excluyendo hashes hexadecimales), montos con signo de pesos, los términos de salud de la lista privada y los nombres propios que aparecen en las fuentes privadas. No encontró coincidencias.

**Corrección de la herramienta (29 de septiembre de 2026).** Un control negativo mostró que el patrón de teléfono solo reconocía diez dígitos agrupados 3-3-4. No detectaba números con prefijo de país ni con el formato 2-4-4. Por eso la búsqueda se repitió con un escáner ampliado, que antes de usarse pasó 17 controles positivos y negativos. Busca:
- secuencias de 10 a 13 dígitos con separadores;
- montos con signo de pesos, "pesos" o "MXN";
- correos y códigos postales;
- los términos de salud de la lista privada;
- los nombres de las fuentes privadas.

**Resultado final: 0 coincidencias** en:
- los 37 archivos versionables del change (incluida la copia de la evaluación de deuda), `.gitignore` y `.project-constructor/state.json`;
- las 10 carpetas `.agents/skills/*`, ajenas al change y revisadas por precaución;
- los 53 issues tocados: títulos, cuerpos y comentarios.

El escáner vive fuera del repositorio porque su lista de términos proviene de las fuentes privadas.

### Revisión adversarial independiente (tarea 7.4)

Un agente con contexto limpio revisó el change en solo lectura, con el checklist de `docs/engineering/SDD_WORKFLOW.md`. El resultado fue **0 Blockers, 4 Majors, 10 Minors y 3 Questions**. La resolución de cada uno está en la tabla siguiente.

### Resolución de la revisión adversarial

| ID | Severidad | Hallazgo | Resolución |
|---|---|---|---|
| M1 | Major | Tareas 7.2 y 7.3 marcadas sin evidencia registrada. | La evidencia quedó en esta nota (tablas de validaciones y de búsqueda de datos privados); `readiness.json` recoge los resultados finales. |
| M2 | Major | "Último precio cobrado" y "evidencia de entrega" aparecían sin decisión. | El último precio cobrado venía del red team aprobado y se versionó en D-012, promesas y requisitos. La evidencia de entrega pasó a decisión pendiente (decisiones, punto 8) y se pregunta a MACA; HU-17 y J3 ya no la dan por hecha. |
| M3 | Major | El resumen de alcance del Form estaba incompleto y sin exclusiones. | Se alineó con el registro de promesas, se agregó un bloque "No incluye" y los mensajes automáticos a clientes pasaron al fuera de alcance. |
| M4 | Major | El Form no preguntaba por mano de obra y merma ni por el horario completo. | Se agregaron las preguntas 5 y 9, y la 12 sobre evidencia de entrega. |
| m1 | Minor | El validador no detectaba archivos rastreados con otra combinación de mayúsculas, y la CI no ejecuta la validación. | Se usa `:(icase)` en `git ls-files`. Una prueba nueva falló antes de la corrección y pasa después (16/16). Las pruebas se aislaron de la configuración global de Git. La ausencia en CI es previa y queda como límite conocido. |
| m2 | Minor | El rollback no cubría los campos del Project. | Restauración desde el snapshot documentada y ensayada en dry-run. |
| m3 | Minor | Trazabilidad incompleta. | Se ampliaron H7 y H8. C3 ya no copia testimonios. Se agregó una nota de interpretación a la columna de emociones. Las decisiones del red team citan F12. D-013 incluye la fusión manual por nombre y D-020 el cifrado en tránsito. |
| m4 | Minor | Hallazgos marcados como confirmados sin estarlo, y fecha errónea en F7. | El horario pasó a Contradictorio y ×2.5 a Pendiente. F7 lleva las fechas 11 ago y 2 sep; la historia se corrigió. |
| m5 | Minor | Contradicción sobre si MACA bloquea el ADR, y listas incompletas. | La tabla de pendientes separa "bloquea" de "alimenta". Se completaron README y proposal. |
| m6 | Minor | La razón de D-004 se había reescrito y no enlazaba a D-013. | Texto original restaurado y enlazado a D-013. |
| m7 | Minor | Texto de verificación impreciso, sección F marcada como opcional y milestones faltantes. | Texto corregido y sección F marcada como aprobada y ejecutada. Como la hora de #18 y los milestones de #91 a #97 no estaban en la lista aprobada, se preguntaron a Ignacio. Decidió asignar a #91–#97 el milestone de su fase (hecho y verificado) y dejar #18 como está. |
| m8 | Minor | La UX quedaba a tres saltos del README raíz. | El índice de residencia enlaza directamente los cuatro documentos. |
| m9 | Minor | Diez carpetas no rastreadas, ajenas al change. | Son copias de comandos y skills en `.agents/skills/*`, generadas por una herramienta externa el 29 de septiembre a las 07:52. No se borran ni se incluyen en el change; los commits usan rutas explícitas. |
| m10 | Minor | Ambigüedad sobre si el envío del Form bloquea el cierre. | Se aclaró el proposal: el envío sí es parte del change y las respuestas no. `readiness.json` incluye la evidencia del envío. |
| Q1 | Question | ¿Los mecanismos técnicos de las decisiones son firmes o revisables? | 03-decisions aclara que el ADR puede proponer revisarlos con una decisión nueva. |
| Q2 | Question | La aprobación quedó registrada después de ejecutar. | La aprobación se dio antes de ejecutar y quedó registrada con su contexto. Por decisión de Ignacio, también quedó en un [comentario de #90](https://github.com/IgnacioBarEsp/maca-cotizador/issues/90#issuecomment-5893956172). |
| Q3 | Question | El presupuesto de deuda está en 4/5. | Se corrigieron los Minors en lugar de registrarlos como deuda; no se agrega deuda nueva. |

### Re-verificación de las correcciones

El mismo revisor independiente re-verificó las correcciones. Confirmó resueltos M1 a M4 y encontró **1 Major y 6 Minors nuevos**, todos corregidos antes de cualquier commit:

| ID | Severidad | Hallazgo | Resolución |
|---|---|---|---|
| N1 | Major | La descripción de la búsqueda de datos privados nombraba literalmente un término de salud de las fuentes. | Se sustituyó por "términos de salud de la lista privada". Una búsqueda en los archivos versionables confirma que el término ya no aparece. Nada se había publicado: no había commits y el término no estaba en ningún issue. |
| N2 | Minor | Cifras desactualizadas: 15/15 pruebas y 43 fechas. | Ahora dice 16/16 con cinco casos nuevos, y 43 actualizaciones de fecha de las que 42 cambiaron el valor. |
| N3 | Minor | Faltaban en discovery el cifrado en tránsito, en requisitos la fusión manual por nombre y en la decisión pendiente 1 la mano de obra y la merma. | Se agregaron a `07-technical-discovery.md`, `02-requirements.md` y `03-decisions.md`. |
| N4 | Minor | El encabezado de la sección 6 de `tasks.md` decía que no bloquea el cierre. | Ahora dice que el envío es requisito de cierre y las respuestas no. |
| N5 | Minor | La exclusión de mensajes automáticos a clientes no tenía decisión numerada. | D-016 la declara: la usuaria comparte manualmente y los avisos de D-015 son solo para las usuarias. |
| N6 | Minor | Las pruebas dejaban una carpeta temporal en cada ejecución. | Se agregó limpieza con `after()`. Se borraron las cuatro carpetas acumuladas, que solo tenían un archivo vacío. Una ejecución posterior no dejó restos. |
| N7 | Minor | `debt-assessment.json` decía que todo estaba corregido mientras seguían abiertos los milestones. | Se actualizó tras asignar los milestones y registrar la decisión sobre #18. |

**Verificación final (29 de septiembre de 2026).** El revisor confirmó N1 a N7 resueltos y no encontró hallazgos nuevos: **0 Blockers y 0 Majors abiertos**. También revisó que el comentario de #90 no contiene datos privados, y que en GitHub solo cambiaron los milestones de #91 a #97 y ese comentario.

Aparte de la revisión, un control negativo propio encontró un hueco en el patrón de teléfono de la búsqueda de datos privados. Se corrigió y la búsqueda se repitió, como se describe en [Búsqueda dirigida de datos privados](#búsqueda-dirigida-de-datos-privados-tarea-73).

### Revisión adversarial del cambio de rumbo D-027

Después de aplicar D-027 a D-030 y de ejecutar la sección H, la revisión adversarial se reabrió. El mismo revisor independiente revisó solo ese cambio. Confirmó sin problemas la privacidad, la ejecución de la sección H, las horas, las etiquetas, la Historia Original, el ensayo de rollback y el spec. Encontró **0 Blockers, 1 Major, 8 Minors y 2 Questions**:

| ID | Severidad | Hallazgo | Resolución |
|---|---|---|---|
| MD1 | Major | El criterio de D-030 contradecía la evidencia. La pestaña copia tiene una fila con el precio de otro insumo, así que validarla al centavo obliga a copiar el error. Ningún caso tenía precio cobrado, y "reales" era una inferencia sin marcar. | D-030 se redefinió. Hay cinco casos al centavo: la cotización del video (única con precio cobrado), la cargada en el libro (que sea una venta real queda como supuesto) y tres armadas con fichas. La pestaña copia pasa a ser caso de diagnóstico: el sistema calcula el costo correcto y la diferencia se documenta. Se ajustaron D-012, los requisitos y la tabla de resolución; en GitHub, #24 y #51 con aprobación de Ignacio. |
| md1 | Minor | La prueba del prototipo no listaba todo lo que se revisa en ella, y el gate 2 dependía de una sesión posterior al ADR. | Se enumeró lo que se revisa en #35 y se declaró el riesgo frente al ADR: se toma el supuesto más exigente de operación sin conexión. En GitHub, nota en #35. |
| md2 | Minor | "19 de 20 preguntas" era inexacto, y la confianza de MACA se presentaba como hecho. | La cifra correcta es 17 de 20: la retención son dos preguntas y el alcance se muestra en #35. La frase se atribuye a Ignacio. Se corrigió en la documentación y, en GitHub, con un comentario de corrección en #90. |
| md3 | Minor | #27 figuraba como completado con la evidencia "minuta", pero no hubo minuta. | En GitHub se cambia el campo de evidencia de #27 por la resolución de E-007. Los títulos de #25 a #27 conservan su objetivo original y el cierre queda explicado en su comentario. |
| md4 | Minor | La recomendación del aviso de privacidad perdió su vehículo de entrega. | Se entrega por escrito en la capacitación (#70). En GitHub, nota en #70. |
| md5 | Minor | El registro de promesas no reflejaba D-027 ni D-028. | Se alineó el registro: estados, catálogo, envío, cancelación y evidencia de entrega. |
| md6 | Minor | La lista de estados omitía "en espera de envío" y "en camino", que MACA menciona en sus audios (F3). | Se incorporaron: listo (para recoger o en espera de envío) y en camino (solo envíos). En GitHub, nota en #57. |
| md7 | Minor | El nombre y el parentesco de quien recibe son datos de terceros, pero no estaban incluidos en la anonimización. | D-028, D-029, los requisitos y HU-17 los incluyen explícitamente. En GitHub, nota en #97. |
| md8 | Minor | La frase "ninguna se resuelve por inferencia" contradecía las pendientes resueltas sin MACA. | Se reformuló: las resueltas son supuestos reversibles que se revisan en #35. |
| Q1 | Question | ¿La línea base observada en #35 sirve para comparar antes y después? | Sí, si la medición posterior usa el mismo protocolo. Queda registrado en la tabla y, en GitHub, en #23. |
| Q2 | Question | La aprobación de la sección H consta solo como afirmación escrita. | Se acepta el mismo patrón que en A–F: la aprobación se dio en esta sesión antes de ejecutar y quedó comentada en #90. |

**Correcciones en GitHub (sección H6, 29 de septiembre de 2026).** Ignacio aprobó la lista exacta y se aplicaron sus 11 cambios en 9 llamadas a la API, todas correctas:
- títulos y notas en #24 y #51;
- notas en #23, #35, #57, #70 y #97;
- el campo de evidencia de #27;
- un [comentario de corrección en #90](https://github.com/IgnacioBarEsp/maca-cotizador/issues/90#issuecomment-5902361488).

Comparado con un snapshot privado tomado antes de ejecutar: la Historia Original quedó intacta, y los estados, horas y fechas no cambiaron. Las tareas hoja siguen en 500 h y la búsqueda de datos privados dio 0 coincidencias en los 53 issues.

**Verificación final de la revisión (29 de septiembre de 2026).** El revisor confirmó MD1 y md1 a md8 resueltos, y no encontró Blockers ni Majors nuevos. Recalculó en privado el costo del caso del video con los precios del libro y las cantidades legibles, y coincide al centavo, así que el caso es reproducible. Señaló dos detalles de redacción, que se corrigieron. La revisión adversarial queda **aprobada con 0 Blockers y 0 Majors**.

### Límite conocido de la validación

La CI del constructor no ejecuta `residency:state:*`. Esto es previo a este change y el workflow pertenece al constructor. La comprobación de fuentes privadas corre en `sdd:ready:archive` antes de cada archivo, y se puede ejecutar en cualquier momento con `npm run residency:state:check`.

### Horas reales invertidas

Pendientes: las proporcionará Ignacio desde su bitácora privada.

## Límites

- Esta evidencia documenta el proceso observado y decisiones de diseño. **No declara ninguna función implementada.**
- Los hallazgos de la hoja describen la herramienta actual de MACA; no son defectos del sistema.
- Los valores resueltos sin MACA (D-027) son supuestos reversibles y ajustes editables. No se presentan como reglas confirmadas por MACA hasta que ellas los revisen en la prueba del prototipo.
