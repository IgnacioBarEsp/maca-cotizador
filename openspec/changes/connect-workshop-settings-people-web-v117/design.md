## Context

Más enumera Ajustes del taller y Personas del taller sin destino conectado en la web v1.17. El modo de descuento de existencias ya vive en `shelf117` con vigencia y versión, y las cuentas del taller ya tienen rol, permisos y operaciones comprobadas en el servidor. La variante visual es la del HTML v1.17 aprobado por Ignacio, como en los demás bloques web; se registra en la galería antes de programar. Personas sigue las decisiones P-22 y P-35 de la galería.

## Goals / Non-Goals

Una administradora abre Ajustes del taller desde Más y elige cuándo se descuentan los insumos sin cambiar lo ya descontado. Abre Personas del taller, ve primero a quien espera, aprueba o rechaza, cambia permisos y quita acceso, y nunca deja al taller sin administradora. Una colaboradora no ve Personas ni su contador, y el servidor rechaza sus acciones aunque la pantalla falle.

Fuera de alcance: cambiar el modelo de roles o permisos, invitar por enlace, borrar la cuenta propia (va con Mi cuenta), el enlace público de seguimiento del pedido (D-016, #98), recalcular descuentos pasados y Reglas y precios (#549).

## Decisions

Correspondencia con lo que ya existe:

| Elemento v1.17 | Dominio | Regla |
| --- | --- | --- |
| Modo de descuento de existencias | `shelf117.modes` de `setting` | Un modo nuevo se agrega con la hora de guardado; los anteriores se conservan para leer descuentos pasados. Se guarda con la misma operación y versión que Compras. |
| Quién guarda el modo | `permissionFor('setting')` | Con permiso de catálogo o rol de administradora. Sin él, la pantalla muestra el modo y no ofrece guardar. |
| Explicación de cada modo | Textos de Compras | Se reutilizan los de [Purchases117.web.tsx](../../../product/app/src/ui/Purchases117.web.tsx) salvo que el HTML v1.17 diga otra cosa. |
| Seguimiento de pedidos | Por confirmar | Ver la pregunta abierta. Solo campos ya existentes de `setting`. |
| Personas del taller y su contador | `GET /api/v1/accounts` | Solo con rol `admin`. Pendientes primero, con fecha de solicitud y aviso de correo sin confirmar; activas después con `rightsLine`. |
| Aprobar y Guardar permisos | `aprobar` y `cambiar` | Quien llega empieza como colaboradora sin permisos extra (`DEFAULT_PERMISSIONS`). Administradora apaga los permisos sueltos. |
| Rechazar y Quitar acceso | `rechazar` y `quitar` | Con confirmación que dice qué pasa. No se ofrecen sobre la propia cuenta. |

Más deja de mostrar el aviso de pendiente para `workshopSettings` y `people` y pasa a la administradora el número real de solicitudes en `pending`, que hoy está fijo en 0.

Si el servidor responde que la solicitud o la cuenta ya no está, o `last_admin`, la pantalla muestra su mensaje, conserva la hoja abierta sin aplicar nada y recarga la lista. Una sesión revocada o sin membresía no guarda y conserva lo elegido en pantalla. Ajustes del taller guarda el modo sobre la versión leída; si otro equipo guardó antes, relee y vuelve a aplicar solo el modo elegido.

Pregunta abierta para el orquestador o Ignacio: el HTML v1.17 no está en el repositorio, así que los textos de las dos pantallas y los campos de «seguimiento de pedidos» se contrastan con él antes de aplicar. Candidatos que hoy no edita ninguna pantalla web: `cancelWindowHours`, `retentionClientMonths` y `retentionOpenQuoteDays`. Si v1.17 no los muestra, Ajustes del taller queda solo con el modo de descuento.

## Risks / Trade-offs

Permisos de administradora: la web solo oculta; la autoridad es `requireAdmin` del servidor, y se prueba que una colaboradora recibe rechazo en las cuatro acciones y no ve el contador. Escrituras entre dos teléfonos: aprobar dos veces, quitar mientras otro cambia permisos y quitar a la penúltima administradora se prueban con dos sesiones; el servidor ya resuelve cada carrera en una sola sentencia. Datos personales: nombre y correo de quien pide acceso solo llegan a administradoras, una solicitud rechazada se olvida y las pruebas usan cuentas ficticias. Modo de descuento: cambiarlo no reescribe descuentos pasados; se prueba con un pedido entregado antes del cambio.

## Migration Plan

Sin migración: se escriben los mismos campos y se llaman las mismas operaciones. Reversión: volver a mostrar el aviso de pendiente en las dos filas de Más; los modos y las cuentas guardados siguen siendo válidos para la app y el servidor.
