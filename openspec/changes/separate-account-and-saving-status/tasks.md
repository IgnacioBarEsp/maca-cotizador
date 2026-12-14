## 1. App (nube, 14 de diciembre de 2026)

- [x] 1.1 Filas «Cuenta» y «Guardado y avisos» en Ajustes con `savingSummary()`; sin banner (`settingsRows.test.ts`, `HomeScreen.test.ts`).
- [x] 1.2 «Guardado y avisos» y «Cuenta» como vistas de `DeviceScreen`; registro de flujos F-13b y F-16 actualizado (`flowContract.test.ts`).
- [x] 1.3 «Cambiar contraseña» con «Mostrar», errores en su campo, «Guardando…» y confirmación; `onProof` en `changePassword()` (`accountIdentity.test.ts`, `passwordForm.test.ts`).
- [x] 1.4 «Aviso de privacidad ↗» con `EXPO_PUBLIC_PRIVACY_URL` https (`passwordForm.test.ts`).
- [x] 1.5 App `tsc` y 1139 pruebas de vitest más 17 de `node --test` en la nube.

## 2. Recorridos y gates (pendiente en la PC)

- [ ] 2.1 `sdd:ready:propose -- --issue 174`: en la nube falla `github.issue` porque `gh` usa GraphQL, que aquí está bloqueado.
- [ ] 2.2 Edge: `test-account-roles.mjs` (paso nuevo #174), `test-account-switch.mjs` (lo perdido ahora en «Guardado y avisos») y `test-settings-routes.mjs`, con capturas a 360 × 800 al 100 % y al 200 %.
- [ ] 2.3 Android (S21) y lector de pantalla con el lote de #254.
- [ ] 2.4 Gate manual `approved-privacy-notice` (Ignacio con la responsable de los datos) y `pilot-invitation-route`.
- [ ] 2.5 `sdd:ready:archive -- --change separate-account-and-saving-status --run-local`, PR, CI, fusión y archivo.
