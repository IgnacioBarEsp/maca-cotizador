## Why

La app compilada pasó en Edge. Al repetir el laboratorio de #459, la copia temporal de Metro no encuentra el módulo de #465. La configuración de #467 necesita además el lector de recursos. #394 trata de una preferencia y #447 de datos de prueba, no de la construcción del laboratorio.

## What Changes

- Copiar explícitamente los módulos de configuración necesarios al ensayo temporal y evitar el uso de la selección de medios privados de una compilación real en esos ensayos.
- Cubrir en Node la integridad de la copia sin depender del navegador y ejecutar los laboratorios anteriores en Edge.

## Capabilities

### Modified Capabilities

- `release-pipeline` exige integridad en la exportación temporal de los recorridos.

## Impact

[#469](https://github.com/IgnacioBarEsp/maca-cotizador/issues/469) solo afecta al laboratorio. Dejar recorridos de prueba inutilizables o copiar recursos privados a la carpeta temporal. Fuera de alcance queda lo siguiente. Cambiar la interfaz, el servidor, los flujos del taller o la cadena de publicación de producto.
