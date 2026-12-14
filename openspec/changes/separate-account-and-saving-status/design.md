# Diseño: separate-account-and-saving-status

## Decisión de diseño
B-R2 de [P-25](../../../docs/residencia/ux/11-galeria.md), elegida por delegación (CX-174R2) con la crítica de Gemini. Excepción local a la regla 9: «Cambiar contraseña» es vista completa, no hoja, para que quepan el teclado, tres campos con su error y el texto al 200 % a 360 × 800.

## Cómo se arma
- Un solo `DeviceScreen` con `view: 'cuenta' | 'guardado'`. Así la decisión del cambio de cuenta, lo apartado y los avisos con «Deshacer» siguen en un solo estado; cada vista muestra solo su parte. Lo apartado (P-13) se queda en «Cuenta» porque se resuelve entrando con esa cuenta.
- `savingSummary()` (puro, en `saveStatus.ts`) da las palabras de la fila y de la vista: «Todo guardado · hora» con la última lectura de la cuenta, «Sin conexión · N en espera», «Sin respuesta · N en espera» y «N cambio(s) con conflicto» cuando todos los avisos son conflictos. Lo demás usa `saveStatus()` sin cambios. `useSavingSummary()` lo calcula igual en Ajustes y en la vista.
- `passwordForm.ts` (puro): revisión de los tres campos, a qué campo va cada mensaje del servicio y `privacyUrl()`, que solo acepta https.
- `Field` gana `reveal` («Mostrar»/«Ocultar» con nombre accesible propio) y `ActionRow` gana `go` (chevron).

## Contraseña y sesión
El brief pedía guardar el nuevo idToken en la sesión. La sesión de MACA no guarda tokens de Firebase: el teléfono guarda con su credencial de dispositivo (`linkDevice`/`renewCredential`), que no cambia con la contraseña. Guardar el idToken no tendría quién lo leyera. En su lugar, `changePassword()` recibe `onProof`: tras comprobar la contraseña actual y antes de `accounts:update`, la sesión revisa que el uid de la prueba sea el de este teléfono; si no, se detiene sin cambiar nada. Después también revisa el uid del token nuevo. Pregunta para Orquestador: si quiere renovar la credencial tras el cambio, es `renewCredential` y va en otro cambio.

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
