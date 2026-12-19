## Context

Más enumera Ajustes del taller y Personas del taller sin destino conectado en la web v1.17. La variante visual es la del HTML v1.17 aprobado por Ignacio, como en los demás bloques web; el HTML no se sube al repositorio y sus textos se copian aquí desde el orquestador (18 de diciembre). Se registra en la galería antes de programar. Personas reutiliza las operaciones de cuentas del servidor y las decisiones P-22 y P-35.

## Goals / Non-Goals

Una administradora abre Ajustes del taller desde Más, elige la apariencia del dispositivo, decide si este navegador permite entrar sin cuenta, gestiona en lote las listas de ramos, insumos y clientes sin perder pedidos, cobros ni cotizaciones, y elige cuándo se descuentan los insumos. Abre Personas del taller, aprueba o rechaza solicitudes, cambia permisos, quita y devuelve el acceso, y nunca deja al taller sin administradora. Una colaboradora ve en Ajustes solo lo que no es de administración, con «Reglas y precios» editable si tiene permiso de catálogo y en solo lectura si no, y en Personas ve Mi cuenta; el servidor rechaza sus acciones aunque la pantalla falle.

Fuera de alcance: Seguimiento de pedidos y la consulta pública por folio (SDD propio, D-016, #98), «Restablecer registros iniciales» de la demo (anotado en `descartadas.md`), Reglas y precios (#549), el contenido de Preferencias (#548), cambiar el modelo de roles o permisos, invitar por enlace y borrar la cuenta propia.

## Decisions

### Ajustes del taller, en el orden de v1.17

| Sección v1.17 | Quién | Dominio | Regla |
| --- | --- | --- | --- |
| (a) select «Apariencia»: «Día», «Noche» y «Como en este teléfono» (hasta 850 px) o «Como en este dispositivo» | Todas | Preferencia del dispositivo de #548 | Es el mismo valor que Preferencias; no viaja al servidor. |
| (b) h2 «Acceso»: switch «Permitir entrar sin cuenta» con «Solo en este navegador. Sin cuenta se usa un espacio separado.» | Administradora | Preferencia del navegador sobre `entryPolicy117` | Solo enciende la entrada sin cuenta si el despliegue ya la permite (`allowGuest`); nunca la abre por su cuenta. Sin cuenta se usa el espacio local separado de hoy. |
| (c) h2 «Datos del taller»: filas Ramos, Flores e insumos y Clientes con «N en la lista · Gestionar y recuperar» | Administradora | `binnedAt117` de #555 más un id de lote | Ver «Datos del taller». |
| (d) h2 «Compras»: select «Descontar flores e insumos» con «Al entregar», «Al marcar listo» y «Manual», y el enlace «Ver existencias y faltantes» | Con permiso de catálogo o administradora | `shelf117.modes` de `setting` | Un modo nuevo se agrega con la hora de guardado; los anteriores se conservan para leer descuentos pasados. Misma operación y versión que Compras. Sin permiso se muestra el modo y no se ofrece guardar. |
| (f) filas «Reglas y precios · Anticipo y entregas» y «Preferencias · Sonido, movimiento y PIN» | Todas; «Reglas y precios» la edita la administradora o la colaboradora con permiso de catálogo («Editar catálogo, precios y reglas») y las demás la ven en solo lectura | Destinos existentes | Abren #549 y #548. |

Ayudas del modo de descuento, iguales a las de Compras:

- «Al entregar»: «Al marcar listo, se apartan los insumos. Se descuentan al confirmar la entrega o la recolección.»
- «Al marcar listo»: «Al volver a preparación, se repone lo descontado.»
- «Manual»: «Tú actualizas las cantidades en Compras.»

La sección (e) «Seguimiento de pedidos» no entra en este cambio.

### Datos del taller

Cada fila abre una hoja que dice «N en la lista actual» y ofrece «Recuperar lista anterior» (N registros · fecha) y «Borrar todos los ramos», «Borrar todas las flores e insumos» o «Borrar todos los clientes». La confirmación muestra «<Lista> · N ahora → M después», el efecto de la lista y «Se conservan los pedidos, los cobros y las cotizaciones.», y pide escribir BORRAR o RECUPERAR.

| Lista | Efecto en la confirmación |
| --- | --- |
| Ramos | «También dejarán de verse en Mi página.» |
| Flores e insumos | «Las recetas sin insumos activos quedan en pausa. Las existencias se conservan.» |
| Clientes | «Las fichas vinculadas al historial se conservan en sus pedidos y cotizaciones.» |

«Borrar todos» no borra: mueve a la Papelera de #555 cada registro activo de la lista con el mismo `binnedAt117` y un id de lote opcional (`binBatch117`) junto a él. «Recuperar lista anterior» quita `binnedAt117` a los registros del último lote de esa lista que sigan en la Papelera; un registro ya recuperado o vuelto a mover por separado no se toca. Las dos acciones son de administradora, y el servidor aplica la regla de #555: solo una administradora quita `binnedAt117`. Las escrituras van juntas en un solo envío; si el servidor rechaza alguna, la hoja dice cuántas quedaron y la florista puede repetir sin duplicar, porque cada escritura es idempotente sobre su revisión. Por eso #557 depende de #555.

### Personas del taller

Solo administradora; si no lo es, el destino muestra Mi cuenta. Grupos «Por aprobar», «Con acceso» y «Sin acceso». Cada fila: «Nombre» (con «· Tú» en la propia) y debajo «correo · Solicitud», «correo · permisos» o «correo · Sin acceso». Los permisos se leen «Administradora» o sus nombres unidos con «·»; sin permisos, «Solo cotizaciones y clientes». Un details «Cómo sumar a alguien» explica el flujo real: la persona crea su cuenta desde la entrada y aparece en «Por aprobar» hasta que una administradora la aprueba.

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

1. «Sin acceso» y «Devolver acceso». Hoy `quitar` borra la fila de la cuenta y no queda nada que devolver. La cuenta quitada se conserva con estado `sin_acceso` (nombre, correo, permisos anteriores y fecha en que se quitó), fuera de la lista de acceso, y la acción nueva `devolver` la vuelve a la lista con sus permisos anteriores. A los 90 días de quitada, el proceso diario de retención del servidor borra la cuenta `sin_acceso` y ya no se puede devolver; devolverle el acceso antes la saca de ese plazo. Sus teléfonos siguen borrando lo suyo al conectarse (D-054). La confirmación de quitar dice: «<correo> ya no podrá entrar. Las cotizaciones, los clientes y los pedidos se conservan. Podrás devolverle el acceso.»
2. Rechazar. Una solicitud rechazada se sigue olvidando y nada personal queda. Rechazar no pasa a «Sin acceso», y su confirmación dice «<correo> ya no podrá entrar. Las cotizaciones, los clientes y los pedidos se conservan.» sin «Podrás devolverle el acceso.», porque no hay acceso que devolver. La persona puede volver a pedirlo. La diferencia con el HTML queda en `descartadas.md`.

## Risks / Trade-offs

Permisos de administradora: la web solo oculta; la autoridad es `requireAdmin` del servidor y la regla de #555 sobre `binnedAt117`. Se prueba que una colaboradora recibe rechazo en las acciones de cuentas, en el borrado en lote y en recuperar. Escrituras entre dos teléfonos: aprobar dos veces, quitar mientras otro cambia permisos, devolver una cuenta ya devuelta y un lote que otro teléfono recupera a medias se prueban con dos sesiones. Datos personales: nombre y correo solo llegan a administradoras; una cuenta en «Sin acceso» los conserva hasta 90 días para poder devolverle el acceso y luego se borra sola, o antes con su propia baja («Borrar mi cuenta»); una solicitud rechazada se olvida; las pruebas usan cuentas ficticias. Borrado en lote: nunca es definitivo, pide escribir BORRAR y se recupera por lote. Modo de descuento: no reescribe descuentos pasados.

## Migration Plan

Datos del taller depende de `binnedAt117` de #555 y añade `binBatch117` opcional en el mismo JSON, sin migración de esquema. Personas añade el estado `sin_acceso`, la fecha en que se quitó y la acción `devolver` en la tabla `accounts` existente, y el olvido a los 90 días en la retención diaria; las filas de hoy no cambian. Reversión: volver a mostrar el aviso de pendiente en las dos filas de Más; los registros en la Papelera se recuperan desde ella y una cuenta en `sin_acceso` se devuelve o se borra con otra administradora.
