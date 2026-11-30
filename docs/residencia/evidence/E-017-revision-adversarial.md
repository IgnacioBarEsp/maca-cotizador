# Revisión adversarial de #123 «Construir Pedidos»

**Revisión:** rama `sdd/issue-123-build-orders`, HEAD `21bf085` (la app ya está versionada como 0.3.0), comparada con `origin/main`.
**Método:** inspección estática del diff, trazado de escenarios sobre Worker/D1 y almacenamiento local, revisión de pruebas y de las capturas/auditorías de E-017. Las mutaciones indicadas son mentales; no se alteró el repositorio.

## Validaciones ejecutadas

| Paquete | `npm test` | `npx tsc --noEmit` |
|---|---:|---:|
| `product/shared` | PASS — 9 archivos, 93 pruebas | PASS |
| `product/server` | PASS — 13 archivos, 108 pruebas | PASS |
| `product/app` | PASS — 28 archivos, 237 pruebas Vitest + 3 del script de exportación | PASS |

Que todo pase no refuta los hallazgos siguientes: faltan pruebas cruzadas de versiones, carreras reales y varias rutas negativas/físicas.

## Hallazgos

### Blocker — B-01. Un rollback al Worker anterior confirma el pedido pero pierde el anticipo

**Archivos:** `product/shared/src/protocol/types.ts:4,35-38`; `product/app/src/order/repository.ts:127-132`; `product/shared/src/protocol/engine.ts:308-345`; `origin/main:product/server/src/sync.ts:204-209,330-370`.

**Escenario concreto:** la app nueva convierte una cotización aceptada con anticipo durante un rollback. El pedido empieza en `confirmado`, estado que el Worker anterior sí admite. El anticipo viaja en `initialPayment`, campo que ese Worker desconoce: crea sólo el pedido y responde `applied`, sin el pago en `related`. El motor retira la intención del outbox y no exige ese `related`; el pago queda local con `seq = 0`, sin operación pendiente ni reintento posible. La app puede mostrar el saldo como cobrado mientras D1 y el otro teléfono nunca reciben el pago.

**Corrección sugerida:** negociar una versión/capacidad de conversión atómica y hacer que un Worker incompatible devuelva `protocol_unsupported`/`update_required`, nunca `applied`. Como defensa adicional, no reconocer `applied`/`duplicate` de una operación con `initialPayment` sin su pago canónico en `related`. Añadir una prueba con los artefactos reales app-nueva/Worker-anterior que compruebe pedido, pago y outbox.

### Major — M-01. No hay expand/contract ni adaptación de los registros del Worker anterior

**Archivos:** `origin/main:product/server/src/sync.ts:24-33,248-268,335-366`; `origin/main:product/server/test/simulator.ts:89-124`; `product/shared/src/domain/dictionary.ts:261-313,336-363`; `product/app/src/order/repository.ts:75-87`; `product/app/src/order/payments.ts:24-32`.

**Escenario concreto:** durante o después de un rollback se presentan cuatro fallos del mismo contrato: (1) una venta sin anticipo inicia en `pendiente_anticipo`, que el Worker viejo rechaza como `bad_state`; (2) una colisión resuelta por ese Worker devuelve `folioReview: 1`, el diccionario nuevo exige booleano y `readOrder` oculta todo el pedido; (3) su `delete` elimina `order_quote`, permitiendo otra conversión de la misma cotización; (4) pedidos antiguos con `state: 'nuevo'` o pagos con `reference` y sin los campos ahora obligatorios se filtran en la app y no admiten una actualización fusionada en el Worker nuevo. No existe migración/adaptador ni aviso de registros ilegibles.

**Corrección sugerida:** impedir escrituras nuevas contra el Worker incompatible durante rollback y mantener un objetivo de rollback que conserve `order_quote`. Inventariar los datos históricos y añadir una migración JSON auditada o un adaptador legacy para estados, `folioReview` y pagos; no inventar autores ni instantes. Mostrar un aviso para cualquier registro que siga sin poder leerse y probar fixtures históricos en ambas direcciones.

### Major — M-02. Corregir y volver a entregar reescribe la evidencia de la primera entrega

**Archivos:** `product/shared/src/domain/order.ts:36-54`; `product/server/src/sync.ts:257-281,536-546`; `product/app/src/order/state.ts:41-62`; contrato en `openspec/changes/archive/2026-11-30-build-orders/design.md:143,153`.

**Escenario concreto:** A registra una entrega; B retrocede a `listo` con motivo y vuelve a marcar `entregado`. El Worker exige correctamente que la nueva captura sea de B, pero sustituye en el mismo JSON `deliveredAt`, `deliveryCapturedAt` y `deliveryCapturedBy` de A. La prueba actual sólo comprueba que esos campos sobreviven al retroceso, no la segunda entrega. Se pierde la fecha efectiva/captura y el actor original que M5/Q1 ordenan preservar.

**Corrección sugerida:** hacer los eventos de entrega append-only o conservar explícitamente la entrega original y agregar otro evento de reentrega. Validar prefijo histórico y actor en el Worker y añadir la secuencia A entrega → B corrige → B reentrega.

### Major — M-03. La compuerta de QA puede dar PASS sin probar compatibilidad ni integridad del rollback

**Archivos:** `.github/workflows/deploy-qa.yml:71-80,118-186`; `openspec/changes/archive/2026-11-30-build-orders/readiness.json:162-186,343-356`.

**Escenario concreto:** el workflow exporta, despliega y sondea sólo `/health` y `/`. Ambas respuestas pueden ser 200 con B-01/M-01 presentes. El rollback reactivo de `:180-186` reactiva la versión anterior, pero no vuelve a comprobar pedidos, pagos, saldos, `order_quote`, `folios` o `payment_reversal`; tampoco hay una etapa app-vieja/Worker-nuevo y app-nueva/Worker-viejo.

**Corrección sugerida:** hacer obligatoria una matriz con los artefactos anterior y nuevo en ambas direcciones, incluidos registros legacy y anticipos. Añadir sondas autenticadas de conversión/pago y un ensayo de rollback que compare los invariantes antes de reanudar escrituras. La ausencia de secretos debe seguir siendo `SKIP`, nunca evidencia de compatibilidad.

### Major — M-04. Los campos desbordan 360 px y el gate responsivo/visual declara `passed` con contraevidencia

**Archivos:** `product/app/src/ui/OrderKit.tsx:101-107,143-148`; `docs/residencia/evidence/E-017/auditoria-dom.json:130-140,185-195,668-685`; `docs/residencia/evidence/E-017/05b-confirmar-sin-anticipo.png`; `openspec/changes/archive/2026-11-30-build-orders/readiness.json:56-75`.

**Escenario concreto:** la auditoría a 360 px registra 467 px para «Importe recibido» y 347 px para el motivo, nombre de receptor y hora, aunque el contenido útil es de 320 px. En `05b` el motivo aparece cortado al inicio/final y con el foco rectangular negro; en `04-anticipo.png` queda fuera `MXN`. La florista no puede releer el motivo o el importe completo antes de confirmar. Aun así, `responsive-check-when-configured`, `visual-check-when-configured` y `accessibility-check` figuran como `passed`; la referencia de accesibilidad habla además de 17 vistas frente a las 21 de E-017.

**Corrección sugerida:** permitir que el input se encoja (`minWidth: 0`, contención de fila/sufijo), probar foco y textos largos a 360 px y usar un foco visible de marca, no simplemente quitarlo. Añadir límites de desbordamiento por contenedor/viewport a la auditoría. Dejar esos checks como `pending` hasta corregir y documentar diferencias/resolución por vista y el recuento correcto.

### Major — M-05. El anticipo sugerido se presenta como si ya fuera dinero recibido

**Archivos:** `product/app/src/ui/OrderWizard.tsx:34-36,52-55,125-147`; `product/app/src/order/repository.ts:127`.

**Escenario concreto:** «Importe recibido» muestra el anticipo sugerido como `placeholder`, pero si la florista no escribe nada `paid` es `null`, no se envía pago y el pedido queda en `pendiente_anticipo`. Puede ver un importe dentro del campo, pulsar «Guardar venta» y creer que registró un cobro que no existe. El total con envío queda además oculto tras «Ver total y folio».

**Corrección sugerida:** dejar el campo vacío con una instrucción inequívoca («Escribe lo que recibiste») y poner la sugerencia fuera, en «Usar anticipo de $…». Mantener visible el total con envío antes de guardar y añadir una prueba UX del caso campo vacío/sugerencia visible.

### Major — M-06. «Confirmar con anticipo» abre el flujo contrario y obliga a un circuito evitable

**Archivos:** `product/app/src/order/state.ts:8-14`; `product/app/src/ui/OrderDetail.tsx:56-78`; `openspec/changes/archive/2026-11-30-build-orders/design.md:61-63,148`; `openspec/changes/archive/2026-11-30-build-orders/specs/product-orders/spec.md:97-100`.

**Escenario concreto:** sin un pago previo, el CTA «Confirmar con anticipo» abre una pantalla titulada «Confirmar sin anticipo» y exige un motivo; la acción coherente, «Anotar anticipo», queda secundaria. Para hacer lo que anuncia el CTA hay que entrar en esa pantalla contraria, elegir la acción secundaria, guardar el pago, volver y pulsar otra vez el CTA. La contradicción está tanto en la implementación como en el diseño/spec.

**Corrección sugerida:** revisar diseño y código: hacer «Anotar anticipo» la acción principal y «Continuar sin anticipo» una secundaria explícita. Tras guardar el anticipo, volver a una confirmación contextual del pedido sin repetir el recorrido.

### Major — M-07. La agenda se marca completa sin los datos operativos ni la prueba de componente citados

**Archivos:** `product/app/src/ui/OrdersScreen.tsx:30-46`; `product/app/src/order/agenda.test.ts:22-31`; `openspec/changes/archive/2026-11-30-build-orders/tasks.md:87-88`; `docs/residencia/11-acceptance-criteria.md:57,60-65`; `docs/residencia/ux/04-historias-de-usuario.md:61-65`.

**Escenario concreto:** con varios envíos en un turno, la tarjeta muestra foto, folio, estado, nombre, total, autoría y fecha, pero no modalidad, domicilio/recolección ni saldo. Hay que abrir cada pedido para saber adónde va y cuánto falta. La tarea 3.1 está `[x]` invocando CA-SEG-01/CA-PED-09, pero la prueba citada es sólo una función pura de filtro/orden; CA-SEG-01 exige componente y esos datos, y CA-PED-09 también exige componente. `Semana` sí está diferido y no se contabiliza aquí como defecto del piloto.

**Corrección sugerida:** mostrar modalidad, ubicación operativa abreviada y saldo derivado, con pruebas de componente para agenda y búsqueda por folio/sufijo. Si esos datos pertenecen al alcance completo y no al piloto, separar explícitamente la evidencia y dejar CA-SEG-01/CA-PED-09 pendientes en vez de marcar la tarea como completa.

### Major — M-08. El plan de cierre cierra issues cuyo alcance sigue diferido o incompleto

**Archivos:** `openspec/changes/archive/2026-11-30-build-orders/tasks.md:1,87-103,126-132`; `openspec/changes/archive/2026-11-30-build-orders/proposal.md:1,23-38,66-70`.

**Escenario concreto:** `tasks.md` dice que #123 cierra #55–#60 y #93–#96, y el cierre del PR repite ese rango. Sin embargo, la propuesta marca #55, #60, #94, #95 y #96 sólo como «Advances»; plataforma, resumen ampliado, reglas y avisos ampliados están pendientes de aprobación. Fusionar con ese texto cerraría automáticamente trabajo no entregado y contradiría el límite del piloto.

**Corrección sugerida:** limitar los «closes» a los issues realmente cerrados por el piloto (según la tabla de la propuesta) y usar «advances» para el resto. Mantener enlaces y fecha/aprobación de los pendientes; no cerrar #60 mientras CA-SEG-01 completo siga sin evidencia.

### Major — M-09. Las suites no detectan varias roturas de las reglas críticas que afirman cubrir

**Archivos:** `product/server/test/sync.test.ts:70-115`; `product/server/test/orders.test.ts:117-151`; `product/shared/test/order-dictionary.test.ts:25-32`; `product/app/src/order/state.test.ts:41-51`; `product/server/src/sync.ts:261-263,553-575`; `product/app/src/ui/OrderPayments.tsx:68`.

**Escenarios concretos y mutaciones supervivientes:**
- Quitar la unicidad física de `order_quote` no rompe la prueba de dos conversiones porque sincroniza A y después B; el precheck ya ve al ganador. La misma limitación existe para doble reversa. Quitar la protección local de `engine.ts:117-121` tampoco tiene una prueba con dos IDs de pedido para la misma cotización en el mismo store.
- Omitir `validateRecord` para pedidos en el Worker permite que una corrección sin motivo pase por `validateOrderChange`, que no vuelve a comprobar ese motivo; no hay una operación Worker negativa para «Entregado → Falta anticipo» sin motivo. Las pruebas compartidas cubren otra corrección y no esta integración.
- La tarea 2.2 declara campos/autoría por modalidad, pero no hay entrega positiva de envío: app y Worker usan recolección y shared sólo rechaza parentesco ausente.
- Quitar `balance <= 0` de «Liquidar restante» no rompe una prueba de componente.

**Corrección sugerida:** añadir carrera real antes de ambos batches para conversión/reversa, prueba local de dos IDs, operación Worker de corrección sin motivo, entrega positiva de envío con nombre/parentesco/autoría y prueba renderizada del botón deshabilitado. Mientras tanto, no presentar esas rutas como evidencia completa.

### Major — M-10. No se inspeccionan todas las superficies de privacidad exigidas por la spec

**Archivos:** `product/app/src/order/receipt.test.ts:21-46`; `product/app/src/ui/designContract.test.ts:94-103`; `product/app/src/platform/share.test.ts:31-43`; `product/app/src/order/notifications.test.ts:22-51`; `openspec/changes/archive/2026-11-30-build-orders/specs/product-orders/spec.md:136-152`; `docs/residencia/evidence/E-017-build-orders.md:26,67-69`.

**Escenario concreto:** una modificación puede renderizar `order.fields.address` en la tarjeta, añadir PII a una notificación nativa o dejar una notificación presentada tras revocar permiso y las suites seguir verdes: recibo comprueba proyección/texto, el contrato lee fuente, el PNG está mockeado y avisos usa una plataforma simulada. Edge sí aporta inspección manual del PNG, pero S21, avisos físicos y pantalla bloqueada siguen abiertos en E-017. **No encontré una fuga directa en la proyección o el payload actual; el hallazgo es la cobertura obligatoria ausente.**

**Corrección sugerida:** renderizar la tarjeta con centinelas, capturar e inspeccionar el PNG real en Edge/S21 y observar el contenido completo de notificaciones programadas/presentadas, metadatos, canal Android, pantalla bloqueada y limpieza al salir/revocar. Mantener 2.4/4.3/5.2 abiertos hasta tener esa evidencia.

### Major — M-11. Una conversión rechazada porque la cotización fue borrada desaparece sin revisión visible

**Archivos:** `product/server/src/sync.ts:389-399`; `product/shared/src/protocol/engine.ts:308-345`; `product/app/src/shell/useSession.ts:274-295`; `product/app/src/shell/Root.tsx:156`; `product/app/src/ui/saveStatus.ts:17-25`.

**Escenario concreto:** A convierte offline una cotización aceptada sin anticipo. Antes de que A sincronice, otra operación autenticada borra esa cotización en D1 sin crear un pedido. El Worker encuentra la baja y devuelve `gone` con `record: null`. Como el `gone` sólo se convierte en `failed` para pagos o conversiones con `initialPayment`, esta conversión sale del outbox, el pedido local se reemplaza por un tombstone sin campos y no queda conflicto/fallo para revisión. `useSession` guarda el contador `gone`, pero la interfaz de avisos cuenta sólo `failed + conflicts`; con cero pendientes puede mostrar «Todo guardado». La venta capturada desaparece sin una copia durable de la operación ni acción de recuperación.

**Corrección sugerida:** tratar `gone` de cualquier `order create` como una captura rechazada durable, conservar todos sus campos en una bandeja de revisión y ofrecer recuperación/reintento explícito antes de descartarla. Añadir una prueba de dos clientes para baja de cotización → sincronización de conversión, con y sin anticipo y tras reinicio.

### Minor — m-01. Persisten controles genéricos que el contrato visual proscribe

**Archivos:** `product/app/src/ui/OrderDetail.tsx:82-86`; `product/app/src/ui/ClientsScreen.tsx:185-194`; `product/app/src/ui/kit.tsx:498-507,745`; `docs/residencia/evidence/E-017/10f-corregir-estado.png`; `docs/residencia/evidence/E-017/12-ficha.png`; `docs/residencia/ux/07-contrato-visual.md:16,31-38`.

**Escenario concreto:** corregir estado muestra cinco botones `quiet` apilados sin semántica de selección; la ficha usa iconos decorativos en círculos. Son las listas/formularios genéricos que el contrato ordena evitar, sin una diferencia justificada en E-017.

**Corrección sugerida:** usar filas de papel con separadores, estado seleccionado y semántica de radios para correcciones; crear una variante editorial de fila de cliente sin círculos decorativos.

### Minor — m-02. Mostrador puede obligar a atravesar un paso «Destinatario» vacío

**Archivos:** `product/app/src/ui/OrderWizard.tsx:15,72-74,111-123`; `docs/residencia/ux/04-historias-de-usuario.md:80-83`.

**Escenario concreto:** en una recolección sin tarjeta ni otra persona que recoja, todos los datos del segundo paso son opcionales, pero hay que pulsar «Continuar» en esa pantalla para llegar al anticipo. Es un paso sin valor en la venta rápida.

**Corrección sugerida:** omitir ese paso cuando no aplica y ofrecer «Añadir tarjeta o quien recoge» como acción opcional en el paso pertinente; conservar el flujo completo cuando sí se necesiten esos datos.

### Minor — m-03. Errores técnicos pueden llegar literalmente a la florista y escapan al vocabulario probado

**Archivos:** `product/app/src/shell/useSession.ts:256-266,364`; `product/app/src/ui/DeviceScreen.tsx:61`; `product/app/src/storage/indexeddb-store.ts:164-170,245-246`; `product/app/src/ui/vocabulary.test.ts:8-32,50-59`.

**Escenario concreto:** una configuración incompleta puede mostrar `EXPO_PUBLIC_FIREBASE_API_KEY` y «compilación»; un fallo local puede propagar `Duplicate operation id …`, `outbox` o «no está en el outbox». El test no analiza `indexeddb-store.ts` y descarta literales enteramente en minúsculas, por lo que permanece verde.

**Corrección sugerida:** traducir todos los errores inesperados a recuperación comprensible y dejar los detalles en diagnóstico. Incluir las fuentes de almacenamiento y casos negativos basados en mensajes reales. La tarea 4.4 sigue `[ ]`, así que no se cuenta como evidencia falsificada.

### Minor — m-04. Los PNG compartidos quedan fuera del almacén cifrado sin borrado controlado

**Archivos:** `product/app/src/platform/share.native.ts:23-43`; `product/app/src/ui/OrderReceiptScreen.tsx:32-42`; `product/app/src/shell/useSession.ts:285-290`.

**Escenario concreto:** después de compartir un comprobante con importes/foto autorizada, `shared = true` impide que `release()` llame a `releaseCapture`. Cerrar sesión o revocar borra base y credencial, pero no ese PNG temporal; permanece hasta que el SO decida limpiarlo.

**Corrección sugerida:** registrar los temporales y aplicar borrado diferido seguro para la app receptora, por ejemplo al siguiente arranque y al olvidar/revocar datos, probar que el archivo sigue disponible durante el compartir sin retenerlo indefinidamente.

### Minor — m-05. E-017 afirma enlaces válidos pero contiene una imagen rota

**Archivos:** `docs/residencia/evidence/E-017-build-orders.md:24,54`; destino inexistente `docs/residencia/evidence/E03798-s2.png`.

**Escenario concreto:** la fila «Entregado · moño» enlaza `E03798-s2.png`, que no existe; el archivo real está en `E-017/landing-03798-s2.png`. Esto contradice el barrido de 299 referencias locales válidas declarado en la línea 24.

**Corrección sugerida:** corregir el enlace y repetir el barrido incluyendo imágenes Markdown; registrar el resultado real.

### Minor — m-06. El engine permite borrar localmente un pago append-only

**Archivos:** `product/shared/src/protocol/engine.ts:152-177`; `product/app/src/order/payments.ts:24-32`; `product/shared/src/domain/dictionary.ts:365-374`.

**Escenario concreto:** con un pago de $100 que liquida un pedido, la API pública `engine.remove('payment', id)` crea un tombstone y un `delete` en outbox porque `remove` carece de la guarda `isAppendOnly` que sí tienen `create`/`update`. Mientras el teléfono sigue offline, `readPayments` excluye el pago y el saldo vuelve incorrectamente a $100. Al sincronizar, el Worker rechaza `kind_not_allowed` y restaura el registro remoto. La UI actual no llama esta ruta, de ahí la clasificación Minor.

**Corrección sugerida:** rechazar entidades append-only al inicio de `remove`, antes de escribir, y probar que no aparecen tombstone ni operación en outbox.

### Minor — m-07. La suma de pagos safe-integer puede perder centavos al agregarse

**Archivos:** `product/shared/src/domain/order.ts:57-59`; `product/app/src/order/payments.ts:35-37`; `product/shared/src/domain/dictionary.ts:304-313,361-363`; `product/shared/test/order.test.ts:16-20`.

**Escenario concreto:** con `totalCents = 1` y dos pagos válidos de `Number.MAX_SAFE_INTEGER`, el saldo exacto es `-18_014_398_509_481_981`, pero la suma con `number` devuelve `-18_014_398_509_481_980`: un centavo de error y un resultado fuera del rango seguro. Cada pago cumple el diccionario y el Worker conserva ambos; saldo, «Pagado de más» y comprobante pueden ser incorrectos. Es Minor por lo extremo del importe, pero el contrato actual lo admite.

**Corrección sugerida:** agregar con `BigInt` y formatear sin volver a `number`, o fijar un límite de negocio que garantice una suma segura. Añadir el caso de dos pagos máximos a las pruebas.

### Question — Q-01. «Saldo no negativo» no es la invariante aprobada y las pruebas fijan lo contrario

**Archivos:** `openspec/changes/archive/2026-11-30-build-orders/design.md:65-68,142`; `openspec/changes/archive/2026-11-30-build-orders/specs/product-orders/spec.md:102-104,127-130`; `product/shared/test/order.test.ts:16-20`; `product/app/src/order/payments.test.ts:20-30`; `product/app/src/order/payments.ts:53-62`.

**Escenario concreto:** dos pagos de 750 y 550 contra un total de 1000 producen deliberadamente `-300`; la UI debe decir «Pagado de más». Incluso dos capturas normales secuenciales en el mismo teléfono están aceptadas por las pruebas, no sólo el caso concurrente. Cambiar `orderBalance` a `Math.max(0, …)` haría fallar las pruebas, como debe ser para la regla actual.

**Decisión necesaria/corrección sugerida:** confirmar si se permite cualquier sobrepago manual o sólo el resultante de concurrencia. Si sólo éste, cambiar código y pruebas que hoy fijan lo contrario; si cualquiera, sustituir en la revisión «saldo no negativo» por «no ocultar/descartar sobrepago y desactivar Liquidar restante con saldo ≤ 0».

### Question — Q-02. «Dueño» necesita distinguir autoría de aislamiento entre negocios

**Archivos:** `product/server/migrations/0001_init.sql:29-40`; `product/server/src/sync.ts:82-86,313-327,389-396`; `product/server/test/sync.test.ts:70-115`.

**Escenario concreto:** B puede convertir una cotización de A o anotar un pago en su pedido; el Worker escribe correctamente a B como autor. `records` no tiene `workspace_id` y pull entrega el conjunto compartido. Si A/B son las dos socias del mismo espacio, es colaboración prevista y no IDOR; si «otra cuenta» significa otro negocio, no existe frontera de tenant.

**Decisión necesaria/corrección sugerida:** documentar y probar explícitamente el workspace compartido, o introducir `workspace_id`, membresías y filtros en pull/lecturas/conversión/actualización/pagos. Comparar sólo `createdBy` no es la solución porque rompería la colaboración prevista.

### Question — Q-03. D-049 es coherente con D-027 en el canal, pero «demás defaults» no es auditable

**Archivos:** `docs/residencia/03-decisions.md:47,121-124`; `openspec/changes/archive/2026-11-30-build-orders/tasks.md:11-12`.

**Escenario concreto:** D-027 ya declara que D-049 sustituye la decisión sobre el formulario, por lo que no hay contradicción sustancial entre enviarlo ahora y la política anterior. Sin embargo, la tarea 0.2 añade horarios, corte, estados, alcance y «demás defaults» sin enlazar el cuestionario o cerrar la lista. No se puede comprobar que el formulario siga limitado a lo que únicamente MACA puede decidir.

**Decisión necesaria/corrección sugerida:** enlazar una versión sanitizada del cuestionario o enumerar los elementos, con responsable/fecha. Marcar como antecedente la frase principal de D-027 «No se envía el Google Form» y cruzar el canal remoto también en las referencias pendientes.

## Mutaciones mentales de las tres reglas solicitadas

| Regla | Resultado del análisis |
|---|---|
| No convertir dos veces | **Fuerte en la segunda sincronización secuencial del Worker:** quitar el `INSERT INTO order_quote` de `server/src/sync.ts:462` rompería `server/test/sync.test.ts:83-90` y `orders.test.ts:86-87`. **Cobertura incompleta para la carrera física y la guarda local**, por los mutantes supervivientes de M-09. |
| Saldo | **Fuerte para la regla efectivamente aprobada:** limitar el saldo a cero rompería `shared/test/order.test.ts:18` y `app/src/order/payments.test.ts:25`; reversa y saldo cero también están afirmados. **No existe una regla “saldo no negativo”; ver Q-01.** La integración de dos dispositivos de `sync.test.ts:92-115` conserva dos pagos, pero no llega a sobrepago ni calcula el saldo. |
| Transición inválida | **Fuerte en dominio para cancelar Entregado:** quitar `from !== 'entregado'` de `shared/src/domain/order.ts:53` rompería `shared/test/order.test.ts:12`, y la misma función alimenta app/diccionario/Worker. **Débil para Entregado → Falta anticipo sin motivo en el Worker:** no hay ese caso extremo a extremo y la desconexión de `validateRecord` sobrevive, como se detalla en M-09. |

## Comprobaciones que sí resistieron el ataque

- El Worker nuevo liga dispositivo y autores a la identidad autenticada; protege campos inmutables/servidor, coteja el snapshot heredado y usa parámetros SQL. No encontré inyección directa de campos desconocidos.
- La conversión/pago/reversa y las guardas de borrado usan batches transaccionales e índices únicos; las pruebas de guarda intercalan escrituras antes del batch. La venta de mostrador con anticipo medida por `budget.test.ts` se mantiene dentro de la reserva de 12 sentencias.
- La proyección del comprobante es allowlist y los avisos actuales contienen sólo conteo/ordinal; Android usa visibilidad `PRIVATE`. No encontré PII real, correos, URLs de QA, tokens ni llaves privadas en el diff/capturas revisados; los datos visibles son ficticios.
- Los objetivos interactivos registrados en las dos auditorías tienen mínimo 48 px; el defecto comprobado es el desbordamiento, no un target menor.
- El turno de lunes desde 12:30 está representado en la captura y el cálculo de fecha/turno usa el calendario local; no encontré una regresión en ese caso.
- Las tareas físicas/QA abiertas están declaradas honestamente en E-017; no se han convertido esos pendientes en hallazgos de evidencia falsa. La versión 0.3.0 de `21bf085` también resuelve la ambigüedad de artefacto que existía en el commit anterior.

**Veredicto: NO APTO para cerrar el piloto — 1 Blocker y 11 Majors; primero hay que impedir la pérdida de anticipos en rollback y corregir/reverificar los Majors.**

## Correcciones aplicadas

| ID | Commit | Evidencia |
|---|---|---|
| B-01 | `5cfd247` | La app pausa escrituras sin `orders-v1`, el Worker anterior rechaza el sobre 2 en rollback y las cotizaciones siguen con el 1. `repository.test.ts` deja en revisión `applied` y `duplicate` sin el anticipo canónico, incluso al reabrir. |
| M-01 | `5cfd247` | Inventario D1 de solo lectura, 4 pedidos y 6 pagos activos con cero formatos antiguos. Prueba de conteo de registros ilegibles y cotización con el protocolo de v0.2.1 contra el Worker nuevo. |
| M-02 | `ec5605b` | `orders.test.ts` y `state.test.ts` conservan entrega de A, corrección de B y segunda entrega de B con nombre, relación y autores. El Worker rechaza cambiar la primera entrada. |
| M-03 | `5cfd247`, `d419b7c` | Matriz en pruebas, restauración del 29 de noviembre registrada en E-017 y sondas autenticadas en `debt-a8e9fbcb0db3`. El ensayo de invariantes de datos sigue pendiente. |
| M-04 | `f706a27`, `d419b7c` | Fila con ancho mínimo 0, sufijo contenido, foco dorado y casos negativos de auditoría DOM. La auditoría anterior tenía 21 vistas. Accesibilidad, visual y responsivo siguen pendientes de capturas nuevas. |
| M-05 | `f706a27` | `OrdersComponents.test.ts` renderiza el importe vacío con pista 0.00 y la sugerencia fuera del campo. El total con envío permanece sobre Guardar. |
| M-06 | `f706a27` | «Anotar anticipo» vuelve a «Confirmar pedido» y «Continuar sin anticipo» abre el motivo explicativo. El diseño y la spec describen ambos caminos. |
| M-07 | `f706a27`, `d419b7c` | Agenda renderizada para recolección, colonia abreviada y saldo, con búsqueda por folio base y sufijo. El componente excluye el domicilio completo. |
| M-08 | `d419b7c` | Propuesta, tareas y borrador de PR usan la misma lista de cierres. #60 va en avances hasta la evidencia completa de CA-SEG-01. |
| M-09 | `ec5605b`, `f706a27` | Carreras D1 antes de ambos lotes, dos IDs locales, retroceso sin motivo rechazado, entrega positiva de envío y «Liquidar restante» deshabilitado en el árbol renderizado. Fallaron los tres mutantes de guarda local, corrección sin motivo y doble reversa. |
| M-10 | `e896146`, `d419b7c` | Vista de cotización y comprobante con centinelas, texto de proyección pública, payload completo en el adaptador nativo y limpieza de avisos. PNG real y pantalla bloqueada pendientes de repetir en S21. |
| M-11 | `5cfd247`, `ec5605b` | Dos clientes y reinicio con y sin anticipo prueban que un `gone` queda como captura en revisión. Pedidos permite abrir un nuevo borrador desde ella o descartarla con confirmación. |
| m-01 | `f706a27` | Corrección con filas de papel de tipo radio. La ficha usa la fila editorial sin íconos decorativos. App y TypeScript en verde. |
| m-02 | `f706a27` | Mostrador en recolección propia salta destinatario. «Añadir tarjeta o quien recoge» conserva el camino opcional. App y TypeScript en verde. |
| m-03 | `f706a27` | `floristError.test.ts` y el vocabulario cubren mensajes de almacenamiento, minúsculas y la configuración de cuenta. |
| m-04 | `e896146` | `share.native.test.ts` comprueba disponibilidad durante la entrega, limpieza al vencer el plazo y al olvidar la cuenta, y cancelación sin copiar. |
| m-05 | `d419b7c` | No se reprodujo. La fila ya apuntaba a `E-017/landing-03798-s2.png` en `21bf085`. Se comprobaron 84 referencias de imágenes y 6 enlaces locales sin faltantes. |
| m-06 | `5cfd247` | `payments.test.ts` rechaza borrar un pago local sin tombstone ni escritura pendiente adicional. |
| m-07 | `ec5605b` | Los tests fijan el resultado exacto de dos pagos máximos y lo formatean sin volver a `number`. Se conserva el tope seguro por pago. |
| Q-01 | `ec5605b`, `f706a27` | Invariante aclarada en diseño y spec. Se conservan sobrepagos manuales y concurrentes en centavos exactos. Se deshabilita «Liquidar restante» para saldo cero o negativo. |
| Q-02 | `d419b7c`, `ec5605b` | Diseño explicita un negocio aislado por lista de cuentas MACA y la autoría independiente. La prueba usa dos cuentas autorizadas sobre un mismo pedido. |
| Q-03 | `d419b7c` | D-049 y la tarea 0.2 enumeran las mismas confirmaciones, el canal remoto y el responsable. La aprobación sigue pendiente de MACA. |
| S21 | `f706a27`, `e896146`, `d419b7c` | Etiquetas del anillo encima del importe, pista 0.00 y un botón «Compartir». APK arm64 local y 16 KB verificados. La auditoría real de Edge a 360 px y la prueba física de v0.3.1 quedan pendientes. |

Validación final: 93 pruebas Shared, 114 Worker y 273 App contando los scripts en Node. TypeScript pasó en los tres paquetes. OpenSpec estricto, deuda, paridad de Project OS y exportación web pasaron. El APK local pasó alineación ELF y ZIP en 21 bibliotecas. La nueva auditoría interactiva a 360 px no llegó a abrir la página y la revisión automática bloqueó ejecutar Edge sin interfaz con un perfil de prueba. Las pruebas automatizadas de componentes y los casos negativos de geometría son la evidencia disponible hasta repetir las capturas.

## Verificación posterior

- M-04 pasó en Edge con 21 vistas a 360 × 800, seis comprobaciones después de Tab y cero incidencias. [Cierre en Edge](E-017-build-orders.md#verificación-de-cierre-en-edge).
- M-10 tiene evidencia del comprobante real con imagen y pie en WhatsApp y de programación nativa. La entrega del aviso en pantalla bloqueada permanece como comprobación manual 4.3b. [S21 v0.3.1](E-017-build-orders.md#galaxy-s21--release-v031).
- M-03 tiene matriz de compatibilidad, restauración operativa de QA y un ensayo local que alternó los dos artefactos Worker sobre el mismo D1 ficticio, con registros e índices idénticos. También pasó la exportación e importación a un D1 local vacío. [Rollback local](E-017/rollback-worker-local.txt) · [Respaldo local](E-017/restauracion-d1-local.txt).

Estado de las correcciones de implementación tras la verificación posterior. **0 Blockers y 0 Majors abiertos.** Las comprobaciones manuales pendientes y sus límites se registran en E-017 y en readiness.
