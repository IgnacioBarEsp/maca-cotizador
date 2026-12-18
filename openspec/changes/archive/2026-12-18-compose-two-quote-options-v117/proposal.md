## Why

El contrato de envío de #437 fija el identificador de opción, variante e importe. #482 recalcula el precio por intención y #484 edita una receta aislada. El escritor vigente de cotización mantiene una sola receta. Falta reunir hasta dos opciones antes de revisar el mensaje sin confundir la opción activa con la que se acepta.

## What Changes

- Componer un borrador en memoria con una o dos opciones de cotización y una identidad de sesión y revisión. Resolver cambios de receta, intención y tamaño por opción y conservar descripción y clave privada de adjunto sin exponerlas.
- Añadir, elegir, retirar y recuperar la segunda opción. Aprobar el paso a una versión de revisión solo si todas las recetas y sus precios son válidos.

## Capabilities

### Modified Capabilities

- `product-quoting` · Dos opciones en un borrador.

## Impact

[#488](https://github.com/IgnacioBarEsp/maca-cotizador/issues/488). Dominio puro sin persistencia ni interfaces nuevas. Los identificadores pertenecen al taller y la sesión activa. Sustituir el escritor de datos, publicar o enviar mensajes, cargar fotos, modificar la pantalla o abrir el flujo de pagos.
