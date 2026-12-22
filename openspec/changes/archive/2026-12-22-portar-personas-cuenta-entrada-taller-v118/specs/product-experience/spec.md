## ADDED Requirements

### Requirement: Portar Personas, Cuenta, Entrada, PIN y Ayuda al canon P-134

Las superficies web de Personas del taller, Mi cuenta, Bienvenida/entrada, PIN local y Ayuda SHALL seguir la estructura, jerarquía y comportamiento del HTML final v1.18 registrado como P-134, sin abrir variantes nuevas de diseño. Cada pantalla SHALL conservar los mínimos del protocolo 08: margen de 20 px, objetivos táctiles de 48 px, contraste por par, texto legible al 200 % sin cortes, navegación por teclado y retorno de foco al control de origen.

#### Scenario: Superficie visible en móvil y escritorio
- **WHEN** se abre una de las superficies portadas a 360, 390 y 1280 px en Día o Noche
- **THEN** el contenido cabe sin desborde horizontal, las acciones están junto al dato que mueven y los objetivos táctiles miden al menos 48 px.

#### Scenario: Texto ampliado y teclado
- **WHEN** el texto se lleva al 200 % y se recorre la pantalla con Tab, Enter, Espacio y Escape
- **THEN** ningún rótulo se corta, el foco es visible, la hoja o ventana se cierra y el foco vuelve al control que la abrió.

### Requirement: Personas del taller usa solicitudes y permisos reales

Personas del taller SHALL mostrarse solo a una administradora y SHALL cargar las solicitudes y personas reales del taller, agrupadas en Por aprobar, Con acceso y Sin acceso. El tablero SHALL permitir aprobar con los permisos elegidos, rechazar, guardar permisos, quitar acceso y devolver acceso mediante las operaciones reales de cuentas. SHALL mostrar el contador de solicitudes pendientes a administración y SHALL ocultar las acciones sobre la propia cuenta y sobre una administradora activa. Una colaboradora que llegue al destino SHALL ser llevada a Mi cuenta sin ver datos de otras personas. El servidor SHALL seguir siendo la autoridad de autorización.

#### Scenario: Administradora resuelve una solicitud
- **WHEN** una administradora aprueba una solicitud pendiente con los permisos elegidos
- **THEN** la persona pasa a Con acceso con esos permisos, el contador baja y la acción se confirma mediante el servidor.

#### Scenario: Colaboradora sin permiso de administración
- **WHEN** una colaboradora abre Personas del taller o intenta una operación de cuentas
- **THEN** la interfaz la lleva a Mi cuenta sin listar personas y el servidor rechaza cualquier operación no autorizada sin cambiar datos.

#### Scenario: Cuenta propia o administradora activa
- **WHEN** una administradora intenta cambiarse permisos, quitarse acceso o quitar a otra administradora activa
- **THEN** los controles no se ofrecen para esos casos y el servidor rechaza la operación; la última administradora permanece.

#### Scenario: Quitar y devolver acceso
- **WHEN** una administradora confirma quitar acceso a una persona y después la devuelve
- **THEN** la persona queda en Sin acceso conservando la posibilidad de volver durante 90 días, y al devolverla recupera su acceso con los permisos anteriores.

#### Scenario: Solicitud ya decidida o error de red
- **WHEN** otra sesión ya decidió la solicitud o la carga falla
- **THEN** la lista se recarga o conserva sin reenviar derechos viejos, se explica el resultado y se puede reintentar.

### Requirement: Mi cuenta muestra el gafete, datos vigentes y vuelve al origen

Mi cuenta SHALL mostrar un gafete del taller para una sesión vinculada y un pase de invitada cuando no hay cuenta. SHALL cargar el perfil vigente con foto o inicial, nombre, rol, correo o vista local, bio y, para colaboradora, Mis permisos. SHALL ofrecer Editar perfil, Cambiar de cuenta, Cerrar sesión, Cambiar contraseña y Borrar mi cuenta con sus confirmaciones y la separación entre cuenta y guardado. Un borrador válido de perfil SHALL guardarse y un fallo SHALL conservar lo escrito; la carga sin conexión o no disponible SHALL explicarse con reintento. Al cerrar Mi cuenta SHALL regresar a la pantalla de origen con su estado y foco.

#### Scenario: Abrir y volver desde distintos orígenes
- **WHEN** se abre Mi cuenta desde la cabecera, Más, Ajustes, Personas o Ayuda y se pulsa Volver
- **THEN** se regresa a esa misma pantalla, con su estado conservado y el foco en el control que la abrió.

#### Scenario: Perfil cargando o sin conexión
- **WHEN** el perfil todavía carga o no hay conexión
- **THEN** se muestra el estado correspondiente con reintento y nunca se afirma que no hay cuenta.

#### Scenario: Guardar perfil con datos inválidos o fallo
- **WHEN** el nombre está vacío o repetido, la bio excede el límite, la foto no es válida o el servicio falla
- **THEN** el error se muestra junto a su campo o acción, el borrador no se pierde y el perfil vigente no cambia.

#### Scenario: Invitada abre Mi cuenta
- **WHEN** una persona sin cuenta abre Mi cuenta
- **THEN** ve el pase de invitada y las acciones para iniciar sesión o crear cuenta, sin datos de una cuenta ajena.

#### Scenario: Cerrar sesión o borrar con trabajo pendiente
- **WHEN** hay cambios sin enviar y la florista elige Cerrar sesión o Borrar mi cuenta
- **THEN** la confirmación dice qué pasa con ese trabajo, Cancelar o Conservar mi cuenta no cambia nada y el servidor rechaza a la última administradora.

### Requirement: La entrada mantiene caminos separados y conserva el trabajo local

La Bienvenida SHALL presentar Iniciar sesión como acción principal, Crear cuenta debajo y Seguir sin cuenta al pie solo cuando la política y la preferencia del taller lo permitan. Acceso, alta con solicitud pendiente, recuperación de contraseña e invitada SHALL ser caminos con nombre propio y ninguno SHALL conceder acceso por sí solo. La entrada SHALL conservar los estados de cuenta bloqueada, revocada o que requiere actualización y la decisión explícita sobre trabajo hecho sin cuenta. No se generará una APK nueva.

#### Scenario: Invitada no permitida
- **WHEN** la política del taller no permite entrar sin cuenta
- **THEN** la Bienvenida no muestra Seguir sin cuenta y explica que se requiere iniciar sesión.

#### Scenario: Crear cuenta
- **WHEN** una persona envía una solicitud de cuenta válida
- **THEN** se informa que una administradora la revisará, no se abre el taller y no se muestra ningún dato del taller hasta la aprobación.

#### Scenario: Recuperar contraseña
- **WHEN** una persona pide recuperar acceso con su correo
- **THEN** se envía el enlace sin conceder acceso, se explica el resultado y Volver conserva el formulario limpio sin borrar datos del taller.

#### Scenario: Trabajo sin cuenta al entrar
- **WHEN** hay trabajo hecho sin cuenta y la persona intenta vincular una cuenta
- **THEN** se ofrece llevarlo a la cuenta, seguir sin cuenta o borrarlo solo tras confirmación, y nada se borra antes de elegir.

#### Scenario: Error de red o envío repetido
- **WHEN** el servicio falla o se intenta enviar dos veces el mismo formulario
- **THEN** el error queda junto al campo o acción, lo escrito se conserva y solo se envía una petición.

#### Scenario: Cuenta revocada o actualización requerida
- **WHEN** la cuenta vinculada requiere contraseña, fue revocada o la app necesita actualizarse
- **THEN** la entrada explica el motivo, conserva el trabajo pendiente y no muestra datos de la cuenta anterior.

### Requirement: El PIN local bloquea la entrada sin duplicar la configuración de #651

La superficie de desbloqueo del PIN local SHALL mostrar el teclado del canon P-134, los dígitos escritos, el error o espera y la acción Olvidé mi PIN. La configuración, activación, cambio y retiro del PIN SHALL pertenecer a #651 con una sola fuente de estado y almacén. El PIN SHALL bloquear la pantalla y el árbol accesible sin poder cerrarse, SHALL aplicar la espera creciente tras cinco intentos fallidos y SHALL persistirla al recargar. Olvidé mi PIN SHALL quitar el PIN y desbloquear solo si el cierre de sesión termina bien, sin borrar los datos del taller.

#### Scenario: Desbloquear con el teclado o el táctil
- **WHEN** el taller está bloqueado y se escribe el PIN correcto con teclado o botones
- **THEN** el taller se desbloquea y vuelve a la misma pantalla y foco previos.

#### Scenario: Intentos fallidos consecutivos
- **WHEN** se escriben cinco PIN incorrectos
- **THEN** se muestra la espera de 30 segundos, se duplica en tandas posteriores hasta 15 minutos y la espera persiste al recargar.

#### Scenario: Olvidé mi PIN con cierre fallido
- **WHEN** la florista confirma Olvidé mi PIN pero el cierre de sesión no termina bien
- **THEN** el PIN y los datos del taller se conservan y se explica el error.

#### Scenario: Olvidé mi PIN con cierre exitoso
- **WHEN** la florista confirma Olvidé mi PIN y el cierre de sesión termina bien
- **THEN** el PIN se quita, el taller se desbloquea sin borrar sus datos y no existe un segundo control de configuración del PIN en esta pantalla.

### Requirement: Ayuda ofrece diez temas, recorridos y diagnóstico

Ayuda y recorrido SHALL presentar los diez temas del canon P-134 como renglones que abren su respuesta, con un resumen breve y Leer la respuesta completa para mostrar el texto v1.17 sin perder información. SHALL conservar los valores reales del taller, los recorridos de Volver a ver, el diagnóstico Revisar que todo guarde bien y las pruebas sin cuenta solo para invitada autorizada. Volver desde Ayuda SHALL regresar al origen con su foco y los recorridos no SHALL modificar datos.

#### Scenario: Abrir un tema
- **WHEN** la florista elige uno de los diez temas
- **THEN** se abre su hoja o expansión con la respuesta breve y, cuando corresponde, Leer la respuesta completa muestra el texto extenso sin cortes.

#### Scenario: Diagnóstico correcto o con fallo
- **WHEN** la florista elige Revisar que todo guarde bien
- **THEN** se muestra el estado de revisión, Todo guarda bien si todo pasa y el detalle técnico de lo que falla si algo no guarda bien o hay error de red, con reintento.

#### Scenario: Pruebas sin cuenta en cuenta vinculada
- **WHEN** una cuenta vinculada abre Ayuda
- **THEN** las pruebas sin cuenta y el vaciado local no se ofrecen, y el resto de temas y el diagnóstico siguen disponibles.

#### Scenario: Volver a ver un recorrido
- **WHEN** la florista elige Recorrer el taller, Bienvenida o Cómo sale el precio
- **THEN** el recorrido se muestra, Volver regresa a Ayuda con el foco en el control de origen y no se modifica ningún dato.
