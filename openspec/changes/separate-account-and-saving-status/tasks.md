## 1. App (nube, 14 de diciembre de 2026)

- [x] 1.1 Filas «Cuenta» y «Guardado y avisos» en Ajustes con `savingSummary()`; sin banner (`settingsRows.test.ts`, `HomeScreen.test.ts`).
- [x] 1.2 «Guardado y avisos» y «Cuenta» como vistas de `DeviceScreen`; registro de flujos F-13b y F-16 actualizado (`flowContract.test.ts`).
- [x] 1.3 «Cambiar contraseña» con «Mostrar», errores en su campo, «Guardando…» y confirmación; `onProof` en `changePassword()` (`accountIdentity.test.ts`, `passwordForm.test.ts`).
- [x] 1.4 «Aviso de privacidad ↗» con `EXPO_PUBLIC_PRIVACY_URL` https (`passwordForm.test.ts`).
- [x] 1.5 App `tsc` y 1139 pruebas de vitest más 17 de `node --test` en la nube.
- [x] 1.6 Revisión NUBE-174B (Opus, 1 Major y 4 Minor): el conflicto ya no tapa contraseña vencida, teléfono desconectado ni «Actualiza la app» (`saveStatus.test.ts`); un solo envío con doble toque o Enter (`passwordForm.test.ts`); cuenta desactivada o inexistente con mensaje propio (`accountIdentity.test.ts`); foco al título al abrir; «Mostrar» dice su estado con su palabra. App `tsc` y 1142 pruebas de vitest más 24 de `node --test`.
- [x] 1.7 NUBE-174C: recorridos de Edge al día con B-R2 (`test-account-roles`, `test-settings-undo`, `test-quote-entry`, `test-device-retention`) y hora en «Todo guardado» de la fixture (`settingsFixture.test.ts`). App `tsc` y 1143 pruebas de vitest más 24 de `node --test`. Edge: SKIP en la nube; lo corre Orquestador en la PC.

## 2. Recorridos y gates (pendiente en la PC)

- [ ] 2.1 `sdd:ready:propose -- --issue 174`: en la nube falla `github.issue` porque `gh` usa GraphQL, que aquí está bloqueado.
- [ ] 2.2 Edge: `test-account-roles.mjs` (paso nuevo #174), `test-account-switch.mjs` (lo perdido ahora en «Guardado y avisos») y `test-settings-routes.mjs`, con capturas a 360 × 800 al 100 % y al 200 %.
- [ ] 2.3 Android (S21) y lector de pantalla con el lote de #254.
- [x] 2.4 `pilot-invitation-route`: aprobado en #174 con el PR #294 como evidencia (cuentas con rol). El aviso de privacidad salió del alcance de este change (nota de Orquestador en #174, 14 de diciembre de 2026): `approved-privacy-notice` es un gate manual de Ignacio fuera del change y está en «Te espera a ti». Sin `EXPO_PUBLIC_PRIVACY_URL` https la fila no se muestra.
- [ ] 2.5 `sdd:ready:archive -- --change separate-account-and-saving-status --run-local`, PR, CI, fusión y archivo.
