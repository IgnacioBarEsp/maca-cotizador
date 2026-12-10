Originating issue: [#219](https://github.com/IgnacioBarEsp/maca-cotizador/issues/219).

Dependencias: #216 (regla 9 y 08), #218 (skills activas e instrucciones depuradas) y #217 (las tiras privadas rescatadas).

## Why

La app tiene 19 tareas con pasos, estados, dinero y vueltas atrás, pero se diseñó pantalla por pantalla. Ningún documento versionado decía:
- qué tareas existen;
- por qué pantallas pasa cada una;
- cuántos toques cuesta;
- dónde ocurre cada acción.

Por eso una pantalla podía pasar todas sus pruebas y aun así no entenderse dentro de su tarea. Ignacio lo notó al comparar con la landing: «en la aplicación no hubo nunca nada que se encargara de ver cómo iba a ser el flujo».

## What Changes

- Nuevo `docs/residencia/ux/10-flujos.md`. Contiene:
  - el mapa de 19 flujos leído del código, con pantallas, acciones, lugar de cada acción, toques, lo que viaja de un paso al siguiente, salida y estado final;
  - las 35 acciones que borran o mueven dinero, con su vuelta atrás;
  - la auditoría del estado actual;
  - los 5 flujos que más cuestan, con la recomendación de por cuál empezar.
- Nuevo contrato de flujo en `product/app/src/flows/`:
  - `registry.ts`: el registro legible por máquina;
  - `contract.ts`: funciones puras que leen el código con el parser de TypeScript;
  - `flowContract.test.ts`: falla si una pantalla no tiene flujo, si un paso apunta a una pantalla que no existe o si una acción que borra o mueve dinero no declara su vuelta atrás. Incluye los tres casos negativos.
  
  No cambia nada visible: vive fuera de `src/ui` y `src/shell` y no se importa desde la app.
- Nueva skill `flow-design` en `.project-os/skills.json`; los espejos se regeneran.
- El paso 0 de 08 gana una línea que remite a `10-flujos.md`.
- El mapa de contexto suma la skill y el mapa de flujos (lo pide el requisito de #218), y «Empieza aquí» los enlaza.
- Un comentario en #127 con los 5 flujos y la recomendación.
- Delta en `product-experience`: un requisito nuevo, «Every screen belongs to a declared flow».

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-experience`: cada pantalla pertenece a un flujo declarado y cada acción que borra o mueve dinero declara su vuelta atrás.

## Impact

- **Archivos:**
  - `docs/residencia/ux/10-flujos.md`, 08 y el README de `ux/`;
  - el mapa de contexto y «Empieza aquí»;
  - `product/app/src/flows/`;
  - `.project-os/skills.json` y sus espejos;
  - la spec `product-experience`;
  - la evidencia E-045 y la historia.
- **Riesgos:**
  - el registro se desactualiza; la prueba falla en cuanto aparece una pantalla o una acción sin declarar;
  - un falso positivo bloquea un change legítimo; el registro se corrige en el mismo change que agrega la pantalla;
  - la tentación de rediseñar al auditar; aquí solo se describe.
- **Rollback:** revertir el PR. No hay datos ni servicios.
- **No objetivos:**
  - rediseñar flujos o pantallas: eso va en #127 y #141, con los ojos de Ignacio;
  - borrar pantallas;
  - tocar la landing;
  - arreglar las 4 acciones sin vuelta atrás.
