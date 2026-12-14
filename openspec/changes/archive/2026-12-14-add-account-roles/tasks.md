## 1. Servidor

- [x] 1.1 `0005_accounts.sql`, `accounts.ts`, rutas, `requireLinkable` con pendientes, rol y permisos en `authenticate`, `sin_permiso` en `sync.ts`, revocación solo propia para colaboradoras.
- [x] 1.2 Respaldo: `accounts` en `BACKUP_TABLES`; el mensual sin nombre ni correo ni pendientes.
- [x] 1.3 15 pruebas nuevas en `server/test/accounts.test.ts`.

## 2. App (P-21, P-22)

- [x] 2.1 `identity.ts`: crear cuenta, pedir acceso, borrar en el Worker y en Firebase, `AccountClient`.
- [x] 2.2 `useSession.ts`: cuenta, personas, registro, cerrar sesión y borrar cuenta reutilizando `switchAccount`.
- [x] 2.3 «Cuenta», «Personas», Preferencias con «Fechas especiales», aviso `sin_permiso`; registro de flujos y `10-flujos.md`.
- [x] 2.4 Pruebas: `accountIdentity.test.ts`, `settingsRows.test.ts`, contrato de flujos y de diseño, fixture de Ajustes con `?cuenta=admin|colaboradora`.

## 3. Revisión

- [x] 3.1 Segunda revisión independiente en contexto limpio (Claude, subagente): 0 Blockers, 2 Majors, 6 Minors, 3 Nits.
  - M1 borrar la cuenta revocaba sus teléfonos como dispositivo (un teléfono compartido borraba lo apartado de otra cuenta): ya no; sale del allowlist y recibe `revoked: 'account'` (D-054).
  - M2 si la solicitud no llegaba, «Crear cuenta» e «Iniciar sesión» se mandaban una a la otra: con `EMAIL_EXISTS` la app entra con la misma contraseña y vuelve a pedir acceso.
  - m3 «aprobar» y «cambiar» ya no devuelven el acceso a quien salió del allowlist; una fila huérfana vuelve a ser solicitud. m4 orden Worker → teléfono → Firebase y mensaje honesto. m5 borrar no deja lo perdido al restaurar ni lo apartado. m7 `alta-cuenta` sobre una solicitud da administradora. m8 el respaldo mensual pagina por filas leídas. Nit orden de `listAccounts`.
  - Quedan: m6 (la app no oculta lo que la colaboradora no puede cambiar; el servidor lo rechaza y la app lo dice), nit del aviso de cierre de sesión que cuenta solo cambios, nit de fotos sin permiso `catalogo`.

- [x] 3.2 Ronda 2 de Orquestador (#292), en `sdd/cuentas-roles`: M1 la colaboradora ve lo que cambia una administradora; M2 «Iniciar sesión» y «Crear cuenta» como una tarea (sin «Este teléfono», una línea de ayuda, aviso bajo su botón); m3 contorno desactivado legible, cabecera con crema, interruptores ≥ 48 px; m4 «Correo sin confirmar» como aviso, rechazar libera el tope (prueba), notas de respaldos y 0005 en `design.md`; fotos sin `catalogo` se quedan (decisión 12); pregunta 5 en la decisión 11.

- [x] 3.3 Ronda 3 de Orquestador (Edge 14/17): cabecera opaca sobre la parte que se desplaza, recortada debajo; sin «Sin cuenta» y ayuda de «Crear cuenta» en dos líneas para que su botón quede arriba de la barra inferior a 360 × 800; el formulario guarda su altura mayor para que el título no salte al volver a «Iniciar sesión». El recorrido de Edge revisa que nada se dibuje encima de «‹ Ajustes».

## 4. Pendiente en la PC (Orquestador)

- [x] 4.1 Issue y `sdd:ready:propose -- --issue N` (en la nube `gh` no tiene GraphQL); `readiness.json`.
- [x] 4.2 Recorrido en Edge `scripts/test-account-roles.mjs` con capturas a 360, 390 y 1280 y al 200 % (galería P-21, P-22) y crítica externa. Evidencia: E-076.
- [x] 4.3 Pasa a #65 (`prepare-production-deployment`): la guía 07 §10 vive en ese change. Habilitar en Firebase de producción el registro con correo y el borrado de cuenta es un paso de Ignacio que queda escrito ahí, igual que `alta-cuenta` = administradora y la migración 0005 con `revisar-migraciones`.
- [x] 4.4 D-nnn en `03-decisions.md` con las decisiones de `design.md`; manual de usuario («Cuenta»).
