## Why

El HTML v1.17 permite adjuntar, cambiar y quitar la foto de cada opción. La aplicación ya presenta el panel y distingue referencia privada de imagen de catálogo. El recorrido web de la cuenta vinculada requiere selección real, vista previa, deshacer, persistencia y recuperación con el mismo propietario.

## What Changes

- Completar en la web del taller el panel Foto del ramo del HTML v1.17. Conectar el selector, la opción activa, su miniatura, guardado, recuperación y retirada desde el editor en una sesión vinculada. Reutilizar la ruta privada de imágenes con tamaño, formato y permisos existentes.
- Comprobar en WebKit móvil y Edge que el cambio de opción no mezcla las imágenes ni modifica precios y que ninguna clave o imagen llega automáticamente al contenido para clientes.

## Capabilities

### Modified Capabilities

- `product-experience` · Fotos privadas en el editor web del taller.

## Impact

[#522](https://github.com/IgnacioBarEsp/maca-cotizador/issues/522). La sesión web vinculada incorpora el selector privado por opción sobre el almacenamiento existente. No cambia la publicación ni el servidor. Activar producción, distribuir datos reales, publicar la imagen como tarjeta, cambiar las reglas de cobro o abordar el selector nativo.
