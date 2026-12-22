# TL;DR: «Cuenta» y «Guardado y avisos» por separado

## Intención
Que en Ajustes la florista distinga quién entra al taller de cómo va el guardado en este teléfono ([#174](https://github.com/IgnacioBarEsp/maca-cotizador/issues/174), diseño B-R2, [P-25](../../../../docs/residencia/ux/11-galeria.md)). «Cuenta» reúne iniciar sesión, crear cuenta, «Cambiar contraseña», cambiar de cuenta, cerrar sesión, borrar la cuenta y el aviso de privacidad. «Guardado y avisos» muestra el estado en una línea («Todo guardado · hora», «Sin conexión · N en espera» o conflicto), «Guardar todo ahora» y los avisos.

## Límite
Solo app. No cambia el servidor, el esquema ni las dependencias. La credencial del teléfono no cambia al cambiar la contraseña. El aviso de privacidad aparece solo si el build trae `EXPO_PUBLIC_PRIVACY_URL` (gate manual `approved-privacy-notice`). Edge, Android y capturas quedan pendientes: la nube no tiene navegador.
