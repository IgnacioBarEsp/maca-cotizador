# Línea base de #654

Estado de `main` en `344f4a5b` (merge de #652, con la base web v1.18 de #643 en `c8eb86f9`). No hay código de este change todavía.

| Pieza | Comportamiento actual | Dónde |
|---|---|---|
| Personas del taller | Pantalla v1.17 con grupos Por aprobar, Con acceso y Sin acceso; usa la API real de cuentas para aprobar, rechazar, cambiar permisos, quitar y devolver acceso. | `product/app/src/ui/People117.web.tsx`, `product/app/src/order/people117.ts`, `product/server/src/accounts.ts` |
| Mi cuenta | Vista v1.17 de perfil, rol, correo, bio, permisos, editar perfil, cambiar contraseña, cambiar de cuenta, cerrar sesión y borrar cuenta. El shell conserva origen y foco al volver. | `product/app/src/ui/Account117.web.tsx`, `product/app/src/order/accountProfile117.ts`, `product/app/src/ui/accountCopy.ts`, `product/app/src/shell/ConnectedQuote117.tsx` |
| Entrada | Bienvenida v1.17 con iniciar sesión, crear cuenta, recuperar acceso y seguir sin cuenta según política; formularios separados, solicitud pendiente sin acceso y conversión de trabajo local al vincular. | `product/app/src/ui/Welcome117.tsx`, `Entry117.tsx`, `EntryForm117.tsx`, `ConnectedEntry117.tsx`, `FirstRunWelcome.tsx`, `product/app/src/shell/entryPolicy117.ts`, `Root.tsx` |
| Sesión y trabajo guardado | Cambio de cuenta con trabajo apartado, restauración al volver, avisos de rechazos/conflictos y revocación con ámbito propio; ya probado en `useSession` y `accountLink`. | `product/app/src/shell/useSession.ts`, `accountLink.ts`, `product/app/src/sync/recovered.ts` |
| PIN local | PIN de 4 dígitos con prueba PBKDF2 local, bloqueo tras inactividad, 5 intentos con espera creciente y «Olvidé mi PIN» que solo borra tras cerrar sesión. La configuración vive en Preferencias. | `product/app/src/ui/pinLock117.ts`, `PinLock117.web.tsx`, `ConnectedQuote117.tsx`, `product/app/src/ui/Preferences117.web.tsx` |
| Ayuda | Pantalla v1.17 con «Volver a ver», temas desplegables, valores reales del taller, «Revisar que todo guarde bien» y pruebas sin cuenta solo en invitada. Hoy tiene ocho temas visibles; el canon P-134 pide diez temas en renglones/hojas. | `product/app/src/ui/Help117.web.tsx`, `HelpScreen.tsx`, `helpStyle117.ts` |
| Canon y diseño | P-134 registrado en la galería como HTML final v1.18, elegido por Ignacio el 21 de diciembre de 2026; el protocolo 08 v2 exige revisión de diseño por cada cambio visible. | `docs/residencia/ux/11-galeria.md`, `docs/residencia/ux/08-protocolo-de-diseno.md` |
| Coordinación | #651 (F15–F18) trabaja el marco móvil, Más/Ajustes, preferencias y PIN; #643 ya quedó integrada. | #651, #643 |

La baseline no contiene datos reales ni archivos privados versionados.
