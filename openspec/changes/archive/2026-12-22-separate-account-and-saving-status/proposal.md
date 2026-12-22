# Propuesta: separate-account-and-saving-status

## Por qué
[#174](https://github.com/IgnacioBarEsp/maca-cotizador/issues/174): Ignacio pidió que «Cuenta» sirva para entrar, salir, cambiar contraseña y ver el aviso de privacidad, y que lo pendiente viva en su propio apartado (aprobado el 2 de diciembre de 2026). El diseño B-R2 de [P-25](../../../../docs/residencia/ux/11-galeria.md) se eligió por delegación.

## Qué cambia
- Ajustes: dos filas, «Cuenta» (nombre y rol) y «Guardado y avisos» (estado en una línea, en rojo si pide acción). Se quita el banner «Hay un aviso en «Cuenta».».
- «Guardado y avisos»: estado, lo pendiente, «Guardar todo ahora», lo perdido al restaurar, avisos y conflictos. Sin cuenta o con la contraseña vencida, una fila lleva a «Cuenta».
- «Cuenta»: «Cambiar contraseña ›» aparte de «Cambiar de cuenta» y «Cerrar sesión»; «Borrar mi cuenta…» más aparte; «Aviso de privacidad ↗» al final, con o sin sesión, solo con `EXPO_PUBLIC_PRIVACY_URL` https.
- «Cambiar contraseña»: vista completa con «Mostrar» en cada campo, errores bajo su campo, «Guardando…» y «Contraseña cambiada.».
- `changePassword()` comprueba, antes de cambiar nada, que la prueba de la contraseña actual sea de la cuenta de este teléfono.

## Superficies
`documentation`, `ui`, `auth-security`, `backend-api` y `data-migration-sync` (las del issue). `backend-api` y `data-migration-sync` quedan sin cambios: no se toca el servidor ni la cola; solo se lee el estado.

## Dependencias
#171 (Cotizar sin barra, fusionado). #308 (diseño P-25, fusionado). `feat/cambiar-contrasena-identidad` (base).

## No objetivos
Registro público, recuperación de contraseña, preguntas de Ayuda y cambios a cotizaciones. «Borrar mi cuenta» ya existía (P-21) y no cambia. El contenido y la aprobación del aviso de privacidad salen del alcance (nota de Orquestador en #174, 14 de diciembre de 2026): son el gate manual `approved-privacy-notice` de Ignacio, en «Te espera a ti». Este change solo pone la fila cuando el build trae `EXPO_PUBLIC_PRIVACY_URL` https.

## Gates manuales
- `pilot-invitation-route`: aprobado en #174; evidencia PR #294 (cuentas con rol).
- `approved-privacy-notice`: fuera de este change (ver No objetivos).

## Riesgos
- Credencial del teléfono desincronizada al cambiar la contraseña: no aplica; el teléfono guarda con su credencial de dispositivo, que el cambio no toca (ver [diseño](design.md)).
- Avisos inaccesibles al quitar el banner: la fila «Guardado y avisos» dice el estado en rojo y abre los avisos.
- idToken tras el cambio: resuelto por Orquestador (14 de diciembre de 2026). No hace falta guardarlo ni `renewCredential`: el servidor autentica solo con la credencial del dispositivo y Firebase se pide al enlazar, revocar o borrar (ver diseño).

## Rollback
Revertir los commits de la rama. No hay migración ni cambio de servidor.
