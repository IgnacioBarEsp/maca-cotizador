## Context

Los recorridos compilan una copia con su propia raíz. El empaquetado de la aplicación usa la raíz original.

## Goals / Non-Goals

Copiar los dos módulos locales imprescindibles para Metro y Babel. Mantener los recursos de ensayo explícitos y las comprobaciones existentes. Sin cambios de producto ni nuevas dependencias.

## Decisions

Mantener una lista explícita de archivos locales. Verificar en Node que las referencias locales se resuelvan en la copia y simular la pérdida de una dependencia. Separar el entorno de exportación temporal de la selección privada sin modificar variables del proceso principal.

## Risks / Trade-offs

Evitar copiar todas las herramientas o medios por comodidad. Mantener los recorridos existentes y su comprobación negativa de parches.

## Migration Plan

Revertir el cambio de laboratorio mediante PR y suspender el uso de la copia incompleta. Fuga de datos privados o cambio de resultados en recorridos ajenos. Recrear el ensayo con todos los módulos requeridos y verificar el rechazo de una copia incompleta.
