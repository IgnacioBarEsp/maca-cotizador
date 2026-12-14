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

- [ ] 3.1 Segunda revisión independiente en contexto limpio; Blockers y Majors corregidos.

## 4. Pendiente en la PC (Orquestador)

- [ ] 4.1 Issue y `sdd:ready:propose -- --issue N` (en la nube `gh` no tiene GraphQL); `readiness.json`.
- [ ] 4.2 Recorrido en Edge `scripts/test-account-roles.mjs` con capturas a 360, 390 y 1280 y al 200 % (galería P-21, P-22) y crítica externa.
- [ ] 4.3 Producción: habilitar registro con correo y borrado de cuenta en Firebase; actualizar guía 07 §10 (`alta-cuenta` = alta de administradora); migración 0005 con `revisar-migraciones`.
- [ ] 4.4 D-nnn en `03-decisions.md` con las decisiones de `design.md`; manual de usuario («Cuenta»).
