## Why

Más enumera Mi cuenta y Ayuda y recorrido sin destino conectado en la web v1.17, y el ícono de cuenta de la cabecera tampoco abre nada. En la web, una florista no puede iniciar sesión ni crear su cuenta después de haber entrado sin cuenta, cerrar sesión, cambiar de cuenta ni borrar su cuenta, ni volver a ver la bienvenida o saber qué versión tiene, aunque la app ya hace todo eso con textos autorizados.

## What Changes

- Abrir Mi cuenta desde Más y desde el ícono de cuenta de la cabecera. Sin cuenta: «Iniciar sesión» y «Crear cuenta», con la recuperación de contraseña de #520 y la ventana de P-40 y P-43 para lo hecho sin cuenta. Con cuenta: nombre, rol y límites, Guardado, Cambiar contraseña, Cambiar de cuenta, Cerrar sesión y, al final, Borrar mi cuenta con contraseña.
- Reutilizar las operaciones de `useSession` y los textos de `accountCopy.ts`, `switchCopy.ts` y `DeviceScreen` (P-21 B, P-25 B-R2, P-13, P-40 y P-43). Una solicitud pendiente o una cuenta sin acceso (#557) recibe su aviso y no ve datos del taller.
- Abrir Ayuda y recorrido con `HelpScreen`: volver a ver la bienvenida, lo que guardas, revisar que todo guarde bien y la versión instalada leída de `app.json` (0.6.3 con #551).

## Capabilities

### Modified Capabilities

- `product-experience` · Mi cuenta y Ayuda y recorrido en la web v1.17.

## Impact

[#562](https://github.com/IgnacioBarEsp/maca-cotizador/issues/562). Toca los destinos web de Más y de la cabecera; la sesión, el servidor de cuentas y la entrada de #520 se reutilizan sin campos nuevos. Depende de #520 (cerrado), de #551 para la versión 0.6.3 y de #557 para Personas y el estado `sin_acceso`. Fuera de alcance: Personas del taller (#557), las preferencias del dispositivo (#548), las preguntas frecuentes con contacto de P-24 y cambios en el servidor de cuentas.
