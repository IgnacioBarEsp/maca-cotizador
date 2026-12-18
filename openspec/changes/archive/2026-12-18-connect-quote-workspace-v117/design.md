## Context

El inicio de Cotizar, el presupuesto, el editor y los dos selectores se han probado en recorridos separados. Hace falta un único anfitrión de React Native para conservar catálogo, opción activa, precio y sesión entre esas vistas y entregar la propuesta vigente al siguiente paso.

## Goals / Non-Goals

Desde el catálogo, una receta vacía o el presupuesto se abre el editor con la selección, tamaño, importes y contexto correctos. Se conserva la interfaz aprobada de cada paso y una sola navegación. Elegir insumos, modificar una cantidad, fijar el precio, comparar y deshacer se reflejan en el editor activo sin alterar la otra opción. Las acciones de salida se entregan una vez al anfitrión. Volver no descarta cambios sin intervención del anfitrión. Se descartan eventos de otra sesión y se evita trasladar la lista, consulta o receta al cambiar de taller. Verificar teclado, bloqueo, pantallas estrechas y anchas, ampliación y ausencia de red. Queda fuera lo siguiente. Activar producción, introducir un segundo escritor, cambiar las reglas de almacenamiento, simular guardados o envíos, implementar fichas de cliente, fotos o la presentación pública.

## Decisions

Ignacio eligió el HTML v1.17. Una sola sesión de catálogo alimenta los componentes de Inicio, Por presupuesto, Cotización y los dos selectores. Cada evento se comprueba contra la propuesta en pantalla. Un cambio de sesión invalida las acciones anteriores. Se entregan al anfitrión las acciones que requieren persistencia o un paso posterior. Ninguna emite una confirmación de guardado ni descarta el original. La prueba parte de registros sintéticos y usa los mismos adaptadores. Se mantiene la entrada real tras el interruptor del taller y el recorrido nuevo fuera de producción.

## Risks / Trade-offs

Perder una propuesta al salir, reutilizar una selección obsoleta, duplicar una pulsación o entregar importes o datos del taller anterior. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Retirar por PR el anfitrión del recorrido y sus pruebas específicas. Volver a los recorridos aislados de las mismas pantallas y repetir sus pruebas. No se persisten datos en este cambio.
