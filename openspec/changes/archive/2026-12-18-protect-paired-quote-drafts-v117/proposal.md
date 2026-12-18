## Why

El protocolo ya protege quote mediante revisiones y una cadena de operaciones. El escritor previo solo reconoce una receta. #492 representa dos recetas en un único valor privado de 16 KiB y #494 conserva motivos opcionales. Se necesita una única escritura protegida por taller sin permitir que un editor anterior borre la otra opción.

## What Changes

- Delimitar el campo privado de opciones de borrador bajo el registro quote. Comprobar autor, taller aislado, identificador, integridad de la proyección activa, retención y tamaño. Mantener intactos los registros anteriores.
- Validar la escritura, lectura y reapertura en el almacenamiento local del taller, con el motor protegido existente. Rechazar cambios incompatibles en el dispositivo y en el Worker. Ejecutar pruebas de reintento, conflicto, anonimización y recuperación en laboratorio.

## Capabilities

### Modified Capabilities

- `product-quoting` · Borrador de opciones con una sola revisión.
- `product-data-model` · Extensión privada opcional, límites, retención y protección de revisiones.

## Impact

[#498](https://github.com/IgnacioBarEsp/maca-cotizador/issues/498). Protección opcional, compatible con registros previos, en laboratorio sin ruta activa ni datos reales. Queda fuera del alcance activar la interfaz, modificar tarifas, publicar un servicio de producción, transmitir fotos, enviar una cotización, reservar pedidos o iniciar cobros.
