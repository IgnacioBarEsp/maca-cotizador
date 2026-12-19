## Context

Más enumera Ajustes del taller y Personas del taller sin destino conectado en la web v1.17. La variante visual es la del HTML v1.17 aprobado por Ignacio, como en los demás bloques web; el HTML no se sube al repositorio y sus textos se copian aquí desde el orquestador (18 de diciembre). Se registra en la galería antes de programar. Personas reutiliza las operaciones de cuentas del servidor y las decisiones P-22 y P-35.

## Goals / Non-Goals

Una administradora abre Ajustes del taller desde Más, elige la apariencia del dispositivo, decide si este navegador permite entrar sin cuenta y elige cuándo se descuentan los insumos. Mientras #555 no exista, la sección de borrado en lote de «Datos del taller» queda oculta con `BATCH_BIN_ENABLED117 = false` («se enciende en #555»); el resto de la pantalla sigue. En Personas del taller, la web v1.17 gestiona solo colaboradoras: aprueba o rechaza solicitudes, cambia permisos, quita y devuelve su acceso; no hay selector de rol ni acciones sobre una administradora activa, y `last_admin` queda cubierto por las pruebas de servidor. Una colaboradora ve en Ajustes solo lo que no es de administración, con «Reglas y precios» editable si tiene permiso de catálogo y en solo lectura si no, y al abrir Personas va a Mi cuenta (o a Ajustes del taller mientras #562 no exista); el servidor rechaza sus acciones aunque la pantalla falle.

Fuera de alcance: Seguimiento de pedidos y la consulta pública por folio (SDD propio, D-016, #98), «Restablecer registros iniciales» de la demo (anotado en `descartadas.md`), Reglas y precios (#549), el contenido de Preferencias (#548), cambiar el modelo de roles o permisos, invitar por enlace y borrar la cuenta propia.

## Decisions

### Ajustes del taller, en el orden de v1.17

| Sección v1.17 | Quién | Dominio | Regla |
| --- | --- | --- | --- |
| (a) select «Apariencia»: «Día», «Noche» y «Como en este teléfono» (hasta 850 px) o «Como en este dispositivo» | Todas | Preferencia del dispositivo de #548 | Es el mismo valor que Preferencias; no viaja al servidor. |
| (b) h2 «Acceso»: switch «Permitir entrar sin cuenta» con «Solo en este navegador. Sin cuenta se usa un espacio separado.» | Administradora | Preferencia del navegador sobre `entryPolicy117` | Solo enciende la entrada sin cuenta si el despliegue ya la permite (`allowGuest`); nunca la abre por su cuenta. Sin cuenta se usa el espacio local separado de hoy. |
| (c) h2 «Datos del taller»: filas Ramos, Flores e insumos y Clientes con «N en la lista · Gestionar y recuperar» | Administradora, oculta hasta #555 con `BATCH_BIN_ENABLED117 = false` | `binnedAt117` de #555 más un id de lote | Ver «Datos del taller»; la sección no aparece mientras #555 no exista. |
| (d) h2 «Compras»: select «Descontar flores e insumos» con «Al entregar», «Al marcar listo» y «Manual», y el enlace «Ver existencias y faltantes» | Con permiso de catálogo o administradora | `shelf117.modes` de `setting` | Un modo nuevo se agrega con la hora de guardado; los anteriores se conservan para leer descuentos pasados. Misma operación y versión que Compras. Sin permiso se muestra el modo y no se ofrece guardar. |
| (f) filas «Reglas y precios · Anticipo y entregas» y «Preferencias · Sonido, movimiento y PIN» | Todas; «Reglas y precios» la edita la administradora o la colaboradora con permiso de catálogo («Editar catálogo, precios y reglas») y las demás la ven en solo lectura | Destinos existentes | Abren #549 y #548. |

Ayudas del modo de descuento, iguales a las de Compras:

- «Al entregar»: «Al marcar listo, se apartan los insumos. Se descuentan al confirmar la entrega o la recolección.»
- «Al marcar listo»: «Al volver a preparación, se repone lo descontado.»
- «Manual»: «Tú actualizas las cantidades en Compras.»

La sección (e) «Seguimiento de pedidos» no entra en este cambio.

### Datos del taller

Mientras #555 (la Papelera) no exista, la sección de borrado en lote no se muestra: vive detrás de `BATCH_BIN_ENABLED117 = false` («se enciende en #555») y «Borrar todos» no oculta nada sin Papelera. El resto de la pantalla sigue y el servidor mantiene el veto de `binBatch117` no nulo a quien no es administradora del taller. La copia de la regla `binnedAt117` de `sync.ts` queda marcada como pendiente de #555 y el «Deshacer» de quien no es administradora exige `baseRevision` exacta y 8 s desde la escritura del servidor.

Cuando #555 exista, cada fila abrirá una hoja que dice «N en la lista actual» y ofrecerá «Recuperar lista anterior» (N registros · fecha) y «Borrar todos los ramos», «Borrar todas las flores e insumos» o «Borrar todos los clientes». La confirmación mostrará «<Lista> · N ahora → M después», el efecto de la lista y «Se conservan los pedidos, los cobros y las cotizaciones.», y pedirá escribir BORRAR o RECUPERAR.

| Lista | Efecto en la confirmación |
| --- | --- |
| Ramos | «También dejarán de verse en Mi página.» |
| Flores e insumos | «Las recetas sin insumos activos quedan en pausa. Las existencias se conservan.» |
| Clientes | «Las fichas vinculadas al historial se conservan en sus pedidos y cotizaciones.» |

Cuando #555 exista, «Borrar todos» moverá a la Papelera cada registro activo de la lista con el mismo `binnedAt117` y un id de lote opcional (`binBatch117`) junto a él, y «Recuperar lista anterior» quitará `binnedAt117` a los registros del último lote que sigan en la Papelera. Hasta entonces la UI está apagada, el servidor veta `binBatch117` no nulo a quien no es administradora (mismo `forbidden` que los otros vetos) y `encolarLote117` lleva `TODO(#555)`: cuenta lo encolado en local, no lo que confirma el servidor, y hace un `api.change` por registro.

### Personas del taller

Solo administradora; si no lo es, el destino muestra Mi cuenta (y mientras #562 no exista, Ajustes del taller con `TODO(#562)`). La web v1.17 gestiona solo colaboradoras: no hay selector de rol ni acciones sobre una administradora activa; `last_admin` no se alcanza desde la UI y lo cubren las pruebas de servidor. Grupos «Por aprobar», «Con acceso» y «Sin acceso». Cada fila: «Nombre» (con «· Tú» en la propia) y debajo «correo · Solicitud», «correo · permisos» o «correo · Sin acceso». Los permisos se leen «Administradora» o sus nombres unidos con «·»; sin permisos, «Solo cotizaciones y clientes». Un details «Cómo sumar a alguien» explica el flujo real: la persona crea su cuenta desde la entrada y aparece en «Por aprobar» hasta que una administradora la aprueba.

Detalle de cada persona, con título «Aprobar a <nombre>» o «<nombre>» y su correo:

- Administradora: h2 «Administradora» y «Puede gestionar el taller, aprobar solicitudes y cambiar permisos.»
- Colaboradora: «Podrá cotizar, registrar clientes y consultar el taller, incluidos los costos.» y dos switches, «Editar catálogo, precios y reglas» («Ramos, insumos, Mi página, promociones y ajustes.») y «Gestionar pedidos y pagos» («Apartar, cobrar, entregar, cancelar y canjear regalos.»), que son los permisos `catalogo` y `pedidos`.
- Botón «Aprobar acceso», «Devolver acceso» o «Guardar permisos».
- Enlace rojo «Rechazar solicitud» o «Quitar acceso», que confirma con «¿Rechazar a X?» o «¿Quitar acceso a X?».
- Aviso «Permisos guardados · X» o «Sin acceso · X».

Correspondencia con el servidor: «Aprobar acceso» es `aprobar`, «Guardar permisos» es `cambiar`, «Rechazar solicitud» es `rechazar` y «Quitar acceso» es `quitar`. Nunca se ofrecen sobre la propia cuenta. La última administradora no se quita ni se degrada (`last_admin`).

### Resolución de la pregunta abierta

La pregunta de la versión anterior de este diseño queda resuelta con el bloque de v1.17: Ajustes del taller lleva las secciones (a), (b), (c), (d) y (f); «Seguimiento de pedidos» sale a su propio SDD; `cancelWindowHours`, `retentionClientMonths` y `retentionOpenQuoteDays` no aparecen en esta pantalla.

Dos diferencias con el dominio actual, decididas por el orquestador el 18 de diciembre:

1. «Sin acceso» y «Devolver acceso». Hoy `quitar` borra la fila de la cuenta y no queda nada que devolver. La cuenta quitada se conserva con estado `sin_acceso` (nombre, correo, permisos anteriores y fecha en que se quitó), fuera de la lista de acceso, y la acción nueva `devolver` la vuelve a la lista con sus permisos anteriores. Una cuenta `sin_acceso` no vuelve a pedir acceso por su cuenta: `requestAccess` y vincular responden `not_allowed` con `account: 'sin_acceso'`, y solo otra administradora la devuelve. A los 90 días de quitada, el proceso diario de retención del servidor borra la cuenta `sin_acceso` y ya no se puede devolver; devolverle el acceso antes la saca de ese plazo. Sus teléfonos siguen borrando lo suyo al conectarse (D-054). La confirmación de quitar dice: «<correo> ya no podrá entrar. Las cotizaciones, los clientes y los pedidos se conservan. Podrás devolverle el acceso.»
2. Rechazar. Una solicitud rechazada se sigue olvidando y nada personal queda. Rechazar no pasa a «Sin acceso», y su confirmación dice «<correo> ya no podrá entrar. Las cotizaciones, los clientes y los pedidos se conservan.» sin «Podrás devolverle el acceso.», porque no hay acceso que devolver. La persona puede volver a pedirlo. La diferencia con el HTML queda en `descartadas.md`.

## Risks / Trade-offs

Permisos de administradora: la web solo oculta y Personas web solo gestiona colaboradoras; la autoridad es `requireAdmin` del servidor, el veto de `binBatch117` y la regla de #555 sobre `binnedAt117`. Se prueba que una colaboradora recibe rechazo en las acciones de cuentas y en poner `binBatch117`; `last_admin` se prueba en el servidor, incluida la carrera de dos bajas en taller estricto. Escrituras entre dos teléfonos: aprobar dos veces, quitar mientras otro cambia permisos, devolver una cuenta ya devuelta y un lote que otro teléfono recupera a medias se prueban con dos sesiones. Datos personales: nombre y correo solo llegan a administradoras; una cuenta en «Sin acceso» los conserva hasta 90 días para poder devolverle el acceso y luego se borra sola, o antes con su propia baja («Borrar mi cuenta»); una solicitud rechazada se olvida; las pruebas usan cuentas ficticias. Borrado en lote: oculto mientras no exista #555; nunca es definitivo, pide escribir BORRAR y se recupera por lote. Modo de descuento: no reescribe descuentos pasados.

## Migration Plan

Datos del taller depende de `binnedAt117` de #555 y añade `binBatch117` opcional en el mismo JSON, sin migración de esquema. Personas añade en `accounts` las columnas `removed_at` y `removed_by`, la acción `devolver` y el olvido a los 90 días en la retención diaria; las filas de hoy no cambian. La migración `0006_accounts_sin_acceso.sql` es solo aditiva (`ALTER TABLE accounts ADD COLUMN` y un índice nuevo con `CREATE INDEX IF NOT EXISTS`), porque producción guarda cuentas reales y el flujo de publicación bloquea migraciones destructivas: nada de `DROP`, `RENAME`, `DELETE` ni recrear la tabla. `status` se queda en `pendiente` o `activa` (nunca se escribe `sin_acceso`); el estado efectivo `sin_acceso` se deriva con una sola función compartida, `removed_at IS NOT NULL`, en todas las lecturas, de modo que la API y la app siguen recibiendo `sin_acceso` igual que antes. Toda consulta que autentica, sincroniza o cuenta administradoras excluye `removed_at IS NOT NULL`. Reversión: volver a mostrar el aviso de pendiente en las dos filas de Más; los registros en la Papelera se recuperan desde ella y una cuenta en `sin_acceso` se devuelve o se borra con otra administradora.
