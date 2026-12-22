# Propuesta: bienvenida del primer uso

Issue [#137](https://github.com/IgnacioBarEsp/maca-cotizador/issues/137). Resumen en [TLDR](TLDR.md).

## Por qué

Sin sesión, la app abría directo en Cotizar con el catálogo vacío. No había puerta ni una forma visible de entrar con la
cuenta. El piloto con MACA es el 16 de diciembre.

## Qué cambia

- `product-experience`: requisito nuevo «First-run welcome».
- `shell/FirstRunWelcome.tsx`: la bienvenida. «Entrar con mi cuenta» abre el correo y la contraseña en su lugar, con «Mostrar» y «Olvidé mi contraseña». «Usar sin cuenta, solo en este teléfono» entra sin cuenta.
- `sync/identity.ts`: `sendPasswordReset`, el enlace de Firebase para crear una contraseña nueva. La respuesta no dice si el correo tiene cuenta.
- `shell/useSession.ts`: las marcas `welcomeSeen` y `firstTip` en el meta del teléfono.
- Cotizar: un aviso, «Empieza aquí», que se va con «Entendido» o con «Desde un ramo».
- Ayuda: «Ver la bienvenida otra vez».
- F-13 en `flows/registry.ts` y `10-flujos.md`.

## Superficies

`ui`, `auth-security`, `documentation`.

## No objetivos

- Crear cuentas desde la bienvenida: sigue en Ajustes › Cuenta (P-21).
- Los tutoriales por pantalla (#352).
- El modo Oscuro.
- La celebración de barrido.
- iPhone y Face ID (#346).
