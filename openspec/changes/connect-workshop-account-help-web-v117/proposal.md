## Why

Más enumera Mi cuenta y Ayuda y recorrido sin destino conectado en la web v1.17, y el ícono de cuenta de la cabecera tampoco abre nada. En la web, una florista no puede iniciar sesión ni crear su cuenta después de haber entrado sin cuenta, cerrar sesión, cambiar de cuenta ni borrar su cuenta, ni volver a ver la bienvenida o saber qué versión tiene, aunque la app ya hace todo eso con textos autorizados.

## What Changes

- Abrir Mi cuenta desde Más y desde el ícono de cuenta de la cabecera con el bloque de v1.17. Sin cuenta: «Sin cuenta», «Iniciar sesión» y «Crear cuenta», con la recuperación de #520 y la ventana de P-40 y P-43. Con cuenta: retrato, nombre, rol, correo y «Sobre mí», «Editar perfil», «Mis permisos» para colaboradoras, «Cambiar de cuenta» y «Cerrar sesión», y después «Cambiar contraseña» y «Borrar mi cuenta» con los textos autorizados.
- Guardar el perfil propio en el servidor: nombre de hasta 36, «Sobre mí» de hasta 140 y foto 240 × 240 JPEG de hasta 30 KB, solo de la propia cuenta. Una cuenta sin acceso (#557) puede borrarse antes de los 90 días.
- Abrir Ayuda y recorrido con «Volver a ver», los temas de ayuda de v1.17 sin los simuladores de la demo, «Supuestos de operación» con las reglas reales, lo de `HelpScreen` y la versión leída de `app.json` (0.6.3 con #551). Las diferencias con v1.17 se anotan en `descartadas.md`.
- En «Volver a ver», «Bienvenida» reabre la entrada que ya usa el despliegue (en la web v1.17, `ConnectedEntry117` con «Volver al taller»). «Recorrer el taller» es una ventana de 4 pasos que cambia de pestaña (Cotizar, Agenda, Clientes y Más) con los textos de v1.17. «Cómo sale el precio» es una ventana con un ramo real del catálogo sin costo por revisar, su costo y lo que se gana o pierde con cada precio de referencia; su fila en Cotizar se muestra hasta cerrarla con «Entendido».

## Capabilities

### Modified Capabilities

- `product-experience` · Mi cuenta y Ayuda y recorrido en la web v1.17.

## Impact

[#562](https://github.com/IgnacioBarEsp/maca-cotizador/issues/562). Toca los destinos web de Más y de la cabecera y agrega `bio` y `photo` a la tabla `accounts` con una escritura del perfil propio; la sesión, el resto del servidor de cuentas y la entrada de #520 se reutilizan. Depende de #520 (cerrado), de #551 para la versión 0.6.3 y de #557 para Personas y el estado `sin_acceso`. Fuera de alcance: Personas del taller (#557), las preferencias del dispositivo (#548), las preguntas frecuentes con contacto de P-24 y los simuladores de la demo.
