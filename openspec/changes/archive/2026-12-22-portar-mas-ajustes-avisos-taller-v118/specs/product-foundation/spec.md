## ADDED Requirements

### Requirement: Ejecución de limpieza por taller con autorización, idempotencia y trazabilidad

El servidor SHALL ser la única autoridad para ejecutar archivo automático y purga: decidirá elegibilidad y plazos con su reloj, aislará los datos por taller y rechazará cambios de política o confirmaciones de purga que no provengan de una cuenta de administración del taller con conexión y revisión vigente. Para la purga SHALL usar el instante de entrada a la Papelera registrado por el servidor en su recibo o `change_log`, nunca un ISO de marca cliente aunque sea válido; sin instante de servidor fiable SHALL fallar cerrado y omitir la baja. Cada corrida y cada baja SHALL ser idempotentes mediante `runId`/`opId`, revisión protegida, `policyEpoch`/`purgeEligibleFrom` y lotes acotados: reintentos, respuestas perdidas, dos ejecuciones simultáneas o trabajos repetidos NO SHALL duplicar borrados, marcas, sellos ni entradas de auditoría. Cada baja SHALL revalidar dentro de la misma transacción el opt-in vigente, la época/`purgeEligibleFrom`, la revisión del registro y de la marca/Política y que el registro siga en la Papelera sin restauración o cambio posterior; las guardas de restauración SHALL impedir resucitar un registro ya purgado o purgar uno restaurado. Ningún código destructivo del servidor SHALL desplegarse o activarse antes de que el contrato coherente de #648 esté congelado e integrado y existan QA reales; en el tramo independiente la ejecución permanece apagada y el contrato de las acciones manuales «Vaciar»/«Borrar definitivo» solo se registra en SDD antes de implementar, sin tocar datos reales. Las acciones manuales SHALL ejecutarse en el mismo Worker/contrato de limpieza y ledger, sin segunda Papelera: solo administración en línea con confirmación explícita; el servidor SHALL calcular la selección efectiva (ids, revisión, Papelera vigente, dependencias) y crear una operación pendiente con `opId` y ventana de «Deshacer»; mientras esté pendiente no habrá tombstone irreversible y «Deshacer» la cancelará con CAS. Al vencer la ventana o cerrarse la operación, la misma transacción SHALL revalidar `opId` pendiente, revisión, pertenencia, dependencias, dinero/folios y ausencia de restauración antes de aplicar tombstones estándar; tras lo irreversible no habrá «Deshacer» falso. Las acciones manuales estarán separadas de la purga automática opt-in de 30 días (sin exigir `purgeEnabled`/`purgeEligibleFrom`/antigüedad), pero compartirán autorización, ledger sin datos personales, dependencias y tombstones. La ejecución SHALL registrar trazabilidad en un ledger de servidor por taller con actor, fecha/hora, versión/época de política, `purgeEligibleFrom`, `runId`/`opId`, tipo e identificador o conteo y resultado, sin nombres, teléfonos, notas ni importes. La UI SHALL mostrar estado, última corrida y fallos con reintento; un fallo o una política ilegible SHALL dejar la purga apagada y la pantalla operativa.

#### Scenario: Reintento y ejecución simultánea

- **WHEN** un trabajo de limpieza se reintenta tras perder la respuesta o dos instancias intentan procesar el mismo taller y ventana
- **THEN** cada elemento elegible recibe una sola baja y una sola marca, y la auditoría no duplica entradas
- **AND** un elemento que cambió de revisión, salió de la Papelera o dejó de ser elegible se omite sin borrarse

#### Scenario: Autorización insuficiente o taller equivocado

- **WHEN** una colaboradora sin administración, un cliente de otro taller o una operación offline intentan activar la purga, cambiar la política, «Vaciar» o «Borrar definitivo»
- **THEN** el servidor rechaza la operación sin modificar la política ni borrar datos
- **AND** la UI muestra la causa sin encolar una activación destructiva ni filtrar datos de otro taller

#### Scenario: Operación manual pendiente, deshacer y vencimiento

- **WHEN** administración solicita «Vaciar» o «Borrar definitivo» y después pulsa «Deshacer» dentro de la ventana, o la ventana vence sin cancelar
- **THEN** en el primer caso la operación pendiente se cancela con CAS y los elementos vuelven intactos; en el segundo el servidor revalida `opId`, revisiones, dependencias y Papelera vigente en la misma transacción antes de aplicar las bajas estándar
- **AND** la acción manual queda separada de la purga automática de 30 días en estado y ledger, y respeta dinero, folios, dependencias, privacidad y tombstones

#### Scenario: Falla de corrida y auditoría consultable

- **WHEN** una corrida falla a mitad de un lote
- **THEN** lo ya aplicado queda idempotente, lo pendiente se reintenta, la purga no se desactiva sola ni se desborda el lote, y administración ve el último estado y el error sin datos personales

### Requirement: La limpieza no cambia precios, reglas, permisos ni datos ajenos

La limpieza SHALL limitarse a las marcas de archivo y a las bajas elegibles descritas; NO SHALL modificar precios, reglas, configuración de seguimiento, permisos, cuentas, pagos vigentes, folios, recetas ni fotos fuera del registro purgado. Las operaciones de política y limpieza SHALL usar los mecanismos de permisos, ámbito de taller, revisión, respaldo y auditoría existentes, sin rutas de autenticación nuevas ni privilegios implícitos.

#### Scenario: Archivo y purga no tocan dinero ni configuración

- **WHEN** se ejecuta el archivo automático o una purga elegible con datos ficticios que incluyen pedidos con pagos, cotizaciones, reglas y precios
- **THEN** los pagos y folios de pedidos no purgados, las reglas y los precios permanecen intactos
- **AND** solo cambian las marcas de archivo o los registros elegibles purgados, con sus tombstones y auditoría
