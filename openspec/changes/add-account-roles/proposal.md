## Why

Issue [#292](https://github.com/IgnacioBarEsp/maca-cotizador/issues/292).

Hoy solo entra quien Ignacio da de alta en el allowlist del Worker (`alta-cuenta`). Las socias ya trabajan con ayudantes que también usarían la app, y el pedido del 13 de diciembre de 2026 es que no dependan de él: crear cuenta, entrar, cerrar sesión, cambiar de cuenta y borrarla desde la app, con dos administradoras que aprueban a quien llega y eligen sus permisos. Nadie con el enlace debe entrar sin esa aprobación.

## What Changes

- **Cuentas y roles en el Worker.** Tabla `accounts` (rol `admin` o `colaboradora`, estado `pendiente` o `activa`, permisos). El allowlist sigue siendo la puerta: una cuenta entra solo si está en él. Quien está en el allowlist sin fila es administradora (las fundadoras de hoy).
- **Solicitud.** `POST /api/v1/accounts/request` con token fresco y nombre: queda `pendiente`. Tope de 20 pendientes; una solicitud se olvida a los 30 días.
- **Administración.** `GET /api/v1/account` (quién soy y, si soy administradora, cuántas esperan), `GET /api/v1/accounts` y `POST /api/v1/accounts/:uid` con `aprobar`, `rechazar`, `cambiar` y `quitar`. Quitar a alguien revoca sus teléfonos (`device_revoked` con `revoked: 'account'`). La última administradora no se degrada, no se quita ni se borra.
- **Permisos.** `catalogo` (ramos, insumos, precios, envíos y reglas) y `pedidos` (pedidos y pagos). Cotizar y registrar clientas siempre se puede. Un cambio sin permiso se rechaza con `sin_permiso` y la app dice que pida el permiso en «Cuenta». Por defecto, quien llega no tiene permisos extra.
- **Borrar mi cuenta.** `POST /api/v1/account/delete` con contraseña fresca: el Worker la olvida y revoca sus teléfonos; después la app borra lo de esa cuenta en el teléfono y la cuenta de Firebase.
- **App (P-21, P-22).** «Cuenta» en lugar de «Tu cuenta y este teléfono»; «Iniciar sesión» / «Crear cuenta»; «Cambiar de cuenta» y «Cerrar sesión» (lo no enviado se aparta como en P-13); «Personas» para administradoras; «Borrar mi cuenta…» al final. Preferencias dice «Vibración, avisos y fechas especiales» y contiene «Fechas especiales».
- **Respaldo mensual.** Guarda las cuentas activas con su rol, sin nombre ni correo; no guarda solicitudes.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-foundation`: cuentas propias con aprobación, roles y permisos; cerrar sesión y borrar la cuenta.

## Impact

- **Servidor:** `migrations/0005_accounts.sql`, `accounts.ts` (nuevo), `auth.ts`, `sync.ts`, `index.ts`, `backup.ts`, `backup-format.ts`.
- **Shared:** `domain/accounts.ts` (nuevo), `ErrorBody.account`.
- **App:** `identity.ts`, `useSession.ts`, `DeviceScreen.tsx`, `PeopleSection.tsx` (nuevo), `AjustesScreen.tsx`, `PreferencesScreen.tsx`, `settingsRows.ts`, `deviceNotices.ts`, registro de flujos y textos «Cuenta».
- **Documentación:** `10-flujos.md` (F-13b, F-14, conteo de acciones con guarda), `11-galeria.md` (P-21, P-22). Pendiente para Orquestador: guía 07 (registro en Firebase, `alta-cuenta` ahora da de alta administradoras), manual de usuario y D-nnn.
- **Dependencias:** ninguna nueva. **Secretos:** ninguno nuevo.
