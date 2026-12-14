# Diseño

## Decisiones (por delegación; Ignacio o las socias pueden cambiarlas)

1. **El allowlist sigue siendo la puerta.** `accounts` guarda rol, estado y permisos; aprobar inserta en el allowlist en el mismo `batch`. Así `revisar-migraciones`, `alta-cuenta` y la revocación por cuenta (D-054) siguen igual, y una cuenta pendiente nunca obtiene credencial (`not_allowed` con `account: 'pending'`).
2. **Fundadoras sin fila = administradoras.** La migración inserta como `admin` a todo `uid` del allowlist; el `LEFT JOIN` trata igual a quien `alta-cuenta` agregue después.
3. **Permisos solo en escrituras.** `catalogo` cubre `setting`, `material` y `model`; `pedidos`, `order` y `payment`. `quote` y `client` siempre. Las lecturas no cambian: una colaboradora ve costos (fuera de alcance; anotar si las socias lo piden).
4. **Por defecto, sin permisos extra.** Lo más seguro mientras una administradora no decide; ella los da al aprobar.
5. **Aviso dentro de la app, sin correo.** Mandar correo exigiría Email Routing con dominio verificado o un servicio pagado y un secreto nuevo; queda como seguimiento. La fila «Cuenta» muestra «N por aprobar» y la app vuelve a leer cada 5 minutos.
6. **Acciones de administradora con la credencial del teléfono.** No piden contraseña: el teléfono ya está tras PIN o biometría. Borrar la cuenta propia sí pide contraseña fresca.
7. **La última administradora.** Cada `UPDATE`/`DELETE` que la quitaría lleva en su `WHERE` el conteo de administradoras restantes, en una sola sentencia: dos teléfonos a la vez no la dejan sin nadie.
8. **Cerrar sesión no revoca el teléfono en el servidor**: lo no enviado queda apartado (P-13) y puede enviarse al volver a entrar.
9. **Borrar la cuenta:** primero el Worker (si falla no se borra nada), luego el teléfono, luego Firebase. Si Firebase falla, se dice; queda un acceso de Firebase huérfano que ya no entra a MACA (límite conocido).
10. **Colaboradora:** solo revoca sus propios teléfonos.
11. **`alta-cuenta` sobre una solicitud pendiente la hace administradora** (m7, a propósito). La guía 07 dice que `alta-cuenta` es el alta de una administradora por el operador; si una fundadora ya había pedido acceso desde la app, el alta del operador gana sobre la solicitud. Para una ayudante, el camino es «Aprobar» en «Personas». Revertir es una línea en `requireLinkable` (`auth.ts`) y una prueba.
12. **Fotos sin permiso `catalogo` (m4 de Orquestador, se queda así).** El `PUT /api/v1/images/:key` lo usan también las fotos de referencia de cotizaciones y pedidos, que toda colaboradora puede guardar; la llave es aleatoria y no dice para qué es. Pedir `catalogo` ahí rompería esas fotos. Lo que protege el catálogo es la escritura: una colaboradora sin `catalogo` no puede poner `photoKey` en un ramo o insumo (`sin_permiso` en `sync.ts`), y una llave ya escrita no se puede reemplazar (escritura única con hash).
13. **Tope de 20 solicitudes.** Una fila por persona (`uid`): volver a pedir no ocupa otro lugar. Rechazar borra la fila y libera su lugar; las de más de 30 días se olvidan solas. Quien llene el tope a propósito necesita 20 cuentas de Firebase; una administradora las rechaza desde «Personas».

## Datos que quedan (anotado por m4 de Orquestador)

- **Respaldos diarios:** guardan `accounts` completa, con nombre y correo de solicitudes y cuentas, hasta su plazo de retención (se conservan los 30 diarios más recientes, `KEEP_BACKUPS`); una solicitud rechazada o una cuenta borrada sigue en los diarios ya hechos hasta que salen de esos 30. El mensual no guarda pendientes ni nombre ni correo.
- **Migración 0005:** con la tabla `accounts` presente, volver a aplicarla falla en `CREATE TABLE` y no cambia nada. Pero si se borran la tabla y su registro en `d1_migrations` y se vuelve a aplicar, su `INSERT … SELECT FROM allowlist` vuelve administradoras a todas las del allowlist, colaboradoras incluidas. No re-aplicar 0005; para corregir roles, «Personas».

## Revisión adversarial
Ver `tasks.md` §3 (segunda revisión independiente en contexto limpio).
