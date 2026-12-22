## ADDED Requirements

### Requirement: Política lateral de limpieza del taller compatible con lectores previos

El sistema SHALL persistir la política de limpieza del taller en un registro lateral por taller (`retentionPolicy118`, nombre a confirmar en implementación), con identificador igual al taller, revisión/versión protegida, `policyEpoch`, archivo automático de pedidos entregados a 7 días, purga opt-in a 30 días, `purgeEnabled`, `purgeEligibleFrom`, `confirmedBy`, `confirmedAt` y referencia de última corrida. El registro SHALL ser sincronizado de forma tolerada: los clientes v1.17 lo ignoran como entidad desconocida (mismo patrón de `redemption`/`quoteMarks118`) y conservan su diccionario y lectores estrictos. NO SHALL añadirse campos nuevos a `order`, `quote`, `client`, `model`, `material`, `setting/global` ni a sus presentaciones, ni reescribirse registros existentes. La política SHALL ser independiente de `retentionRecipientDays` y de la retención de privacidad existente, que no cambia. El respaldo SHALL incluir la política y su auditoría; restaurar o cambiar de versión SHALL dejar la purga apagada hasta nueva confirmación con nuevo `purgeEligibleFrom` y nueva época. Ningún código destructivo del servidor SHALL activarse antes de que el contrato coherente de #648 esté integrado y existan QA reales; en el tramo independiente la UI de Limpieza queda explicativa/en lectura y la purga apagada.

#### Scenario: Cliente v1.17 lee datos con política nueva

- **WHEN** un lector y escritor v1.17 con diccionario congelado recibe `order`, `quote`, `client`, `model`, `material`, `setting/global` y además el registro lateral de política
- **THEN** valida y edita sus registros sin rechazarlos ni perder filas, e ignora la política como entidad desconocida
- **AND** ninguna clave nueva aparece en los registros canónicos ni en `setting/global`

#### Scenario: Restaurar respaldo con política activa

- **WHEN** se restaura un respaldo que contenía la política con purga activa
- **THEN** la política se conserva para consulta pero la purga queda apagada con estado «requiere confirmar»
- **AND** no se borra nada hasta que administración confirme de nuevo y el servidor fije un `purgeEligibleFrom` nuevo

#### Scenario: Política inválida o versión desconocida

- **WHEN** el registro falta, está dañado o trae una versión desconocida
- **THEN** la limpieza falla cerrada con purga apagada y la pantalla muestra revisión pendiente sin borrar datos

### Requirement: Archivo automático reversible de pedidos entregados a 7 días sin rearchivar la misma entrega

El servidor SHALL archivar automáticamente los pedidos entregados cuando hayan pasado 7 días desde su entrega efectiva, usando únicamente el contrato coherente de marcas reversibles de archivo de pedidos propiedad de #648 (`orderMarks118`, `effectiveDeliveryKey118` y `orderAutoArchiveExcluded118`; sin copiar ni duplicar esas funciones). La entrega efectiva SHALL ser la clave que devuelve `effectiveDeliveryKey118(fields)`: el instante real de `deliveredAt` o, si falta, el último `deliveredAt` válido de `deliveryHistory`. El archivo SHALL ser reversible mediante «Sacar del archivo» de Mis pedidos y NO SHALL borrar, mover a la Papelera ni modificar pagos, folio, receta, entrega o historial. Sacar del archivo un pedido SHALL escribir en la misma operación atómica de la marca de #648 `archivedAt118: null` y `autoArchiveExcludedFor118: effectiveDeliveryKey118(orderFields)`, de modo que el job automático consulte `orderAutoArchiveExcluded118(marks, orderFields)` y NO SHALL volver a archivar ese mismo pedido con la misma entrega aunque vuelvan a pasar 7 días; si #648 registra una entrega nueva, la clave efectiva cambia y esa nueva entrega podrá ser elegible según su contrato. La excepción NO SHALL duplicarse en la política ni en un almacén paralelo y NO SHALL borrarse al desarchivar. NO SHALL archivar pedidos cancelados, no entregados, ya archivados, en Papelera o con una revisión que impida la operación; cada efecto SHALL ser idempotente y guiado por el reloj del servidor. Si el contrato de #648 no está congelado e integrado, el archivo automático de pedidos NO SHALL ejecutarse ni simularse con otro almacén o campo; el borrador local solo sirve para alinear nombres y pruebas. NO SHALL existir archivo automático de cotizaciones, clientas, ramos o insumos a la Papelera.

#### Scenario: Pedido entregado cumple 7 días

- **WHEN** un pedido entregado llega a 7 días según el servidor y el contrato de #648 está disponible
- **THEN** queda marcado como archivado en el mismo contrato de #648, sale de la Agenda y aparece en Mis pedidos › Archivados sin perder datos
- **AND** una repetición de la corrida no duplica la marca

#### Scenario: Sacar del archivo no rearchiva la misma entrega

- **WHEN** la florista saca del archivo un pedido entregado y vuelven a pasar 7 días sin que cambie su entrega efectiva
- **THEN** la marca de #648 conserva `autoArchiveExcludedFor118` igual a `effectiveDeliveryKey118(fields)` y el job automático no lo vuelve a archivar
- **AND** si #648 registra una entrega nueva con otra clave efectiva, la nueva entrega se evalúa con su propio instante sin reutilizar la excepción anterior

#### Scenario: Contrato de #648 en borrador local sin congelar

- **WHEN** existe el borrador local de `order-marks118.ts` pero el contrato de #648 aún no está congelado e integrado
- **THEN** #651 no copia `effectiveDeliveryKey118`, `orderAutoArchiveExcluded118` ni las marcas `orderMarks118` en otro módulo, no activa el archivo automático ni la purga y mantiene Limpieza en lectura
- **AND** la presentación y las pruebas de UI/preferencias pueden seguir avanzando sin declarar la retención como operativa

#### Scenario: Contrato de pedidos pendiente

- **WHEN** el contrato coherente de archivo/cesto de #648 no está integrado
- **THEN** la limpieza de pedidos no escribe marcas ni crea un segundo almacén, no hay código destructivo activo y Ajustes explica que falta esa integración
- **AND** el resto de Ajustes, Reglas y Avisos sigue operativo

### Requirement: Purga a 30 días solo opt-in, confirmada, no retroactiva y exclusiva de elegibles

La purga SHALL estar apagada por omisión. Solo administración SHALL poder activarla mediante confirmación explícita en línea; el servidor SHALL fijar `purgeEligibleFrom` en el instante de confirmar, una `policyEpoch` nueva y registrar quién y cuándo confirmó. La purga SHALL aplicar únicamente a elementos vivos que estén en la Papelera única de #648, cuyo **instante de entrada registrado por el servidor** sea mayor o igual a `purgeEligibleFrom` y hayan permanecido allí 30 días o más según el reloj del servidor. Ese instante SHALL derivarse del recibo o cambio del servidor (por ejemplo `records.received` o `change_log.at` de la escritura que entró a la Papelera, o la marca de servidor equivalente del contrato congelado) y NO SHALL tomarse de `binnedAt117`, `binnedAt`, `archivedAt118` ni de ningún ISO aportado por el cliente aunque sea válido. Si falta un instante de servidor fiable (registro previo a la instrumentación, restauración o marca corrupta), el elemento NO SHALL ser elegible y la purga SHALL fallar cerrada. Los elementos que ya estaban en la Papelera antes de activar NO SHALL purgarse nunca por esta política, aunque superen 30 días. Un elemento restaurado pierde su elegibilidad y solo puede volver a ser elegible si entra de nuevo a la Papelera después de la activación. Desactivar SHALL cancelar corridas futuras; reactivar SHALL fijar un `purgeEligibleFrom` y una época nuevos. En la misma transacción de cada baja se SHALL revalidar opt-in vigente y confirmación de administración, época y `purgeEligibleFrom`, revisión vigente del registro y de la marca/Política, pertenencia actual a la Papelera, antigüedad ≥30 días desde el instante de servidor y ausencia de restauración o cambio posterior; si algo falla, la baja se omite sin borrar. Las guardas de restauración SHALL competir por revisión/CAS: si la restauración gana, la purga no borra; si la purga gana, la restauración se rechaza con el tombstone vigente y no resucita datos. La purga automática NO SHALL aplicarse a pedidos cancelados que viven en Mis pedidos › Cancelados fuera de la Papelera, ni a elementos no recuperables de la Papelera, ni ejecutar transferencias automáticas a la Papelera, purga retroactiva o limpieza fuera de la Papelera única; las acciones manuales «Vaciar»/«Borrar definitivo» se rigen por su requisito propio y separado, aunque compartan el mismo contrato y ledger de limpieza. La interfaz NO SHALL mostrar presión, cuenta regresiva ni activación preseleccionada. Sin contrato de #648 congelado e integrado y QA reales NO SHALL existir código destructivo activo ni purga real.

#### Scenario: Elemento antiguo en Papelera al activar

- **WHEN** administración activa y confirma la purga el 21 de diciembre y ya había un pedido o cotización en la Papelera desde el 1 de noviembre
- **THEN** la purga se activa con `purgeEligibleFrom` del 21 de diciembre y ese elemento anterior nunca se purga por esta política en corridas posteriores

#### Scenario: Elemento elegible posterior a la activación

- **WHEN** un elemento entra a la Papelera después de la activación y permanece 30 días o más según el servidor
- **THEN** es elegible y la corrida lo purga de forma irreversible con la operación de borrado estándar, dejando auditoría sin datos personales
- **AND** antes de cumplir 30 días, si se restaura o se desactiva la purga, no se borra

#### Scenario: Restaurar y volver a la Papelera

- **WHEN** un elemento elegible se restaura antes de la corrida y después vuelve a la Papelera
- **THEN** la restauración lo saca de elegibilidad y la nueva entrada fija un nuevo instante de Papelera; solo cuenta si ocurre después de la activación y cumple 30 días

#### Scenario: Purga apagada o sin confirmación

- **WHEN** la purga está apagada, no hay confirmación de administración o un cliente intenta activarla sin conexión
- **THEN** no se purga ningún elemento, el cliente no encola una activación destructiva y la pantalla explica la causa conservando el estado operativo

#### Scenario: Marca de cliente con fecha antigua no adelanta la elegibilidad

- **WHEN** un cliente escribe un ISO válido antiguo en `binnedAt117`, `binnedAt`, `archivedAt118` o en un campo lateral de un elemento que acaba de entrar a la Papelera
- **THEN** el servidor ignora esa fecha para la purga y usa su propio instante de recibo/cambio de la entrada a la Papelera
- **AND** el elemento no es elegible hasta que pasen 30 días desde el instante de servidor y nunca antes de `purgeEligibleFrom`

#### Scenario: Entrada sin instante de servidor fiable

- **WHEN** un elemento en la Papelera proviene de una fila antigua sin recibo de servidor, de un respaldo restaurado o de una marca corrupta
- **THEN** la purga falla cerrada y no lo borra aunque su ISO cliente supere 30 días

### Requirement: Acciones manuales Vaciar y Borrar definitivo en el mismo contrato de limpieza

Por revisión de alcance P-134/#596, #648 conserva la vista única de Papelera pero excluye «Vaciar» y «Borrar definitivo»; estas acciones manuales SHALL pertenecer al mismo contrato y ledger de limpieza de #651, sin crear una segunda Papelera ni un almacén paralelo. Solo administración SHALL poder solicitarlas con conexión y confirmación explícita en línea, con confirmación reforzada para «Vaciar». La selección SHALL ser efectiva: el servidor SHALL calcular y revalidar los elementos concretos (tipo, id, revisión vigente y pertenencia actual a la Papelera única) y NO SHALL borrar nada fuera de la selección confirmada; una selección obsoleta o ajena SHALL omitirse o rechazarse con causa. Cada solicitud SHALL crear una operación manual pendiente con `opId` y ventana de «Deshacer» real; mientras esté pendiente, los elementos SHALL quedar ocultos de forma reversible sin tombstone irreversible, y «Deshacer» SHALL cancelar la operación con CAS y devolverlos sin pérdida. La baja irreversible SHALL aplicarse solo al vencer la ventana o cerrarse la operación, revalidando en la misma transacción `opId`, estado pendiente, revisión, Papelera vigente, dependencias y ausencia de restauración o cambio posterior; después de aplicada NO SHALL ofrecerse un «Deshacer» falso. La acción manual SHALL estar separada de la purga automática opt-in de 30 días: NO SHALL depender de `purgeEnabled`, `purgeEligibleFrom` ni antigüedad de 30 días, pero SHALL compartir autorización de administración, ledger sin datos personales, comprobación de dependencias y tombstones estándar. Antes de aceptar o ejecutar SHALL respetar dependencias, dinero, folios, pagos y reversas, privacidad y retención existente: NO SHALL borrar un registro con pagos vigentes, reversas, folios o referencias vivas que deban conservarse, ni dejar medios huérfanos; si no es seguro, SHALL omitir o rechazar con causa legible sin tocar dinero ni registros ajenos. Las bajas SHALL usar tombstones estándar para que clientes v1.17 converjan. En este tramo el contrato se registra en SDD antes de implementar y NO SHALL ejecutarse contra datos reales ni activarse sin contrato de #648 congelado + QA reales.

#### Scenario: Vaciar o borrar un elemento con confirmación y deshacer real

- **WHEN** una administradora confirma en línea «Borrar definitivo» de un elemento o «Vaciar» de la Papelera y después pulsa «Deshacer» dentro de la ventana
- **THEN** la operación queda pendiente y el elemento se oculta de forma reversible sin tombstone; «Deshacer» con CAS la cancela y devuelve el elemento intacto a la Papelera
- **AND** no se modifica ningún registro fuera de la selección efectiva

#### Scenario: Vence la ventana de deshacer

- **WHEN** la ventana de «Deshacer» vence o se cierra la operación sin cancelación
- **THEN** el servidor revalida en una transacción `opId` pendiente, revisiones, pertenencia a la Papelera, dependencias y ausencia de restauración antes de aplicar las bajas estándar con tombstone
- **AND** si cualquier revalidación falla, la operación se cancela o se omite sin borrar; una restauración concurrente que gane impide la baja irreversible

#### Scenario: La acción manual no es la purga automática

- **WHEN** la purga automática de 30 días está apagada, o un elemento no cumple `purgeEligibleFrom`/antigüedad, y administración usa «Borrar definitivo» o «Vaciar»
- **THEN** la acción manual se rige por su propia confirmación y ventana de «Deshacer», no por el opt-in de 30 días, y registra auditoría separable de la purga automática
- **AND** desactivar la purga automática no desactiva por sí sola una acción manual pendiente de cancelar, y activar la purga no ejecuta acciones manuales

#### Scenario: Colaboradora, offline o selección ajena

- **WHEN** una colaboradora sin administración, un cliente offline o una selección con ids/revisiones de otro taller intentan «Vaciar» o «Borrar definitivo»
- **THEN** el servidor rechaza la operación sin modificar la Papelera ni borrar datos, sin encolar una acción destructiva offline, y la UI explica la causa

#### Scenario: Dependencias, dinero o medios

- **WHEN** la selección incluye un pedido con pagos vigentes, reversas o folios que deban conservarse, un registro referenciado por otro vivo o un elemento con medios/privacy pendiente
- **THEN** se omite o rechaza con causa legible sin tocar dinero ni registros ajenos, y si procede solo se borran los elementos seguros con su tombstone y limpieza de medios sin huérfanos
- **AND** el ledger no guarda nombres, teléfonos, notas ni importes

### Requirement: Compatibilidad de bajas y retención sin datos nuevos en registros canónicos

La purga y el archivo SHALL escribir mediante las operaciones y tombstones estándar del protocolo existente, con revisión y ámbito de taller, de modo que un cliente v1.17 reciba la baja, elimine el registro local y no falle por entidades desconocidas. Las marcas de cotización SHALL consumirse solo de `quoteMarks118` (#647) y las de pedidos del contrato coherente de #648; los demás tipos de la Papelera SHALL usar su `binnedAt117` existente. Los registros laterales de marcas y política NO SHALL contener datos personales ni sustituir el borrado de registros canónicos. La retención de privacidad existente SHALL seguir aplicando sus plazos sin cambios y sin usar la política de limpieza como fuente de datos personales.

#### Scenario: Baja purgada llega a cliente previo

- **WHEN** el servidor purga un elemento elegible y un cliente v1.17 sincroniza después
- **THEN** recibe el tombstone estándar, elimina la copia local sin corromper otras entidades y sigue leyendo el resto de registros
- **AND** la política y filas laterales no se interpretan como datos personales ni como registros canónicos

#### Scenario: Retención de privacidad vigente

- **WHEN** se ejecuta la retención de privacidad por `retentionRecipientDays` junto con la limpieza del taller
- **THEN** cada proceso conserva su alcance y su reloj, sin compartir datos personales ni cambiar el contrato de privacidad existente
