Issue: [#351](https://github.com/IgnacioBarEsp/maca-cotizador/issues/351). Galería: P-33.

## Why

En el QA del 14 de diciembre, Ignacio notó en la ficha del ramo que «Cotizar este ramo» arriba no se lee como la acción de la pantalla, que «Agregar flor o insumo» parece parte de la receta plegada, que la descripción no se ve como campo ni dice para qué sirve, y que «Otras opciones» esconde un interruptor que no se entiende. En #353 propuso un menú ⋮ para las acciones raras.

## What Changes

- «Cotizar a partir de este ramo» pasa a ser el contorno fijo al pie; con cambios, el pie dice «Guardar ramo» (texto) y «Guardar y cotizar» (contorno).
- «te cuesta» va a la derecha del precio.
- «Agregar flor o insumo» se separa de «Ver N más» con aire y su propia línea.
- «Agregar otro tamaño» ofrece Chico ×0.75, Mediano ×1.25, Grande ×1.5 u «Otro»; el multiplicador sigue editable.
- La descripción queda a la vista con su etiqueta «Descripción que lee la clienta en la cotización» y un ejemplo.
- «Otras opciones» desaparece: un ⋮ arriba a la derecha abre la ventana de la casa con «Dejar de ofrecerlo en Cotizar» y «Borrar ramo»; borrar pide «Sí, borrar». Un ramo que no se ofrece lo dice bajo su precio.
- 08 suma el patrón «Menú ⋮» con su alcance.

## Non-goals

- Guardar el nombre del tamaño de la receta (Chico, Mediano o Grande al crear): necesita un campo nuevo y su sync; va en #359.
- Cambiar la cotización, el cálculo o los datos guardados.

## Surfaces

`ui`, `documentation`. Sin cambio de datos, protocolo ni Worker.
