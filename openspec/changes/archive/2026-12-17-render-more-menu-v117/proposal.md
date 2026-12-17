## Why

La aplicación mantiene Hoy, Pedidos, Catálogo y Clientas en Navigator. #457 implementó la acción Android para dos posiciones y #467 completó la cabecera de entrada privada. F-15 recoge el acceso a Ayuda y a la descarga desde Más. #416 es el rediseño previo y #137 corresponde al tutorial. Ignacio eligió únicamente el HTML v1.17.

## What Changes

- Implementar el cuerpo de Más con las filas, orden, símbolos, ayuda y descarga de v1.17 como componente real React Native. Recibir permisos, cuenta y acciones de navegación del anfitrión. Mantener la navegación existente sin activar el menú hasta conectar cada destino.
- Contrastar la referencia de forma privada en Edge. Cubrir variantes de visibilidad, acciones, temas, escritorio, móvil, texto doble, navegación con teclado y descarga en laboratorio.

## Capabilities

### Modified Capabilities

- `product-experience` define el menú Más y los destinos que solicita a la navegación.

## Impact

[#471](https://github.com/IgnacioBarEsp/maca-cotizador/issues/471) solo afecta la interfaz y sus controles de laboratorio. Visibilidad indebida de solicitudes, navegación a un destino distinto, filas cortadas o controles ocultos. No sustituir autorización del servidor con visibilidad. Queda fuera de alcance lo siguiente. Activar destinos incompletos, sustituir la navegación global, implementar datos de cada módulo, agregar muestras o enviar a MACA.
