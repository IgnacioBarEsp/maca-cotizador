Originating issue: [#218](https://github.com/IgnacioBarEsp/maca-cotizador/issues/218).

Dependencias: parte del `main` que dejaron #217 (PR #221) y #216. No vuelve a tocar las reglas de diseño.

## Why

Al 9 de diciembre de 2026, un agente que empezaba a trabajar en MACA cargaba unas 300 líneas de instrucciones. Seis de sus afirmaciones contradecían el repositorio:
- la secuencia de bootstrap, ya cerrada;
- el perfil `ui` inactivo, cuando 30 changes declaran esa superficie;
- tres skills «inactivas» que el proceso exige en cada change;
- una «lista adversarial de AGENTS.md» que no existe;
- los modos NORMAL y CAVEMAN, sin uso;
- una guía de arquitectura de antes del ADR.

El contexto de arranque real vivía en los issues #144 y #127, y ningún documento decía qué carga un agente, quién es su dueño ni qué gana ante un choque.

## What Changes

- Nuevo `docs/engineering/MAPA_DE_CONTEXTO.md`. Contiene:
  - el mapa de cada fuente que un agente carga o que lo detiene, con dueño, tamaño, uso y veredicto;
  - el registro de contradicciones;
  - las reglas comparadas con sus mecanismos;
  - la revisión de specs contra el código;
  - los límites del constructor.
  
  Lo enlazan el `README.md` raíz, las instrucciones y «Empieza aquí». `docs/engineering/README.md` es del constructor y no se edita.
- `.project-os/instructions.md` pasa de 108 a 76 líneas:
  - salen la secuencia de bootstrap, los modos de trabajo y la guía de arquitectura previa al ADR;
  - una línea dice la etapa real;
  - otra explica perfiles contra superficies según D-042;
  - otra nombra la regla de la carpeta privada, que ya tenía mecanismo y no estaba escrita.
- `.project-os/skills.json`:
  - `adversarial-review`, `evidence-capture` e `issue-enrichment` pasan a `enabled: true`;
  - la revisión adversarial remite a sus propias instrucciones.
- `openspec/config.yaml`: el `context` deja de decir que no hay código, quita los modos y «un change grande activo», y manda a «Empieza aquí».
- La regla universal y la skill de evidencia dejan de decir «el perfil activo».
- Los espejos se regeneran con `project-os sync`.
- `docs/residencia/README.md` abre con «Empieza aquí»: estado, fuentes que sí se leen y qué issue sigue. La guía `00 EMPIEZA AQUI.md` apunta ahí y avisa que su estado es del 27 de noviembre. #144 y #127 reciben un comentario que apunta ahí.
- Fuera del repositorio:
  - la memoria de diseño de Claude Code queda en una sola entrada que apunta a 08, y las seis anteriores van a la cuarentena de #217;
  - las skills de ngrok ya estaban en esa cuarentena desde #217.
- Delta en `residency-source-of-truth`: dos requisitos nuevos, el mapa con su registro y las instrucciones veraces con una sola entrada.
- Delta en `product-experience`: «Visual ground truth» y las pantallas de pedidos apuntan a 08 en vez del deck; D-045 anota que #216 la sustituye.
- Los límites del constructor y las pruebas solo locales quedan en #224.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `residency-source-of-truth`: el mapa de contexto y las instrucciones veraces.
- `product-experience`: la verdad visual es 08.

## Impact

- **Archivos:**
  - `.project-os/instructions.md` y `skills.json`, con sus espejos;
  - `docs/engineering/MAPA_DE_CONTEXTO.md` y el `README.md` raíz;
  - `docs/residencia/README.md` y la guía `00 EMPIEZA AQUI.md`;
  - `openspec/config.yaml`, `path-rules.json` y D-045;
  - las specs `residency-source-of-truth` y `product-experience`;
  - las guías 00, 03 y 05 y `ux/05`;
  - la evidencia E-044 y la historia.
- **Riesgos:**
  - quitar una regla que sí se usaba; cada veredicto lleva su razón y lo quitado queda en el historial de Git;
  - activar las skills cambia lo que ven los arneses; el doctor y `sync --check` lo vigilan.
- **Rollback:** revertir el PR. Las skills y memorias quitadas siguen en la cuarentena.
- **No objetivos:**
  - cambiar código o pantallas de la app;
  - editar a mano archivos gestionados por el constructor;
  - volver a tocar las reglas de diseño de #216;
  - agregar herramientas, MCP o dependencias;
  - activar perfiles del constructor.
