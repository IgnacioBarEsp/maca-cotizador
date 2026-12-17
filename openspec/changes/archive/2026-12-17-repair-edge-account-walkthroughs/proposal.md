## Why

[#447](https://github.com/IgnacioBarEsp/maca-cotizador/issues/447) · En 5d049536 los recorridos de cambio de cuenta y retención aún buscan la pestaña Ajustes. Hoy la abre con un botón y Guardado es otra ruta. El ensayo de #445 dejó 36 fallos y 2 cancelaciones.

## What Changes

Actualizar los dos recorridos en Edge con datos sintéticos, sin tocar producción ni relajar comprobaciones. Ejecutar el cambio de cuenta y guardado con sus cuatro combinaciones de ancho y texto, sin fallos ni casos omitidos. Ejecutar la retención, revocación y recuperación con IndexedDB cifrado en Edge, sin fallos ni omisiones.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

product-foundation · Evidencia de cuenta y guardado en Edge.

## Impact

Falsos positivos por omitir pasos o debilitar las aserciones. Revisar el diff y las pruebas negativas. Revertir el ajuste local y los guiones juntos, conservar las pruebas originales y el estado de las cuentas. Fuera de alcance quedan cambios de flujo, datos reales, activación de cuentas y prueba física. Ver [diseño](design.md) y [base](brownfield-baseline.md).

### Ajuste local de interfaz

El segundo DoR de #447 incorpora el título y las acciones de Guardado. Respetar P-19 B, mantener palabras completas y permitir la ampliación efectiva al 200 %. Sin alterar rutas ni almacenamiento.

En la hoja web asegurar que el diálogo expone el título como nombre accesible y probar ambas preguntas desde el rol del diálogo.
