## Why

Más enumera Mi página (Vitrina, ramos, fotos, reseñas y blog) sin destino conectado en la web v1.17, y la ficha del ramo aplazó su enlace a Mi página (#539). La página pública del taller ya existe en `landing/`, pero sus ramos, vitrina, fotos, reseñas y publicaciones son archivos fijos que solo cambian cuando alguien la vuelve a publicar a mano. Las floristas no pueden decidir desde la app qué se ve ni autorizar precios.

## What Changes

- Abrir Mi página desde Más y desde la ficha del ramo con el orden de v1.17: «Vista previa», controles de precio, las cinco filas con miniatura y «¿Qué puedo cambiar?».
- Ramos y precios: mostrar u ocultar cada ramo y autorizar su precio en la sección «Precios «Desde»», juntos con «Mostrar precios» o por ramo con «Elegir por ramo», con los mensajes de estado de v1.17. Los precios empiezan apagados y un costo sin revisar pone todos en pausa.
- Vitrina 3D: elegir el protagonista y enlazar un `.glb` ya preparado por la vía v2 de la landing. La app no genera modelos.
- Fotos de Nosotras y Reseñas por el pipeline de fotos existente; Blog y redes con entradas propias y enlaces de Instagram y Facebook.
- Publicar con una ruta pública de solo lectura del Worker, con lista blanca y caché de 5 minutos, que la landing lee por una función de Pages en su mismo dominio. Los JSON fijos de la landing quedan como respaldo.
- Mandar «Probar publicación», «Restablecer página» y «Restablecer apartado» a `descartadas.md`.

## Capabilities

### Modified Capabilities

- `product-experience` · Mi página del taller en la web v1.17 y su publicación en la página pública.

## Impact

[#565](https://github.com/IgnacioBarEsp/maca-cotizador/issues/565). Toca la pantalla web de Más, la ficha del ramo, un campo JSON opcional en `setting` y otro en `model`, una ruta pública de lectura en el servidor, una función de Pages y la carga de datos de `landing/app.js` y `landings.js`. Fuera de alcance: generar modelos 3D en la app, editar el diseño, el orden, los títulos, las políticas, los contactos o las luces de la landing, publicar fotos de referencia de cotizaciones o pedidos, el seguimiento público (#560) y el dominio propio (#65).
