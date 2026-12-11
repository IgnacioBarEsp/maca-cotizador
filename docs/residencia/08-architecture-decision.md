# ADR-001 — Arquitectura universal de producción para MACA

- **Estado:** **Aprobado** el 3 de octubre de 2026. Se propuso el 30 de septiembre y se actualizó del 1 al 3 de octubre con los micro-spikes y las correcciones de la revisión adversarial independiente (E-009). Se cumplieron sus dos condiciones:
  - la evidencia de los micro-spikes en [E-009](evidence/E-009-production-architecture-spikes.md);
  - la aprobación de Ignacio en [#88](https://github.com/IgnacioBarEsp/maca-cotizador/issues/88#issuecomment-5976333683).
- **Actualización posterior:** el 4 de octubre de 2026, D-042 sustituyó en parte la activación de los perfiles de evidencia (sección 8) en #103. La decisión de arquitectura no cambió.
- **Fecha de verificación de los hechos externos:** 30 de septiembre y 1 de octubre de 2026 (sección 15). Si un proveedor cambia un límite, un precio o un término, la decisión afectada se revisa en un change nuevo.
- **Decide:** plataforma, distribución, almacenamiento local, servidor, identidad, sincronización, imágenes, respaldos, costos, perfiles de evidencia y herramientas.
- **Fuentes del repositorio:**
  - [discovery técnico](07-technical-discovery.md), con los insumos 1 a 10 y los gates 1 a 11;
  - [decisiones](03-decisions.md) D-001 a D-031, más D-032 a D-041 de este ADR y D-042, que sustituye en parte la activación de los perfiles de D-038 (sección 8);
  - [requisitos](02-requirements.md);
  - las evidencias [E-004](evidence/E-004-expo-universal-sync-spike.md), [E-006](evidence/E-006-physical-expo-platform-validation.md), [E-007](evidence/E-007-maca-process-reconciliation.md) y [E-009](evidence/E-009-production-architecture-spikes.md).
- **Escalamiento:** [09-scaling-path.md](09-scaling-path.md).
- **Privacidad:** este documento no contiene datos de MACA, secretos ni identificadores de cuentas.

## 1. Contexto

- **Quién lo usa:**
  - solo Mayra y Stephanie, con capacidades equivalentes (D-003);
  - en Android, iPhone, la web en computadora y celular, y la tablet donde hoy cotizan;
  - a lo mucho, algún cliente consulta el catálogo, que es una posibilidad condicionada (#74).
- **Volumen:** cientos o pocos miles de registros, y unas cuantas fotos al día.
- **Quién lo construye:** una sola persona, con 500 horas oficiales y entrega el 18 de diciembre de 2026. Ignacio no domina estas tecnologías y un asistente de IA lo apoya. Por eso conviene:
  - un solo lenguaje, TypeScript;
  - SQLite en los dos lados;
  - pocas cuentas.
- **Promesas que no se recortan (D-024):**
  - Android, iPhone y web con trabajo sin conexión (D-002);
  - cuentas equivalentes (D-003);
  - la semántica de D-010;
  - avisos locales (D-015);
  - folio (D-016);
  - privacidad y retención (D-019, D-029);
  - seguridad del dispositivo (D-020);
  - web sin conexión acotada (D-021);
  - operación a nombre de MACA (D-023).

## 2. Criterios de decisión, en orden

1. **Cumplir las promesas** sin recortes y con mecanismos verificables.
2. **Costo base de USD 0, sin tarjeta.** La única excepción es la cuenta Apple, que decide MACA.
3. **Que una persona nueva en estas tecnologías pueda terminarlo:** un lenguaje, SQLite en los dos lados, pocas cuentas y poca operación.
4. **Privacidad y propiedad de los datos de MACA:** las cuentas son suyas, los datos se pueden exportar y la retención es aplicable.
5. **Que MACA pueda operarlo sin un técnico:** un panel de estado y un runbook, con una revisión periódica del consumo en el panel de Cloudflare (09).
6. **Salida y escalamiento documentados** para cada componente.

## 3. Decisión

| Pieza | Decisión |
|---|---|
| Plataforma | Expo SDK 57, con versiones exactas fijadas hasta la entrega y *development builds*. SDK 58 queda para después. |
| Distribución | <ul><li>Android: APK.</li><li>iPhone: ad hoc mediante EAS, en la cuenta Apple de MACA.</li><li>Web: servida por el mismo Worker, en el mismo origen que la API.</li><li>Cambios de JavaScript: EAS Update.</li></ul> |
| Datos locales | <ul><li>Móvil: SQLite con SQLCipher.</li><li>Web: IndexedDB, con los campos y metadatos cifrados con una llave derivada de una frase de acceso.</li></ul>Los dos van detrás de la interfaz `RecordStore`, con una sola suite de contrato. |
| Servidor | Un Cloudflare Worker con D1 (datos y `change_log` sin contenido) y Workers KV (imágenes, respaldos cifrados y registro de borrados). |
| Identidad | Firebase Auth solo para comprobar la contraseña al vincular un dispositivo, por REST. El Worker emite una credencial por dispositivo, con revocación y caducidad de 30 días aplicadas en el servidor. El allowlist tiene las dos cuentas de MACA. Una tercera cuenta para una tablet compartida cambiaría D-003 y D-014, y la decide MACA (sección 13). |
| Sincronización | Protocolo propio v1 (sección 5.2), verificado con un simulador de convergencia en CI y con pruebas contra D1 real. |
| Respaldo | <ul><li>Respaldo lógico diario por páginas hacia KV, desde un Workflow con bindings y sin token de API.</li><li>Cada copia se cifra con la llave pública de MACA, así que el Worker no puede leerla.</li><li>30 copias diarias y 12 mensuales sin datos personales.</li><li>Time Travel de 7 días.</li><li>Restauración en una base nueva, con rotación de época.</li><li>Exportación del negocio desde la app.</li></ul> |
| Costo | USD 0 al mes. Ningún servicio pide tarjeta. La cuenta Apple (USD 99 al año) la decide MACA. |

## 4. Opciones consideradas

### 4.1 Servidor, datos e identidad

| Opción | Costo y límites del plan gratuito | Riesgo principal | Resultado |
|---|---|---|---|
| **Cloudflare Workers + D1 + KV, con Firebase Auth al vincular** | <ul><li>Workers: 100 mil peticiones al día y 10 ms de CPU.</li><li>D1: 500 MB por base, 5 millones de filas leídas y 100 mil escritas al día, Time Travel de 7 días y 50 consultas por invocación. El diseño cuenta cada sentencia de un lote, que es la lectura conservadora del límite.</li><li>KV: 1 GB, 100 mil lecturas y mil escrituras al día.</li></ul>Ninguno pide tarjeta, y los límites fallan en lugar de cobrar. | Protocolo y backend propios. Se mitiga con spikes, el simulador y pruebas de contrato. | **Elegida** |
| Supabase Free | Base Postgres con autenticación incluida. | **Pausa los proyectos tras una semana sin actividad y no incluye respaldos automáticos.** | Descartada |
| Vercel Hobby | Funciones y almacenamiento gratuitos. | **Solo permite uso personal, no comercial.** | Descartada |
| MongoDB Atlas M0 | Base gratuita de 512 MB. | **Sin respaldos.** Device Sync y la Data API llegaron a fin de vida el 30 de septiembre de 2025. | Descartada |
| Cloudflare con contraseñas propias en el Worker | Sin dependencia de Firebase. | Derivar contraseñas consume CPU (10 ms por invocación), y hay más superficie que mantener: restablecimiento por correo y protección contra fuerza bruta. | Descartada |
| PowerSync u otro motor de sincronización | Sincronización resuelta. | **El plan gratuito desactiva los proyectos tras una semana sin actividad**, y el plan Pro cuesta desde USD 49 al mes. Además, la semántica de D-010, D-013 y D-016 se tendría que forzar. | Descartada |
| Firestore con su modo sin conexión | Sin servidor propio. | Otro modelo de datos y reglas de seguridad complejas. Los pagos solo por anexión y el folio no son naturales en Firestore. | Descartada |
| Motor de sincronización de PlanearIA, tal cual (código propio de Ignacio, revisado el 1 de octubre de 2026) | Probado en producción por Ignacio: cola por entidad, subida inmediata tras cada cambio y sondeo cada 12 s, que hacen que el cambio se vea casi al instante. | <ul><li>**Descarga la lista completa de cada entidad** (hasta 500 elementos) en cada ciclo. Con 12 s de sondeo serían unos 3,000 registros por consulta y decenas de millones al día, muy por encima de los 5 millones de lecturas diarias de D1 Free.</li><li>Resuelve conflictos con la hora del dispositivo (`fechaModificacion`) y reemplaza el documento completo, lo que contradice D-010.</li><li>Su backend usa Vercel y MongoDB, que ya se descartaron.</li></ul> | **Se adopta su orquestación y no su capa de datos:** subida inmediata tras cada cambio, sondeo cada 12 s en primer plano, sincronización al arrancar, al volver al frente y al reconectar, ejecuciones concurrentes compartidas, clasificación de errores y avisos de estado sin saturar. Los datos siguen el protocolo v1 de la sección 5.2. |

### 4.2 Datos locales en la web

| Opción | Riesgo | Resultado |
|---|---|---|
| **IndexedDB, con service worker, pestaña única y modo de pantalla de inicio en iPhone** | No tiene consultas SQL; con pocos datos, las consultas en memoria bastan. | **Elegida.** En el Chromium del panel pasó la suite de contrato, el arranque sin red y la recarga con pendientes. En Chrome Android, el arranque sin red está pendiente (E-009). |
| **WebCrypto con una llave derivada de una frase de acceso** (PBKDF2-SHA-256 de 600 000 iteraciones y AES-GCM) | <ul><li>Si alguien copia el perfil del navegador, puede intentar adivinar la frase sin conexión. Una GPU actual prueba del orden de 10^4 claves por segundo, así que un PIN de 6 dígitos caería en minutos. Por eso se exige una frase de al menos 10 caracteres con letras (revisión N5).</li><li>Olvidar la frase obliga a borrar los datos locales y volver a vincular.</li></ul> | **Elegida para cifrar los campos y metadatos en IndexedDB** (D-020, revisión adversarial A3). La llave no se guarda: vive en memoria mientras la pestaña está abierta. Prototipo y 14 pruebas en E-009. |
| WebCrypto con una llave guardada en el navegador | La llave quedaría junto a los datos: daría una falsa sensación de cifrado. | Descartada. |
| `expo-sqlite` en web | Está en alfa en SDK 57, da acceso exclusivo por pestaña y necesita COOP/COEP, y WebKit no permite el aislamiento que requiere. | Descartada. Se reevalúa después de la entrega. |

### 4.3 Distribución

| Opción | Riesgo | Resultado |
|---|---|---|
| **APK en Android, ad hoc en iPhone y web desde el Worker** | El perfil ad hoc de iPhone se renueva cada año, y la verificación de desarrolladores de Android llega en 2027. | **Elegida**, con un runbook y avisos de vencimiento. |
| Google Play y App Store no listada | Revisión de las tiendas, aviso de privacidad público y más tiempo. | Queda como ruta de escalamiento. |
| TestFlight | Los builds caducan a los 90 días y también requiere la cuenta Apple. | Descartada para la operación diaria. |

### 4.4 Respaldo

| Opción | Riesgo | Resultado |
|---|---|---|
| **Respaldo lógico por páginas desde un Workflow: lee D1 con su binding y escribe trozos cifrados en KV** | Cada paso del Workflow tiene 10 ms de CPU, así que se pagina de 500 en 500 filas. Cifrar un trozo con AES-GCM cuesta muy poco CPU. | **Elegida.** No requiere un token de API dentro del Worker, todo queda en la cuenta de MACA, y las copias solo se pueden leer con la llave privada de MACA (sección 5.5). |
| Exportación REST de D1 desde un Workflow | Necesita un token de API de cuenta guardado en el Worker; un token así puede administrar y borrar bases. | Descartada por seguridad. |
| `wrangler d1 export` desde GitHub Actions | Exige un token de Cloudflare fuera de Cloudflare y otra cuenta que operar. | Queda como plan B documentado. |
| R2 | **Habilitarlo pide registrar un método de pago, y cobra sin tope** al exceder el plan gratuito. | Queda como escalamiento (09). |

## 5. Diseño elegido

### 5.1 Cliente

- **Almacenamiento:**
  - `RecordStore` tiene tres adaptadores que pasan la misma suite de contrato: memoria, IndexedDB y SQLCipher.
  - Cada método es atómico, y el outbox se ordena por una columna local, nunca por el reloj del teléfono.
  - Un tombstone purga, en la misma transacción, los conflictos y las operaciones fallidas de ese registro (D-019).
- **Móvil:**
  - la llave de SQLCipher es aleatoria, de 256 bits, y vive en SecureStore con `WHEN_UNLOCKED_THIS_DEVICE_ONLY` y sin `requireAuthentication`;
  - si la llave falta, la base se borra, el dispositivo se vincula de nuevo y hace un pull completo, y la usuaria recibe un aviso;
  - una base nueva, por reinstalación, nunca reutiliza una credencial anterior;
  - `allowBackup` está en false;
  - la pantalla se bloquea con PIN o biometría al abrir y tras 5 minutos en segundo plano;
  - **si el teléfono no tiene bloqueo de pantalla, la app pide configurarlo y no vincula ni muestra datos hasta tenerlo** (en el spike solo muestra un aviso; revisión A17);
  - **al revocar, se borran el archivo cifrado y su llave**, no solo las filas (revisión A17).
- **Web:**
  - exportación `single` y un service worker de Workbox que precarga la app; las API y las imágenes nunca se guardan en caché;
  - **los campos y los metadatos se cifran en IndexedDB** con una llave derivada de una frase de acceso de al menos 10 caracteres con letras (PBKDF2-SHA-256 de 600 000 iteraciones y AES-GCM). Los ids, las revisiones y los números de secuencia quedan legibles para indexar;
  - al abrir la app se pide la frase, y la llave solo vive en memoria mientras la pestaña está abierta;
  - tras 5 minutos de inactividad aparece un bloqueo de pantalla: la llave sigue en memoria y la sincronización continúa, así que la latencia de unos 12 s se mantiene. Al cerrar la pestaña o el navegador la llave se borra (revisión N6);
  - una frase olvidada obliga a borrar los datos locales y volver a vincular; se pierde lo que no se sincronizó, y la app lo advierte;
  - antes de vincular, la app comprueba que el navegador permite el service worker y el almacenamiento. Si no lo permite, por ejemplo con un `SecurityError`, avisa y no vincula (sección 12);
  - se pide `persist()` y se muestra el resultado;
  - una sola pestaña activa (`navigator.locks`);
  - en iPhone, vincular y trabajar sin conexión solo se permite en modo de pantalla de inicio;
  - CSP estricta, sin scripts de terceros.
- **Escrituras locales:** nunca esperan a la red. El motor de producto libera su turno durante las peticiones. En el spike, una escritura espera a que termine la sincronización en curso (revisión A22).
- **Avisos (D-015):**
  - ventana de 7 días, con 60 avisos como máximo (por el límite de 64 de iOS), más un resumen diario;
  - se recalculan después de cada sincronización y al abrir;
  - el texto de la pantalla de bloqueo es genérico;
  - en la web solo hay alertas dentro de la app.
- **Imágenes (D-022):**
  - se comprimen a 400 KB como máximo, hasta 3 por cotización;
  - KV las guarda con una clave del servidor y se sirven con URL firmadas por HMAC de 10 minutos;
  - las de referencia se purgan a los 30 días de la entrega, salvo que pasen al catálogo.

### 5.2 Protocolo de sincronización v1

| Información | Política |
|---|---|
| Materiales, ajustes y ficha de cliente | Cambios por campo; gana el último cambio que acepta el servidor, sin confiar en el reloj del dispositivo. |
| Cotización y pedido | Revisión protegida: se aceptan si coincide la revisión esperada o si la operación encadena sobre la anterior del mismo dispositivo (`prevOpId`). Así las ediciones sin conexión no chocan consigo mismas. |
| Conversión a pedido | `UNIQUE(order.quote_id)`: la segunda conversión recibe el pedido existente como conflicto y se le ofrece mover sus pagos. |
| Pagos y anticipos | Solo se anexan. Una corrección es una reversa, y una doble reversa se rechaza. |
| Borrados | Tombstones. El borrado gana: una edición o un pago posterior se rechaza (410). |
| Fusión de clientes (D-013) | En el servidor: se conserva siempre el registro más antiguo, con un alias, de forma idempotente en los dos sentidos. |
| Folio (D-016) | La clave real es un UUID y el folio es solo para mostrar. Se asigna en la transacción local con la marca del servidor; un repetido se acepta con sufijo y se marca para revisión. El servidor exige la forma exacta `D<código>-<número>` antes de consultarlo (revisión N4). |

- **Push y pull:**
  - se hace push antes de pull, en lotes de hasta 20 operaciones y páginas de 500;
  - el servidor procesa las operaciones que caben en su presupuesto de D1 (sección 5.3) y responde con un prefijo; el resto sale en el siguiente push del mismo ciclo (revisión A4);
  - un registro con operaciones locales pendientes no se sobrescribe.
- **Cadencia, adoptada de PlanearIA:**
  - cada cambio local se sube de inmediato, con 0.4 s de espera para agrupar cambios seguidos;
  - con la app en primer plano, se consulta el servidor cada 12 segundos;
  - también se sincroniza al arrancar, al volver al frente y al reconectar.

  Así, un cambio aparece en el otro dispositivo en unos 12 segundos como máximo.
- **Costo de esa cadencia:** una consulta sin cambios lee unas 8 filas de D1: el dispositivo y el allowlist, la época, el cursor y el folio. La medición en local es de la revisión adversarial (A12). Baja solo lo nuevo desde el cursor. Con 4 dispositivos abiertos 10 horas al día:
  - unas 12 mil peticiones diarias, el 12 % del límite de Workers;
  - unas 96 mil filas leídas, el 1.9 % de los 5 millones diarios de D1;
  - casi ninguna escritura sin cambios: `last_seen` se actualiza como mucho una vez por hora.

  Una descarga completa por entidad, como la de PlanearIA, superaría el límite diario de lecturas de D1.
- **Taxonomía de errores:**

  | Respuesta | Comportamiento |
  |---|---|
  | Red, 5xx, 429 o 1027 | Reintento con espera creciente. |
  | 401 `device_expired` | Se pide la contraseña y se conserva el outbox. |
  | 401 `device_revoked` | Se borran los datos locales. |
  | Conflicto | Se registra y se avisa. |
  | 410 | Se descarta la operación y se avisa. |
  | Inválida | Pasa a una lista visible y se retienen las siguientes del mismo registro. La vista local toma el estado del servidor cuando llega el rechazo, y los pulls la mantienen al día. Descartarla no restaura una copia vieja (revisiones A11 y N2). |
  | 426 | Se pide actualizar la app. |
- **Atomicidad:** cada operación se aplica en un solo `db.batch()` de D1, que es una transacción. Una guarda inserta `NULL` en una columna `NOT NULL` cuando el `UPDATE` condicional no cambió filas, y así aborta el lote. Se probó:
  - en `workerd` local, con lotes armados a mano y con la ruta de la app ante un escritor concurrente justo antes del lote. Sin la guarda, esas pruebas fallan;
  - en D1 real, con ráfagas de ediciones concurrentes: la guarda deshizo 4 lotes que perdieron la carrera, y en cada ráfaga se aplicó exactamente una edición (E-009).
- **Época del dataset:** cada restauración rota la época. El cliente que la detecta:
  1. guarda como "recuperados" los registros confirmados después del punto restaurado, **incluidos los que tienen ediciones pendientes**, con esas ediciones. Quita sus operaciones pendientes, fallidas y en conflicto, porque el servidor ya no tiene esos registros (revisiones A8 y N3);
  2. reenvía los pendientes de los registros que nunca se confirmaron y de los anteriores al punto restaurado;
  3. reinicia el cursor y hace un pull completo.

  Si un registro desaparece del servidor sin cambio de época, el rechazo `unknown_record` deja un tombstone local al descartarlo.
- **Borrados y datos personales:** un tombstone que llega por pull, o un borrado hecho en el dispositivo, purga en la misma transacción los conflictos, las operaciones fallidas y la copia en "recuperados" de ese registro (D-019, revisión A9). Los conflictos y fallidos que trae el mismo resultado de push se conservan: por ejemplo, el de una creación que el servidor nunca guardó, que llega junto con su tombstone local (revisión N1).
- **Versiones y migraciones:**
  - se usa una versión de protocolo con 426;
  - las migraciones de D1 son aditivas y las locales van solo hacia adelante;
  - una migración nunca se revierte: se corrige hacia adelante.
- **Representación:** el dinero va en centavos enteros, las cantidades como texto decimal y las fechas locales en `America/Mexico_City`. Un solo módulo de precios lo comparten la app y el Worker.

### 5.3 Servidor

- **Origen:** un solo Worker sirve `/api/v1/*`, `/img/*` y la web estática. Las peticiones a archivos estáticos son gratuitas e ilimitadas; las de `/api/*` cuentan para el límite diario y, al excederlo, reciben 429.
- **Datos en D1:**
  - `change_log` guarda solo quién cambió qué registro y cuándo;
  - `applied_ops` (idempotencia) no se purga durante el proyecto: un outbox puede volver después de meses, y su reenvío debe seguir siendo idempotente. Ocupa unos pocos MB al año con el uso esperado. Si algún día se purga, el plazo debe superar la vida máxima de un outbox (revisión A10);
  - el historial de revisiones no guarda campos personales;
  - el esquema de producción se define en #32.
- **Eficiencia:**
  - el CPU de cada petición se mantiene por debajo de 10 ms, y `last_seen` se actualiza como mucho una vez por hora;
  - **el servidor cuenta las sentencias de D1 de cada petición**, la autenticación incluida, contra un presupuesto de 50. Cada intento de una operación reserva 12, el máximo medido (crear un pedido). Si no alcanzan, responde con las operaciones que ya procesó (revisión A4);
  - en D1 real, un push de 20 pedidos se procesó en 5 peticiones de 50 sentencias, sin errores (E-009).

### 5.4 Identidad y dispositivos

1. **Vincular:** la app comprueba la contraseña con la API REST de Firebase. El Worker verifica el token (RS256, `kid`, `iss`, `aud`, `exp`, `iat` y `auth_time` de los últimos 5 minutos) y el allowlist. Luego emite una credencial aleatoria de 256 bits y guarda solo su SHA-256. El código de dispositivo nunca se reutiliza.
   - **El vínculo es idempotente por instalación.** Cada instalación envía un `installId` aleatorio. Si el vínculo se reintenta, por una respuesta perdida o un doble toque, el servidor devuelve el mismo dispositivo con la credencial rotada. Lo protege un índice único parcial.
   - **Motivo:** en las pruebas en dispositivos aparecieron dispositivos huérfanos (E-009).
2. **Cada petición** usa la credencial. El servidor revisa la revocación, que la cuenta siga en el allowlist y la caducidad de 30 días sin uso. **Si una cuenta sale del allowlist, sus dispositivos reciben `device_revoked` y borran sus datos locales, incluido lo que no se sincronizó.** Por eso, antes de quitar una cuenta se sincronizan sus dispositivos (revisión A18). Desde D-054 la respuesta lleva `revoked: 'account'`: el teléfono borra lo de esa cuenta y conserva lo apartado de otras (#262).
3. **Caducidad:** se pide la contraseña, se rota la credencial y se conservan el código, el folio y el outbox.
4. **Revocación:** se hace desde el otro dispositivo, con una contraseña reciente. El dispositivo revocado borra sus datos locales.
5. **En Firebase:**
   - las usuarias se crean a mano;
   - se activa la protección contra enumeración de correos;
   - si el plan lo permite sin tarjeta, se deshabilitan el registro y el borrado de cuentas por las propias usuarias (revisión A14).

   Aun así, la protección real es el allowlist.

### 5.5 Respaldo, restauración, exportación y retención

- **Respaldo diario:** un Workflow lee D1 por páginas mediante su binding y escribe trozos en KV, con un manifiesto. Se conservan 30 copias diarias completas y 12 mensuales sin columnas personales. Una copia que falla deja visible su error en el panel de estado.
- **Cifrado de las copias** (revisión A7):
  - cada copia usa una llave AES-256-GCM aleatoria, que se envuelve con la llave pública RSA-OAEP de MACA y se guarda en el manifiesto;
  - el Worker solo tiene la llave pública, que no es un secreto. Ni el Worker ni quien entre a la cuenta de Cloudflare puede leer las copias;
  - el par de llaves se genera en la sesión de cuentas (sección 13). La llave privada vive en el gestor de contraseñas de MACA y la usa el script de restauración, en una computadora;
  - si la llave privada se pierde, las copias no se pueden leer. Siguen disponibles Time Travel (7 días) y la exportación del negocio desde la app.
- **Registro de borrados:** objetos solo de anexión en KV, que guardan solo ids y fechas. Se reaplica al restaurar, para que nada borrado reviva.
- **Restaurar:**
  - un script descifra los trozos con la llave privada, los vuelca a una base D1 nueva y se vuelve a enlazar el Worker;
  - después se eleva `seq`, se rota la época y se reaplica el registro de borrados;
  - Time Travel (7 días) sirve para deshacer rápido una migración mala, pero restaura en el mismo lugar y no puede clonar la base.
- **Exportación desde la app:** por defecto solo exporta el negocio. La exportación completa exige confirmar una advertencia.
- **Retención:** la de D-029 se aplica como operaciones que emite el servidor, por el camino normal de sincronización.
- **Gate:** el ensayo de restauración con dos dispositivos se hace antes de cargar datos reales (D-039).

## 6. Fichas de componente

| Componente | Plan y costo | Límite gratuito | Al exceder el límite | Licencia o términos | Salida | Rollback |
|---|---|---|---|---|---|---|
| Cloudflare Workers | Free, USD 0 | 100 mil peticiones al día y 10 ms de CPU por invocación | 429 o error 1027. La app conserva lo local y reintenta, con el aviso "Sin sincronizar desde…". | Términos de Cloudflare, aceptados por MACA | Workers Paid (USD 5 al mes). El código es TypeScript estándar con `fetch` y se puede portar. | Redesplegar la versión anterior con `wrangler rollback` |
| Workers Static Assets | Incluido | Peticiones a archivos estáticos gratuitas e ilimitadas | No aplica | Términos de Cloudflare | Cualquier hosting estático | Redesplegar |
| D1 | Free, USD 0 | <ul><li>500 MB por base y 5 GB por cuenta.</li><li>5 millones de filas leídas y 100 mil escritas al día; se reinicia a las 00:00 UTC.</li><li>50 consultas por invocación.</li><li>Time Travel de 7 días.</li></ul> | Las consultas fallan y la app conserva lo local | Términos de Cloudflare | SQLite estándar: la exportación lógica se importa en otro SQLite o Postgres | Time Travel, o restaurar en una base nueva |
| Workers KV | Free, USD 0, sin tarjeta | 1 GB; 100 mil lecturas, mil escrituras, mil borrados y mil listados al día | Las escrituras fallan: la foto queda en la cola y el respaldo se reintenta | Términos de Cloudflare | R2 (pide tarjeta) o cualquier almacenamiento de objetos | Reescribir desde la cola o desde el respaldo |
| Workflows | Incluido en Free | 10 ms de CPU por paso, 1,024 pasos por flujo y 3 días de estado | El respaldo falla y el panel lo muestra en rojo | Términos de Cloudflare | GitHub Actions con `wrangler d1 export` | Reintentar el flujo |
| Firebase Auth (Spark) | USD 0 | 3,000 usuarias activas al día con Identity Platform; 100 cuentas por hora por IP | No aplica a 2 cuentas | Términos de Google, aceptados por MACA | Cualquier proveedor OIDC: el Worker solo verifica un JWT al vincular | Volver a vincular |
| Expo y EAS (Free) | USD 0 | 15 builds de Android y 15 de iOS al mes, en cola de baja prioridad; EAS Update para 1,000 usuarios activos al mes | Esperar al mes siguiente o usar Starter (USD 19 al mes más consumo) | Expo es MIT; EAS sigue los términos de Expo | Builds locales con Android SDK | Reinstalar el APK anterior, que se conserva |
| Apple Developer Program | USD 99 al año, a decisión de MACA | Distribución ad hoc a dispositivos registrados | El perfil vence cada año: la app avisa con 30 días de anticipación | Términos de Apple | La PWA en iPhone, o App Store no listada | La PWA |
| Distribución de Android | USD 0 en 2026; desde 2027 se registra la app (sección 13) | Sideload del APK | En 2027, una app sin registrar no se instala en dispositivos certificados | Políticas de Google | Google Play (USD 25 una vez) | APK anterior |
| GitHub Actions | USD 0 en un repositorio privado | 2,000 minutos al mes | La CI espera | Términos de GitHub | Ejecutar las pruebas en local | No aplica |
| Dependencias de código abierto | USD 0 | No aplica | No aplica | MIT, Apache-2.0, BSD o ISC. Las LGPL y MPL que aparecen son solo de desarrollo (E-009). | Fijadas exactamente, con lockfiles | Revertir el lockfile |

## 7. Seguridad y privacidad

| Riesgo | Mitigación | Estado |
|---|---|---|
| Alguien se autorregistra en Firebase y usa su token | Allowlist de las cuentas de MACA y pruebas negativas (E-009) | Resuelto y probado en local; contra el despliegue es gate (sección 12) |
| Una credencial persistente queda sin cifrar o sale en el respaldo de Android | No hay sesión de Firebase en la app; la credencial es por dispositivo y vive en SecureStore, y `allowBackup` está en false | Resuelto |
| Revocar a una usuaria en lugar de un dispositivo | Credencial por dispositivo, con revocación y caducidad en el servidor | Resuelto y probado en local |
| Inyección o datos mal formados | Consultas parametrizadas y validación de cada operación | Resuelto |
| Secretos en el repositorio | Solo nombres de variables. `.dev.vars`, `wrangler.deploy.jsonc` y las llaves están ignorados, y hay un escaneo antes de cada commit | Resuelto |
| Datos personales en la pantalla de bloqueo | Texto genérico | Resuelto |
| Datos personales en `change_log`, `applied_ops` o el historial | Bitácoras sin contenido; un tombstone limpia los campos | Resuelto y probado en local |
| Datos personales en los conflictos, los fallidos o los recuperados del dispositivo después de un borrado | Un tombstone los purga en la misma transacción (revisión A9) | Probado en la suite de contrato con memoria, IndexedDB y la lógica SQL en Node. En SQLCipher se prueba con el primer build de producción |
| Un respaldo hace revivir datos borrados | Registro de borrados fuera de D1, reaplicado al restaurar | Diseñado; se ensaya antes de los datos reales |
| Alguien lee las copias de respaldo con acceso a la cuenta de Cloudflare | Copias cifradas con la llave pública de MACA; la privada está fuera de Cloudflare (sección 5.5) | Diseñado; se ensaya con la restauración |
| Alguien copia el perfil del navegador de una computadora de MACA | <ul><li>Campos y metadatos cifrados con una llave derivada de la frase de acceso, que no se guarda.</li><li>Frase de al menos 10 caracteres con letras.</li><li>La pestaña cerrada borra la llave.</li></ul> | Prototipo con 14 pruebas (E-009). **Riesgo residual:** una GPU prueba del orden de 10^4 claves por segundo, así que una frase corta o común se puede adivinar sin conexión. Se declara a MACA (sección 13). |
| Un teléfono sin bloqueo de pantalla | La app exige configurarlo antes de vincular o mostrar datos | Diseñado; en el spike solo avisa (revisión A17) |
| Un dispositivo revocado conserva el archivo cifrado y su llave | Al revocar se borran el archivo y la llave | Diseñado; el spike borra las filas (revisión A17) |
| Un tercero agota la cuota diaria con peticiones a `/api/*` de la URL pública, que cuentan aunque se rechacen | <ul><li>La app sigue sin conexión y sincroniza cuando el límite se reinicia (00:00 UTC).</li><li>El panel muestra "Sin sincronizar desde…".</li><li>Si pasa, se escala con dominio propio y limitación de peticiones (09).</li></ul> | **Riesgo aceptado** (revisión A23) |
| La tablet se comparte entre las dos | Una cuenta por instalación. Lo recomendado es una tablet personal. Si la comparten, hay dos caminos y los dos tienen costo (sección 13) | Lo decide MACA en #35 |
| El "borrado inmediato" frente a los respaldos | Inmediato en el sistema y en los dispositivos; en las copias diarias, a los 30 días | Se declara a MACA |
| Vulnerabilidades en dependencias | Las del spike están clasificadas en E-009; se vuelven a revisar al instalar las de producto | Seguimiento |

## 8. Perfiles de evidencia

Para el código de producto aplican estos perfiles, cada uno con su gate:

| Perfil | Por qué aplica | Gate de cierre |
|---|---|---|
| `ui` | App para Android, iPhone y web | Pruebas funcionales, de accesibilidad y de estados, y evidencia por plataforma |
| `auth-security` | Identidad, dispositivos y datos personales | Modelo de amenazas, pruebas negativas, manejo de secretos y recuperación |
| `backend-api` | Worker con contrato externo | Contratos, errores, compatibilidad y prueba operativa |
| `data-migration-sync` | Sincronización, migraciones, respaldos y retención | Integridad, interrupción, rollback, propiedad y retención |
| `infra-deploy` | Despliegue en Cloudflare y builds en EAS | Costo, entorno, salud, observabilidad y rollback |

- **`ai`:** no aplica, porque el alcance no tiene comportamiento generado por modelos.
- **`library-cli`:** no aplica, porque no se publica una librería.
- **Activación ([D-042](03-decisions.md#evidencia-de-perfiles-por-change-103-4-de-octubre-de-2026) sustituye en parte a D-038 desde el 4 de octubre de 2026, en #103):**
  - **por qué no se activan globalmente:** el constructor se actualizó a 1.0.0. Su readiness acepta perfiles condicionales, pero su doctor marca FAIL en cada perfil técnico activo que no tiene probe, y la verificación de expedientes por perfil todavía no se publica;
  - **qué es un change de producto:** uno que agrega o modifica algo que corre o se distribuye para MACA: código, dependencias o configuración de producto, esquemas o migraciones en código, contratos del servidor, builds o despliegues. Un change de diseño, como el diagrama y el diccionario de datos, no lo es;
  - **superficies por change:** todo change declara `documentation`, que no admite "no aplica". Un change de producto declara además en `surfaces` de su readiness cada perfil cuya condición de exclusión completa en `.project-os/profiles.json` es falsa para el change. En la práctica:
    - interfaz visible o interactiva: `ui`;
    - identidad, autorización, datos sensibles o fronteras de confianza: `auth-security`;
    - comportamiento del Worker o de la API: `backend-api`;
    - datos persistidos, esquemas, migraciones, replicación o sincronización: `data-migration-sync`;
    - entorno, despliegue, distribución, disponibilidad u observabilidad: `infra-deploy`;
  - **gate:** el gate de archivo le exige las validaciones y la evidencia manual de esos perfiles. Solo admite "no aplica" con una condición del propio perfil; una condición más estrecha se agrega antes con un change gobernado;
  - **revisión de superficies:** todo change registra la evidencia `product-surface-review`, que el gate exige: qué perfiles toca y por qué no aplican los demás. Un change de diseño registra los perfiles que declarará el change que lo implemente. La revisión adversarial trata como Blocker una superficie omitida o un "no aplica" que contradiga una superficie declarada, porque el gate verifica la estructura de la evidencia, no su veracidad;
  - **activación global ([#104](https://github.com/IgnacioBarEsp/maca-cotizador/issues/104)):** un perfil se activa, en un change acotado, cuando una versión publicada del constructor verifique sus expedientes y el perfil tenga evidencia real del trabajo de producto;
  - **etapa del constructor:** el valor `stage` sigue en `environment-bootstrap` porque 1.0.0 no admite otro. El texto de las instrucciones de los agentes (`.project-os/instructions.md`, del proyecto) ya dice que la arquitectura está aprobada y que el producto entra por changes SDD con sus superficies.

  _Texto anterior a D-042: el gate de readiness del constructor 0.2.0 exigía que los perfiles activos fueran exactamente `documentation` y `harness-tooling`; por eso se activarían en una migración explícita antes del primer change de producto, y mientras tanto ningún change de producto se proponía. Esa migración es #103 ([E-010](evidence/E-010-constructor-upgrade-profile-evidence.md))._

## 9. Herramientas

CodeGraph, GitNexus y los servidores MCP de Cloudflare o Firebase **se posponen**:
- **Por qué:** todavía no hay código de producto, y no aportan algo que `wrangler`, la CLI de EAS y las pruebas no cubran.
- **Cuándo se reevalúan:** cuando exista código de producto y haga falta un análisis de impacto entre módulos.
- **Qué no se hace:** no se agregan credenciales ni alcances nuevos para ellas.

## 10. Evidencia y aprobación

| Spike | Tiempo acotado | Estado al 3 de octubre de 2026 | Fallback decidido de antemano |
|---|---|---|---|
| Backend | 16 h, más 8 h de simulador | **Pasa.**<ul><li>En local: 72 de 72 pruebas en `workerd`, incluidos el simulador, el vínculo idempotente, la guarda ante un escritor concurrente y el presupuesto de D1, con controles negativos.</li><li>Contra el Worker desplegado: 8 de 8. En D1 real, la guarda deshizo los lotes que perdieron una carrera, y ninguna petición pasó de 50 sentencias.</li><li>Vínculo real con Firebase desde 4 dispositivos, y sincronización entre la web y la app nativa.</li><li>Los negativos con una cuenta real no autorizada quedan como gate (sección 12).</li></ul> | Si no termina el 14 de octubre, se aprueba con el simulador y la prueba con dos dispositivos pasa al gate previo a los datos reales. |
| Web | 8 h | **Pasa en el Chromium del panel:** suite de contrato, arranque sin red, recarga con pendientes y pestaña única. El cifrado con frase de acceso se probó en Node (14 pruebas).<br>**En Chrome Android** pasan el vínculo, la sincronización y la captura sin conexión con la página abierta. **El arranque en frío sin red pasó** en la prueba de Ignacio del 3 de octubre (revisión A5).<br>**No ejecutado en iPhone**, por decisión de Ignacio; queda como gate (sección 12).<br>Hallazgo: una computadora con el service worker bloqueado (`SecurityError`). | Si el iPhone no arranca sin red, la web sin conexión en iPhone se declara acotada y se recomienda la app nativa. |
| Android | 8 h | **Pasa en el Galaxy S21:**<ul><li>build de desarrollo de EAS, con el paquete verificado;</li><li>suite de contrato sobre SQLCipher (8 de 8, versión anterior de la suite);</li><li>bloqueo con huella;</li><li>aviso genérico recalculado;</li><li>reinstalación con vínculo nuevo.</li></ul>**Reinicio en frío con datos cifrados:** pasó el 3 de octubre. **Pendiente:** la alineación de 16 KB (gate). | No hizo falta el fallback: SQLCipher funciona usando una sola conexión con la llave. |
| iPhone nativo | 8 h | Gate posterior a la cuenta Apple | Mientras tanto, el iPhone usa la web |

## 11. Consecuencias

- **Positivas:**
  - USD 0 al mes;
  - los límites fallan en vez de cobrar;
  - un solo lenguaje;
  - el protocolo es testeable de punta a punta, en local y en CI;
  - la semántica de MACA (D-010, D-013, D-016 y D-019) es explícita;
  - salidas documentadas.
- **Negativas:**
  - el protocolo es código propio que hay que mantener;
  - hay que vigilar los límites diarios;
  - el iPhone nativo exige una renovación anual;
  - en la web, la fuerza del cifrado depende de la frase de acceso, y una frase olvidada obliga a volver a vincular;
  - el respaldo lógico requiere un script de restauración propio y que MACA guarde su llave privada.

## 12. Implementación y gates posteriores

1. ADR aprobado el 3 de octubre de 2026 ([#88](https://github.com/IgnacioBarEsp/maca-cotizador/issues/88#issuecomment-5976333683)).
2. Migración de perfiles de evidencia: hecha en #103, con el constructor 1.0.0 y D-042 (sección 8). Desde ahí, cada change de producto declara sus superficies.
3. Change 3: modelo de datos #32, criterios #36 y prototipo #34 sobre este núcleo. El 30 de octubre, prueba del prototipo y sesión con MACA (#35). _Nota del 13 de noviembre de 2026: los pasos 3 a 6 los reordena el plan de cierre ([D-043](03-decisions.md#plan-de-cierre-y-datos-del-producto-13-de-noviembre-de-2026)): los módulos se construyen antes de la carga real, la app funcional sustituye al prototipo, la sesión con MACA es el 2 o 3 de diciembre y el piloto dura alrededor de una semana. El modelo de datos está en [10-data-model](10-data-model.md)._
4. Crear las cuentas de producción de MACA y hacer el ensayo de respaldo y restauración con dos dispositivos. Las pruebas remotas usan un Worker y una base D1 de pruebas aparte, nunca la de MACA. En el spike, los datos de las pruebas aparecieron en los dispositivos de Ignacio porque la base de desarrollo era compartida (E-009).
5. Cargar el catálogo y las recetas reales (D-039), y luego los módulos en orden.
6. Hacer un piloto de 2 a 3 semanas con datos reales.
7. Capacitación (#70) y entrega el 18 de diciembre.

**Gates pendientes de los spikes.** No se ejecutaron en este change y nunca cuentan como aprobados:

| Gate | Antes de | Qué hace falta | Qué depende de él |
|---|---|---|---|
| Web sin conexión en el iPhone en modo de pantalla de inicio | El piloto con datos reales | Ignacio la pospuso el 1 de octubre de 2026 | La promesa de web sin conexión en iPhone (D-021). Mientras no pase, en iPhone se recomienda la app nativa o una web con conexión. |
| Cuenta nueva fuera del allowlist y token auténtico de otro proyecto Firebase, contra el despliegue real | Cargar datos reales | Crear una cuenta en Firebase y comprobar que el vínculo responde "no autorizada"; repetir con un token de otro proyecto (local: `link.test.ts`) | Que el allowlist y la verificación del token protejan también en producción. |
| Registro y borrado de cuentas deshabilitados en Firebase, y protección contra enumeración | Cargar datos reales | Activarlos en el proyecto de MACA si el plan Spark lo permite sin tarjeta | Una defensa adicional; la protección principal es el allowlist. |
| Alineación de 16 KB del APK | El primer build de producción | Correr `scripts/check-16kb-alignment.mjs` sobre el APK (su autoprueba pasa) | La compatibilidad con equipos Android con páginas de 16 KB. |
| Navegador de escritorio que guarda datos del sitio | El piloto con datos reales | La app de producción detecta un navegador que bloquea el service worker o los datos del sitio y avisa antes de vincular (E-009: `SecurityError`) | Que la web no pierda trabajo sin conexión en esa computadora. |
| Ensayo de respaldo y restauración con dos dispositivos | Cargar datos reales | El pipeline de la sección 5.5, con las copias cifradas y la llave privada de MACA, y el cambio de época con ediciones pendientes | La recuperación de datos (D-036). |
| Desalojo real del navegador (D-021) | El piloto con datos reales | No se puede acelerar: se vigila en el piloto con el aviso de pendientes y `persist()`. La recuperación al volver a vincular ya está probada | Que la web no pierda trabajo pendiente sin avisar. |
| Suite de contrato de 10 casos en SQLCipher, en el dispositivo | El primer build de producción | Correr la suite en la pantalla de pruebas del build | La purga de datos personales y la atomicidad en el adaptador nativo. |
| Fusión de clientes y anonimización con dos dispositivos físicos (gate 9 del discovery) | Cargar datos personales reales | Repetir con dos dispositivos las pruebas locales de fusión y la anonimización de producto | D-013 y D-019 en condiciones reales. |

## 13. Lo que decide MACA (sesión del 30 de octubre, #35; pasó al 2 o 3 de diciembre por D-043)

1. **La cuenta Apple Developer (USD 99 al año).** Sin ella, el iPhone usa la web, **sin avisos programados**.
2. **Confirmar los plazos de retención (D-029; además, 30 días después de cancelar un pedido o de cerrar una cotización sin pedido, y 90 días para una cotización enviada sin respuesta o un borrador, en las imágenes de referencia (D-044)) y la redacción de privacidad**, que no es asesoría legal:
   - el borrado es inmediato en el sistema;
   - en las copias diarias, que van cifradas, los datos caducan a los 30 días;
   - en la computadora, los datos se cifran con una frase de acceso de al menos 10 caracteres; si alguien copia el navegador, una frase corta o común se puede adivinar;
   - los proveedores (Cloudflare, Google y Expo) están fuera de México.
3. **Sesión de cuentas:**
   - un correo dedicado con verificación en dos pasos;
   - un gestor de contraseñas;
   - el par de llaves de los respaldos: la privada se guarda en ese gestor;
   - quién será titular de Apple, si se paga.
4. **La tablet:**
   - su modelo y su sistema, para la matriz de pruebas;
   - si es personal o compartida (revisión, Q1 y N8). Se recomienda personal: una cuenta por persona, y D-003 y D-014 siguen igual. Si la comparten, hay dos caminos:
     - una cuenta "tienda": registraría "tienda" como quien capturó, no a Mayra ni a Stephanie, y cambia D-003 y D-014;
     - cambiar de cuenta en la tablet: exige sincronizar antes y volver a vincular, y lo no sincronizado se pierde.
5. **Antes de 2027, el registro de la app en Android:** puede ser una cuenta gratuita de distribución limitada, si sus términos aplican al caso de MACA, o la verificación completa (USD 25 una vez).
6. **En la capacitación (#70):** quién renueva cada año la instalación de iPhone.

## 14. Riesgos aceptados

- **En la web, el cifrado es tan fuerte como la frase de acceso** (D-020): si alguien copia el perfil del navegador, una frase corta o común se puede adivinar sin conexión. Mitigaciones en la sección 7.
- **Un tercero puede agotar la cuota diaria** con peticiones a la URL pública. La app sigue sin conexión hasta el reinicio del límite, y hay una ruta de escalamiento (09).
- **El protocolo es código propio.** Se mitiga con el simulador, las pruebas de contrato y la revisión adversarial.
- **Los límites diarios fallan en vez de cobrar.** Se mitiga con la cadencia, los lotes, los índices y el panel de estado.
- **El iPhone ad hoc depende de una renovación anual.**
- **El calendario**, aceptado en D-024. Se mitiga con spikes acotados y fallbacks decididos de antemano.

## 15. Fuentes oficiales consultadas (30 de septiembre y 1 de octubre de 2026)

- **Cloudflare:**
  - [límites de Workers](https://developers.cloudflare.com/workers/platform/limits/);
  - [facturación de archivos estáticos](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/);
  - [límites de D1](https://developers.cloudflare.com/d1/platform/limits/), con las 50 consultas por invocación;
  - [precios de D1](https://developers.cloudflare.com/d1/platform/pricing/): filas diarias del plan gratuito y reinicio a las 00:00 UTC;
  - [`batch()` de D1](https://developers.cloudflare.com/d1/worker-api/d1-database/): los lotes son transacciones y una sentencia fallida revierte la secuencia;
  - [Time Travel de D1](https://developers.cloudflare.com/d1/reference/time-travel/);
  - [precios de KV](https://developers.cloudflare.com/kv/platform/pricing/);
  - [límites de Workflows](https://developers.cloudflare.com/workflows/reference/limits/);
  - [precios de R2](https://developers.cloudflare.com/r2/pricing/), y la [tarjeta requerida para R2](https://community.cloudflare.com/t/why-using-r2-free-tier-involves-giving-card-info/945179) (foro de la comunidad de Cloudflare).
- **Firebase:** [límites de Authentication](https://firebase.google.com/docs/auth/limits).
- **Expo:**
  - [precios de Expo y EAS](https://expo.dev/pricing);
  - [Expo SQLite (SDK 57)](https://docs.expo.dev/versions/v57.0.0/sdk/sqlite/);
  - [Expo Notifications (SDK 57)](https://docs.expo.dev/versions/v57.0.0/sdk/notifications/);
  - [PWA con Expo](https://docs.expo.dev/guides/progressive-web-apps/).
- **Opciones descartadas:**
  - [precios de Supabase](https://supabase.com/pricing);
  - [plan Hobby de Vercel](https://vercel.com/docs/plans/hobby);
  - [fin de vida de Atlas Device Sync](https://www.mongodb.com/community/forums/t/atlas-device-sync-end-of-life-and-deprecation/296687);
  - [precios de PowerSync](https://www.powersync.com/pricing).
- **Plataformas móviles:**
  - [Apple Developer Program](https://developer.apple.com/programs/);
  - [TestFlight](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/): un build se prueba hasta 90 días;
  - [límite de 64 avisos locales en iOS](https://developer.apple.com/forums/thread/811171): lo confirman los foros de desarrolladores de Apple; la documentación formal no lo destaca;
  - [verificación de desarrolladores de Android](https://android-developers.googleblog.com/2026/06/android-developer-verification.html).
- **GitHub:** [facturación de Actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions): 2,000 minutos al mes en repositorios privados del plan gratuito; sin método de pago, el uso se bloquea al agotarlos.
