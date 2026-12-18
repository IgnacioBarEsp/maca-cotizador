# Administrar ramos · #539

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/539) · [Galería](../ux/11-galeria.md) · [Recorridos](../ux/10-flujos.md) · [Excel](E-537-excel-web.md).

## Elección previa

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-108. Administrar ramos, ficha, Editar ramo y Guardar en Ramos de v1.17. |
| Huecos | Buscar y filtrar encima de las tarjetas. Dos paneles para foto y receta en escritorio. Apilados en móvil. |
| Alcance | Editar la receta fuera de la cotización. Guardar como ramo nuevo en un diálogo desde la receta activa. |
| Símbolo | Corazón con estado y nombre accesible. Tamaños con nombre. Confirmación al descartar los cambios. |
| Familia | Tarjetas, marco, imágenes privadas, tipografía y controles del taller aprobado. |

F-11 y F-11b. Las referencias del HTML son `catalog(true)`, `gallery`, `product`, `editModel`, `sizeSheet`, `saveEdit`, `newModel` y `saveModel`. La cotización utiliza copias de la receta. Cambios futuros en el catálogo no deben modificar el acuerdo anterior.

## Pruebas de la aplicación

- Guardar en Ramos conserva Jardín de ensayo con su foto privada después de recargar.
- Al elegir Doble y cotizar, el importe pasa de $13 a $26.
- Tras cambiar el tamaño a Temporal y deshacer, se recupera Doble. La cotización previa conserva sus líneas y costos.
- Una sesión sin permiso, una receta desactualizada y un nombre duplicado no sustituyen el ramo.

La prueba usa una dalia sintética de $5, un factor de 2.6 y dos unidades para Doble. Incluye recarga, favorito y filtro, edición, salida cancelada desde Más, retirada y recuperación de un tamaño, confirmación y reversión después de guardar. La imagen roja procede de un lienzo local. No se utilizó material del cliente.

## Revisión independiente

El bloqueo principal era la pérdida de la receta al convertir una cantidad que no cabe en el editor. El caso de 0.125 por 0.5 ahora impide editar. La ficha original sigue guardada. Si se retira un tamaño utilizado, se comprueban las dos opciones del borrador, el ramo y la clave del tamaño. Se rechazan las referencias necesarias para reabrirlo.

Para no perder cambios de otro equipo, la cola conserva solo los campos modificados. La recuperación compara la ficha guardada con la actual. La navegación global requiere confirmar el descarte. Se corrigieron el nombre del precio base, el tamaño principal personalizado, el contraste de selección y la medida. Se retiró el destino provisional incorrecto de Mi página, pendiente del recorrido público. Ver [diferencias](../descartadas.md).

## Evidencia y reversión

La aplicación pasó 2319 pruebas y 63 de scripts. El control final de 308 casos incluye el renombrado con un multiplicador antiguo de uno y nombre de tamaño ausente. En ambos casos la operación solo envía el nombre del ramo. Dominio 552 y Worker D1 346. El aviso de workerd coincide con la prueba de interrupción. Windows registró 124 PASS, 7 FAIL y 1 SKIP en los scripts de publicación por Bash y keytool. Comprobar en Linux antes de integrar. La selección de colores de consola en Expo y la directiva interactive-widget ignorada por WebKit no afectaron al resultado.

Se puede apagar la interfaz del taller manteniendo la lectura compatible de ambos formatos. Si se altera un importe histórico, detener la edición, recuperar la receta por identificador y conservar las cotizaciones enviadas y la cola de cambios. La prueba física y la auditoría extensa están aplazadas.

En escritorio el nombre del insumo ocupa su propia fila para no competir con la cantidad y la unidad. WebKit móvil a 390 × 844, ampliación al 200 % a 360 × 800 y Edge a 1366 × 850. Capturas sintéticas locales 539-shots-webkit4, 539-shots-zoom4 y 539-shots-edge4. Los recorridos usan una cuenta de ensayo con almacenamiento del navegador y transporte controlado. No acreditan un despliegue productivo.
