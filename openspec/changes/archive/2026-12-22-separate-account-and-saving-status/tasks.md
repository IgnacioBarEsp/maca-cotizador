## 1. App (nube, 14 de diciembre de 2026)

- [x] 1.1 Filas «Cuenta» y «Guardado y avisos» en Ajustes con `savingSummary()`; sin banner (`settingsRows.test.ts`, `HomeScreen.test.ts`).
- [x] 1.2 «Guardado y avisos» y «Cuenta» como vistas de `DeviceScreen`; registro de flujos F-13b y F-16 actualizado (`flowContract.test.ts`).
- [x] 1.3 «Cambiar contraseña» con «Mostrar», errores en su campo, «Guardando…» y confirmación; `onProof` en `changePassword()` (`accountIdentity.test.ts`, `passwordForm.test.ts`).
- [x] 1.4 «Aviso de privacidad ↗» con `EXPO_PUBLIC_PRIVACY_URL` https (`passwordForm.test.ts`).
- [x] 1.5 App `tsc` y 1139 pruebas de vitest más 17 de `node --test` en la nube.
- [x] 1.6 Revisión NUBE-174B (Opus, 1 Major y 4 Minor): el conflicto ya no tapa contraseña vencida, teléfono desconectado ni «Actualiza la app» (`saveStatus.test.ts`); un solo envío con doble toque o Enter (`passwordForm.test.ts`); cuenta desactivada o inexistente con mensaje propio (`accountIdentity.test.ts`); foco al título al abrir; «Mostrar» dice su estado con su palabra. App `tsc` y 1142 pruebas de vitest más 24 de `node --test`.
- [x] 1.7 NUBE-174C: recorridos de Edge al día con B-R2 (`test-account-roles`, `test-settings-undo`, `test-quote-entry`, `test-device-retention`) y hora en «Todo guardado» de la fixture (`settingsFixture.test.ts`). App `tsc` y 1143 pruebas de vitest más 24 de `node --test`. Edge: SKIP en la nube; lo corre Orquestador en la PC.
- [x] 1.8 NUBE-174D (crítica de Antigravity a las capturas): títulos de Ajustes envuelven al 200 %; campos de «Cambiar contraseña» con línea inferior `fieldLine` #7D8A96 (3.14:1) sobre crema y foco en tinta; «Guardando…» sólido (`busy`); «‹ Cuenta» arriba y sin ayuda fija. `cuenta174d.test.ts`, App `tsc` y 1148 pruebas de vitest. Edge y capturas: PC.

## 2. Recorridos y gates (pendiente en la PC)

- **Sin hacer, cancelada al cerrar (21 dic).** 2.1 `sdd:ready:propose -- --issue 174`: en la nube falla `github.issue` porque `gh` usa GraphQL, que aquí está bloqueado. **Motivo:** No se repitió fuera de la nube.
- **Sin hacer, cancelada al cerrar (21 dic).** 2.2 Edge: `test-account-roles.mjs` (paso nuevo #174), `test-account-switch.mjs` (lo perdido ahora en «Guardado y avisos») y `test-settings-routes.mjs`, con capturas a 360 × 800 al 100 % y al 200 %. **Motivo:** No quedó registro de esos tres recorridos y #416 rehízo las pantallas.
- **Sin hacer, cancelada al cerrar (21 dic).** 2.3 Android (S21) y lector de pantalla con el lote de #254. **Motivo:** Prueba en el S21 no registrada.
- [x] 2.4 `pilot-invitation-route`: aprobado en #174 con el PR #294 como evidencia (cuentas con rol). El aviso de privacidad salió del alcance de este change (nota de Orquestador en #174, 14 de diciembre de 2026): `approved-privacy-notice` es un gate manual de Ignacio fuera del change y está en «Te espera a ti». Sin `EXPO_PUBLIC_PRIVACY_URL` https la fila no se muestra.
- **Sin hacer, cancelada al cerrar (21 dic).** 2.5 `sdd:ready:archive -- --change separate-account-and-saving-status --run-local`, PR, CI, fusión y archivo. **Motivo:** La puerta de archivo no pasa; el PR #311 se fusionó con su CI en verde.

## Cierre administrativo (21 de diciembre de 2026)

Entran los dos requisitos de la cuenta: cambiar la contraseña y el aviso de privacidad. Los dos de Ajustes están en `no-sincronizado.md`.

El requisito de la contraseña se ajustó a la app: el botón dice «Ver», y al terminar regresa a «Cuenta» con «Cambiaste tu contraseña.».

La puerta de archivo no pasa y no se cambió ningún `pending` de `readiness.json`: falta evidencia que nunca se tomó.
Se cierra por D-067, con las tareas sin hacer escritas como tales.
