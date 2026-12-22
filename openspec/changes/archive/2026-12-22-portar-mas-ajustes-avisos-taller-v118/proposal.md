# Propuesta: portar Más, Ajustes, Reglas, Avisos y navegación móvil al taller v1.18

> **Nota de historial (21 dic 2026):** este documento conserva el plan del corte `c8eb86f9`. El estado final integra #648 en `main` `4b019472` y #651 en `3c448d17`: la limpieza quedó implementada con controles solo de administración en línea, purga de 30 días apagada por omisión, pausa o incompatibilidad en lectura con fallo cerrado, «Deshacer» real previo y acciones manuales reversibles; las menciones a fases posteriores o borradores son registro del punto de partida.

## Why

La base `main` `c8eb86f9` ya tiene el canon v1.18 (D-064, P-134) y los tokens y señales de #643, pero Más, Ajustes, Preferencias, Reglas y Avisos siguen en la experiencia v1.17 y la navegación no comparte todavía el marco móvil del canon. La fase 5 del [port v1.18](https://github.com/IgnacioBarEsp/maca-cotizador/issues/596) lleva al HTML final elegido por Ignacio —que manda en estructura, textos y acciones finales— un menú sin destinos repetidos, un Ajustes único con personalización y efectos por preferencia, reglas en libreta, avisos que llevan al dato real y un marco/pie móvil revisado contra el final real, sin preservar por inercia la barra v1.17. Además ordena la limpieza del taller en una fase posterior, sin purgas retroactivas ni presión y sin invadir la Papelera de #648 ni las marcas de cotización de #647.

Issue: [#651](https://github.com/IgnacioBarEsp/maca-cotizador/issues/651). DoR: PASS 13/13. Revisión independiente: contrato y DoR válidos; correcciones incorporadas antes de código. Referencias de flujos existentes: F-15 (Más/Ajustes), F-21 (Preferencias), F-22 (Reglas) y F-31 (Avisos); no se renombran flujos ajenos como F17/F18.

## What Changes

- **Marco móvil, cabeceras y pie común:** se inspecciona el final real de P-134 y se implementa una sola pieza de shell con cabecera, zona de foco/retorno, navegación móvil y pie de acción cuando corresponde; no se conserva por inercia la barra anterior si el final real difiere. Conserva destinos reales, permisos, guardado de borrador, teclado y estado operativo en carga, vacío, error, sin red, sin permiso o sesión cambiada.
- **Más y Ajustes:** Más en cuatro grupos sin repetidos (Pedidos y cotizaciones, El taller, Tu tienda y tus ventas, Tú y la app), con Mi cuenta como gafete y no como fila; Ajustes reúne preferencias, apariencia, Agenda, compras, seguimiento, PIN/teléfono, datos del taller y limpieza, sin filas duplicadas. Escritorio en tarjetas de papel en dos columnas; teléfono en una columna. Cada fila abre un destino real según permisos y datos.
- **Personalización y temas:** tres apariencias (Día, Noche y Sistema, que sigue al dispositivo en vivo); exactamente seis estilos de Agenda del canon P-134: **Corcho, Pizarra, Kraft, Libreta, Casillas y Foto**, con **Corcho** por omisión aprobado. Se muestran en **una sola fila** de seis opciones con la versión de teléfono integrada en cada muestra; equivalencia de teléfono: **Corcho→Corcho, Pizarra→Pizarra, Kraft→Kraft, Libreta→Libreta, Casillas→Libreta, Foto→Libreta con foto grande**. El cambio de estado del post-it es una preferencia propia de tres opciones: **Se arranca, Se colorea y Otro encima**; en **Pizarra** se borra y reescribe con gis. No es una transición general de tema ni una preferencia de animación de pantallas. Letra Normal/Grande y vista de insumos/ramos existentes. Se guarda en la única fuente local de preferencias, se aplica al momento y sobrevive recargar o abrir otra pestaña. Sin variantes nuevas ni nombres inventados.
- **Efectos, accesibilidad y PIN:** sonido y vibración apagados por omisión en Web, independientes, elegibles y con prueba explícita; se conservan elecciones previas y alias. Movimiento reducido efectivo por sistema o preferencia en todo el módulo, sin quitar señales estáticas ni Deshacer/confirmación. PIN local y sesión vigentes: crear/confirmar quitar, bloquear ahora, 15 minutos, «Olvidé mi PIN» solo cierra sesión y quita PIN si el cierre termina bien, sin borrar datos del taller.
- **Reglas y precios (F-22):** libreta con hojas para apartar, entregas, precios de referencia/márgenes y datos de entrega; anticipo, días, liquidación, turnos, zonas, hora límite, nombres de referencias, «Probar con…» y días de retiro. Reutiliza el formulario, validaciones, revisión protegida, permisos y guardas existentes; conserva precios, fechas y campos anteriores, mantiene el borrador ante error o conflicto y no aplica cambios a otro taller.
- **Avisos navegables (F-31):** campana con conteo y aviso único al entrar si hay avisos y el movimiento no es reducido; pizarrón por grupos reales (Pedidos y apartados, Cobros, Cotizaciones, Fechas y recordatorios, Personas del taller), filas con foto/dibujo, fecha, estado, saldo y descarte; filtros reales cuando el canon los ofrece; tocar abre el dato correcto y volver devuelve el foco al aviso de origen; descartes recuperables con la guarda existente; opción fuera de la app solo donde realmente aplica.
- **Retención del taller (fase posterior, no activa ahora):** archivo automático a 7 días de pedidos entregados, reversible desde el archivo de #648, usando la misma entrega efectiva de `effectiveDeliveryKey118` y la excepción persistida en la marca propiedad de #648 (`autoArchiveExcludedFor118`, consultada con `orderAutoArchiveExcluded118` y escrita atómicamente al sacar del archivo) para que no se rearchive el mismo pedido con la misma entrega; purga a 30 días solo si administración la activa y confirma, solo para elementos con entrada a la Papelera posterior a la activación y tomada del recibo/cambio del servidor (nunca de una marca de cliente aunque sea un ISO válido), con reloj y control del servidor por taller, idempotencia, autorización, trazabilidad sin datos personales y sin purga retroactiva. Cada baja revalida en la misma transacción opt-in vigente, época/`eligibleFrom`, revisión y pertenencia a la Papelera; las guardas de restauración impiden purgar lo restaurado o cambiado. Por omisión la purga está apagada y no hay avisos, cuentas regresivas ni presión para activarla. El borrador local de `order-marks118.ts` de #648 ya se revisó para alinear nombres, pero no se copia ni se activa nada hasta que el contrato esté congelado e integrado y haya QA reales; no se ejecuta purga real en esta fase.
- **Acciones manuales de la Papelera dentro del mismo contrato de limpieza (revisión de alcance P-134/#596, fase posterior):** #648 implementa la vista única de Papelera y excluye «Vaciar» y «Borrar definitivo»; #651 los asigna a su mismo contrato de limpieza y auditoría, sin segunda Papelera ni almacén paralelo. «Vaciar» y «Borrar definitivo» por fila serán solo de administración, con confirmación explícita en línea, selección efectiva revalidada por el servidor y una operación pendiente con «Deshacer» real antes de aplicar la baja irreversible; quedan separados de la purga automática opt-in de 30 días (aunque compartan contrato, ledger, dependencias y tombstones) y respetan dependencias, dinero, folios/pagos, tombstones estándar y privacidad. No se implementan ni ejecutan contra datos reales en este tramo; primero se registra el contrato y se espera al contrato de #648 congelado + QA reales.
- **Compatibilidad y coordinación:** sin campos nuevos en `order`, `quote`, `client`, `model`, `material` ni `setting/global`; la política vive en un registro lateral tolerado por lectores previos. #647 es dueño de `quoteMarks118`; #648 es dueño de la Papelera, del contrato coherente de archivo/cesto de pedidos (`orderMarks118`) y de la excepción de no-rearchivo en su marca. Si ese contrato aún no está congelado e integrado, los controles de retención de pedidos quedan solo en lectura con causa y no se simulan con un segundo almacenamiento; la presentación y las pruebas de UI/preferencias pueden avanzar.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-experience`: marco móvil común, Más, Ajustes, personalización y temas, estilos/post-it, efectos, PIN, Reglas y Avisos v1.18, estados operativos y navegación accesible.
- `product-data-model`: política lateral de limpieza del taller, archivo reversible a 7 días con excepción de no-rearchivo, elegibilidad de purga desde activación, revalidación transaccional, sin retroactividad, acciones manuales «Vaciar»/«Borrar definitivo» separadas de la purga automática, con deshacer real antes de la baja irreversible y compatibilidad con lectores estrictos.
- `product-foundation`: ejecución de limpieza en servidor por taller con autorización de administración, idempotencia, selección efectiva, operación manual diferida reversible, lotes acotados, auditoría y fallo cerrado.
- `product-orders`: consumo del contrato coherente de marcas de archivo/cesto de #648 para la retención de pedidos, incluida la excepción de no-rearchivo y la revalidación de Papelera, sin un segundo contrato ni campos nuevos en `order`; #648 conserva la vista de Papelera y #651 aporta al mismo contrato la ejecución manual de vaciar/borrar definitivo.

## Dependencies and coordination

- #643, base web v1.18 y tokens/efectos, cerrada.
- **#647 (Cotizar y marcas de cotización):** dueño de `quoteMarks118` (`archivedAt118`, `binnedAt117`) y del escritor de descarte #635. Esta fase solo consume las marcas y la Papelera única; no crea otra Papelera, filtro ni destino de cotizaciones.
- **#648 (pedidos y Papelera):** dueño de la vista única de Papelera y de las marcas reversibles de archivo/cesto de pedidos (`orderMarks118`, `effectiveDeliveryKey118`, `orderAutoArchiveExcluded118`), incluida la excepción de archivo por pedido+entrega efectiva. #648 excluye «Vaciar»/«Borrar definitivo»; #651 los aporta al mismo contrato de limpieza, sin segunda Papelera. Borrador local revisado; se espera contrato congelado e integrado, coherente con `quoteMarks118` y con lectura estricta v1.17. #651 no define un segundo almacenamiento ni copia esas funciones; mientras falte el contrato congelado, la retención de pedidos y las acciones manuales no se activan ni se aparentan y solo se avanza en presentación y pruebas.
- **#645/#649:** aislados; no se editan sus pantallas, datos ni flujos.
- **Manual:** publicación en GitHub autorizada para fases posteriores; esta fase no hace commits, push ni publicación. La limpieza del taller queda para después de integrar #648 y con QA reales; no se ejecuta purga real.

## Impact

- **UI Web (tramo independiente):** `More117`/`moreMenu118`, `WorkshopSettings117`/`Settings118.web`, `Preferences117.web`, `Rules117.web`, `Notices117.web`, marco/cabecera/dock (`WorkshopFrame117`, `WorkshopHeader117`, `WorkshopDock117`), estilos acotados y pruebas de contrato. Sin tocar vistas de #647/#648.
- **Preferencias y dominio:** API de preferencias compatible en `prefs117.ts`/`platform/preferences.ts` y módulo de estilo de Agenda/post-it sobre la misma clave y escritor real; reutilización de `pinLock117`, `rules117`/`rulesStore117`, `notices117`, `kitWeb`, `sounds` y `haptics`.
- **Servidor y datos (fase posterior):** registro lateral de política por taller, auditoría de corridas, operaciones manuales diferidas reversibles y ejecución acotada en Worker/Workflow existente; sin DDL destructivo, sin reescritura ni purga retroactiva. La retención de privacidad existente (`retentionRecipientDays`) conserva su contrato. No se activa código destructivo antes de contrato congelado + QA reales; el contrato manual se registra primero en SDD sin implementación ni datos reales.
- **Documentación y evidencia:** flujos/registro, P-134 en galería sin variantes nuevas, readiness y evidencia local ficticia; nunca se versionan fuentes, capturas ni datos privados.

## Riesgos

- **Preferencias cruzadas o pérdida de elecciones previas:** API compatible, una sola clave, alias conservados y pruebas de recarga/pestañas; leer no escribe y valores inválidos caen a Corcho/Se arranca.
- **Rearchivar un pedido sacado del archivo:** se persiste la excepción por pedido y entrega en la marca de #648, no en estado paralelo; el job de archivo consulta esa excepción y no la borra al desarchivar.
- **Purga irreversible por activación accidental, retroactiva o carrera:** apagada por defecto, confirmación explícita en línea, `eligibleFrom` del servidor, instante de entrada tomado del recibo/cambio del servidor y no de marcas cliente, revalidación transaccional de opt-in/época/revisión/bin en cada baja, guardas de restauración, auditoría y pruebas negativas; sin código destructivo activo antes del contrato congelado y QA reales.
- **Acción manual destructiva o confundida con la purga automática:** «Vaciar» y «Borrar definitivo» quedan en el mismo contrato de limpieza pero separados de la purga de 30 días; solo administración con confirmación explícita, selección efectiva, operación pendiente con «Deshacer» real antes de la baja irreversible, revalidación de dependencias/dinero/folios/privacidad y tombstones estándar; sin datos reales ni ejecución en este tramo.
- **Reglas que afecten importes o agenda:** se reutilizan validaciones y guardas existentes; pruebas de campos previos, conflicto, sesión/taller cambiado y aplicación en la siguiente operación sin recalcular documentos congelados.
- **Ruptura de clientes v1.17 por lectura estricta:** entidad lateral desconocida tolerada, sin campos nuevos en registros canónicos y tombstones del protocolo; pruebas con lector/diccionario v1.17 congelado.
- **Marco móvil conservado por inercia:** se inspecciona el final real y se compara con P-134 antes de codificar; pruebas de estructura, acciones y navegación, no solo de piel.

## Rollback

Revertir UI, preferencias añadidas, registro de política y ejecución de limpieza; conservar preferencias compatibles, reglas vigentes, avisos descartados, marcas de #647/#648, recibos y registros. Desactivar primero la purga y el archivo automático y después revertir la UI; el lector previo ignora la entidad lateral. Una purga ya ejecutada no revive por rollback: por eso exige opt-in, confirmación, elegibilidad desde activación, revalidación transaccional y respaldo previo; el ensayo usa datos ficticios. No hay migración destructiva ni purga retroactiva.

## Non-goals

- Pared de escritorio/F7, motor de gestos global, APK nuevo o publicación del prototipo privado.
- Datos reales de QA, capturas o rutas privadas versionadas, cambios a precios o fórmulas del negocio.
- Purga automática retroactiva, presión para activar la purga, borrado de lo que ya estaba en la Papelera al activar, borrado inmediato sin ventana real de «Deshacer» en la acción manual, o limpieza de tipos fuera de la Papelera única.
- Crear una segunda Papelera, un segundo contrato de marcas de pedidos, campos nuevos en registros estrictos o editar los flujos de #645/#647/#648/#649.
- Transición general de tema, animación configurable de pantallas o renombrar los seis estilos de Agenda.

## Surfaces

`documentation`, `ui`, `backend-api`, `data-migration-sync`.
