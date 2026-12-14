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

## Revisión adversarial
Ver `tasks.md` §3 (segunda revisión independiente en contexto limpio).
