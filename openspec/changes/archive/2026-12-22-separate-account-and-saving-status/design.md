# Diseño: separate-account-and-saving-status

## Decisión de diseño
B-R2 de [P-25](../../../../docs/residencia/ux/11-galeria.md), elegida por delegación (CX-174R2) con la crítica de Gemini. Excepción local a la regla 9: «Cambiar contraseña» es vista completa, no hoja, para que quepan el teclado, tres campos con su error y el texto al 200 % a 360 × 800.

## Cómo se arma
- Un solo `DeviceScreen` con `view: 'cuenta' | 'guardado'`. Así la decisión del cambio de cuenta, lo apartado y los avisos con «Deshacer» siguen en un solo estado; cada vista muestra solo su parte. Lo apartado (P-13) se queda en «Cuenta» porque se resuelve entrando con esa cuenta.
- `savingSummary()` (puro, en `saveStatus.ts`) da las palabras de la fila y de la vista: «Todo guardado · hora» con la última lectura de la cuenta, «Sin conexión · N en espera», «Sin respuesta · N en espera» y «N cambio(s) con conflicto» cuando todos los avisos son conflictos. Lo demás usa `saveStatus()` sin cambios. `useSavingSummary()` lo calcula igual en Ajustes y en la vista.
- `passwordForm.ts` (puro): revisión de los tres campos, a qué campo va cada mensaje del servicio y `privacyUrl()`, que solo acepta https.
- `Field` gana `reveal` («Mostrar»/«Ocultar» con nombre accesible propio) y `ActionRow` gana `go` (chevron).

## Contraseña y sesión
El brief pedía guardar el nuevo idToken en la sesión. La sesión de MACA no guarda tokens de Firebase: el teléfono guarda con su credencial de dispositivo (`linkDevice`/`renewCredential`), que no cambia con la contraseña. Guardar el idToken no tendría quién lo leyera. En su lugar, `changePassword()` recibe `onProof`: tras comprobar la contraseña actual y antes de `accounts:update`, la sesión revisa que el uid de la prueba sea el de este teléfono; si no, se detiene sin cambiar nada. Después también revisa el uid del token nuevo. Respuesta de Orquestador (14 de diciembre de 2026): no hace falta `renewCredential`; `product/server/src/auth.ts` autentica solo con el hash de la credencial del dispositivo y Firebase solo se pide al enlazar, revocar o borrar. No guardar el idToken es correcto.

## Revisión adversarial (nube, 14 de diciembre de 2026)
Código:
- Orden de hooks: `useSavingSummary` va antes de los `return` tempranos en Ajustes y en `DeviceScreen`. PASS.
- Atrás de Android con la vista de contraseña abierta: `useBack` de «Cuenta» se apaga y la vista tiene el suyo. PASS por código; SKIP en Android.
- Cuenta de otra persona: prueba `se detiene antes de cambiar nada` (un solo fetch). PASS.
- Fuga de secretos: los campos no se escriben en avisos ni registros; la fixture usa contraseñas ficticias. PASS.
Diseño:
- Sin banner, el aviso de contraseña vencida sigue a un toque: fila en rojo y fila «Escribir mi contraseña en Cuenta». PASS por código; SKIP en navegador.
- 200 %: título y valor de las filas se apilan (`large`). SKIP en navegador.
Bloqueadores 0, mayores 0 en lo que se pudo revisar; lo visual queda pendiente en Edge.

## Aviso de privacidad y gates
El aviso de privacidad salió del alcance (nota de Orquestador en #174, 14 de diciembre de 2026): `approved-privacy-notice` es un gate manual de Ignacio fuera de este change. El código no depende de él: `privacyUrl()` solo dibuja la fila con una `EXPO_PUBLIC_PRIVACY_URL` https. `pilot-invitation-route` está aprobado en #174 con el PR #294 como evidencia.

## Revisión NUBE-174B (Opus, 14 de diciembre de 2026)
- Major: `savingSummary()` cambiaba cualquier estado en rojo por «N cambio con conflicto» cuando todos los avisos eran conflictos, y la fila dejaba de pedir la contraseña, entrar otra vez o actualizar. Ahora la regla del conflicto no aplica con `needs_password`, `revoked` ni `update_required`. Corregido con prueba (escenario «Password to type again»).
- Minor: doble toque o Enter más toque enviaba dos veces; ahora un guardia en `useRef` (`runOnce`) deja salir una sola petición. Corregido con prueba.
- Minor: cuenta desactivada o inexistente decía «Revisa tu internet»; ahora «Esta cuenta ya no está activa. Pide ayuda a quien administra.». Corregido con prueba.
- Minor: al abrir la vista, el foco va al título (`Title` con `focusRef`). SKIP en navegador.
- Minor: «Mostrar» dice su estado. En la re-revisión (Sonnet) el estado más la palabra cambiante sonaba doble («Ocultar, activado»); se dejó un solo mecanismo, la palabra «Mostrar»/«Ocultar» en el nombre, que además conserva la palabra visible en el nombre accesible (NUBE-174C).

## Recorridos NUBE-174C (14 de diciembre de 2026)
- `test-account-roles`: los campos se buscan por el inicio de su nombre, porque un campo con error suma el error a su nombre.
- `test-settings-undo`: las fechas especiales viven en Ajustes › Preferencias desde P-21 (ya en main), y los avisos en «Guardado y avisos» desde #174; el recorrido entra por ahí. Sin banner: la fila dice «3 avisos por revisar».
- `test-quote-entry` y `test-device-retention`: el estado de guardado se lee en la fila «Guardado y avisos», no en un banner ni en «Cuenta».
- La fixture de Ajustes da una última lectura ficticia a un teléfono enlazado, y la fila dice «Todo guardado · 10:42 a. m.» como B-R2. En la app la hora viene de `META.lastPullAt`.

## Revisión NUBE-174D (capturas reales, 14 de diciembre de 2026)
- Blocker: al 200 % «Precios y descuentos» y «Reglas de tus cotizaciones» se cortaban a la derecha. En main ya pasaba: el título vivía en una fila sin `flexShrink`. Ahora la fila y el título se encogen (`flexShrink: 1`, `minWidth: 0`) y el título envuelve.
- Major: los campos de «Cambiar contraseña» eran cajas blancas con borde `lineStrong` (1.53:1 sobre crema). Ahora siguen B-R2: sin caja, una línea inferior `fieldLine` #7D8A96 (3.14:1) sobre crema; con el foco, la línea es tinta de 2 px y en la web no se dibuja el contorno de la caja. Con error, la línea es roja. «Guardando…» conserva el botón sólido (`busy`), sin desvanecerse a gris.
- Minor: «‹ Cuenta» va arriba de la vista, con el mismo encabezado opaco de «Cuenta», para que la salida se vea al 200 % sin desplazarse. Se quitó la ayuda fija bajo «Contraseña nueva»: la regla llega como su error («Escribe al menos 6 letras o números.»), como en B-R2.
