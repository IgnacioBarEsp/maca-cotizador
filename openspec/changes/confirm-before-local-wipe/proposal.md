## Why

La auditoría de leyes UX (PR #373, `docs/residencia/ux/15-leyes-ux.md`) marcó Sev 3: en Cuenta, entrar reemplaza lo capturado en el teléfono sin decir qué se pierde. El código lo confirma (ver `brownfield-baseline.md`): con «Usar sin cuenta» (P-31, P-32) una florista puede cotizar y registrar clientas sin cuenta, y el primer vínculo lo borra todo sin copia.

## What Changes

- `planLink` devuelve `confirm-local` cuando un teléfono sin cuenta tiene algo sin enviar y la florista no confirmó; nada se vincula, retira ni borra.
- `useSession.link` acepta `discardLocal` y expone `localPrompt` con el conteo en palabras de florista («2 cotizaciones y 1 clienta»).
- Cuenta: la ventana de la casa nacida de «Entrar con mi cuenta» ofrece «Seguir sin cuenta» y «Entrar y borrar …» (P-40 A, por delegación). La bienvenida ofrece la misma opción bajo su aviso.
- Recorrido Edge nuevo `scripts/test-local-sign-in.mjs`; la fixture de Ajustes conoce los dos campos nuevos.

## Non-goals

- Llevar lo hecho sin cuenta a la cuenta (P-40 B): seguimiento en #374.
- Cambiar el cambio entre dos cuentas (#262) o la revocación.

## Surfaces

`ui`, `data-migration-sync`, `documentation`. Sin cambio de esquema, protocolo ni Worker.

## Rollback

Revertir el PR; no hay datos ni esquema que deshacer.
