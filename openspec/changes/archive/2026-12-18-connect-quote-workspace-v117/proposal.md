## Why

El inicio de Cotizar, el presupuesto, el editor y los dos selectores se han probado en recorridos separados. Hace falta un único anfitrión de React Native para conservar catálogo, opción activa, precio y sesión entre esas vistas y entregar la propuesta vigente al siguiente paso.

## What Changes

- Componer el recorrido v1.17 de Cotizar, catálogo por flor, presupuesto y editor con el catálogo proporcionado por el taller. Elegir flores, ajustar cantidades y comparar dos ramos sobre la misma propuesta.
- Conservar la intención del precio y la recuperación local. Entregar al anfitrión las acciones de salida con la identidad y los datos actuales. Verificar el recorrido completo en laboratorio sin activar la ruta para otros talleres.

## Capabilities

### Modified Capabilities

- `product-experience` · Un recorrido de Cotizar a la receta.

## Impact

[#506](https://github.com/IgnacioBarEsp/maca-cotizador/issues/506). Se conectan los componentes ya elegidos de F-01 y F-02 sin cambiar su estructura ni la interfaz que se distribuye. Queda fuera del alcance lo siguiente. Activar producción, introducir un segundo escritor, cambiar las reglas de almacenamiento, simular guardados o envíos, implementar fichas de cliente, fotos o la presentación pública.
