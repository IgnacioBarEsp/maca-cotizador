## Context

En 3380e3d1 ya había 22 cambios activos. El script de npm aplica --change solamente al último comando. Se impide comprobar un cambio por nombre sin tocar el resto.

## Goals / Non-Goals

Un único nombre explícito llega a ambos validadores sin mutar cambios vecinos. Si residencia o privacidad fallan no corre el constructor. Si falla el constructor se propaga su salida. Conservar --run-local y --json. Rechazar selector inválido o ambiguo. Se excluye lo siguiente. Cambiar el constructor, editar o retirar otros cambios, tocar producto o despliegues.

## Decisions

La entrada de npm delegará a un coordinador Node del proyecto que recibe un nombre explícito, valida el contrato de argumentos y llama primero a la comprobación documental y de privacidad. Solo con salida cero invoca la CLI local del constructor con los argumentos de archivo y propaga fallos. Se excluyen llamadas a shell, binarios globales y opciones que cambien el destino. La opción de JSON debe dejar la salida del constructor analizable. Mantener intacto el uso directo de residency:state:check.

Cambiar el descubrimiento a «primer directorio» equivale a certificar otra entrega. Apartar temporalmente carpetas introduce mutaciones ajenas. Encadenar dos validaciones con selector común conserva la frontera de propiedad y funciona en Windows y Linux.

## Risks / Trade-offs

Revisar el cambio equivocado, permitir un falso positivo o perder argumentos. Revertir el commit de orquestación sin tocar los expedientes. Repetir ambos controles por separado con nombre explícito y verificar que no cambiaron los vecinos. No requiere licencias, servicios, dependencias nuevas ni migración. [Evidencia](tasks.md).
