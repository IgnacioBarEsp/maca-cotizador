Originating issue: [#103](https://github.com/IgnacioBarEsp/maca-cotizador/issues/103)

Dependencias: [#88](https://github.com/IgnacioBarEsp/maca-cotizador/issues/88), cerrada por el PR #102. Este change desbloquea [#32](https://github.com/IgnacioBarEsp/maca-cotizador/issues/32), y la activación global diferida queda en [#104](https://github.com/IgnacioBarEsp/maca-cotizador/issues/104).

Plan maestro afectado: Residencia MACA 2026 ([backlog y horas](../../../../docs/residencia/05-backlog-and-hours.md) y [ADR-001](../../../../docs/residencia/08-architecture-decision.md), sección 8).

## Why

D-038 pide activar los perfiles técnicos del ADR-001 antes del primer change de producto, pero hoy eso rompe los gates: con 0.2.0 el readiness solo acepta los perfiles de bootstrap, y con 1.0.0 el doctor marca FAIL en cada perfil técnico activo. La verificación de expedientes por perfil no se ha publicado. Lo que D-038 busca sí se puede exigir hoy: las superficies de un change pueden ser perfiles inactivos, y el gate de archivo exige su evidencia. Además, conviene dejar Node 20, sin soporte desde abril de 2026, y adoptar 1.0.0 antes de que exista código de producto.

## What Changes

- **BREAKING (herramientas):** `create-project-engineering-os` pasa de 0.2.0 a 1.0.0 con versión exacta. Node queda en `^22.22.0 || ^24.18.0`, y el workflow advisory del constructor cambia Node 20.20.0 por 24.x.
- **Transacciones del constructor:**
  - `29c5c0d8`: la actualización, con 14 creaciones, 16 actualizaciones y 0 conflictos, revisada antes de aplicar;
  - después, un `sync` por cada edición de un archivo del proyecto que el constructor registra:
    - la matriz de capacidades, migrada a la semilla 1.0.0 con las superficies de Copilot corregidas;
    - la política de readiness;
    - el texto de `.project-os/instructions.md`, que ya no dice que el repositorio está en bootstrap ni pide no elegir framework;
    - el contexto de OpenSpec y el registro de deuda.

  La lista completa está en E-010.
- **Purpose redactado** en las seis specs que tenían el texto sembrado.
- **Recibo de CI local** regenerado al ejecutar los seis pasos del workflow actualizado.
- **D-042**, que sustituye en parte a D-038:
  - qué es un change de producto, y que un change toca un perfil cuando la condición que excluye al perfil completo es falsa;
  - que todo change declara la superficie `documentation`, comprobado por el validador de residencia;
  - superficies y evidencia por change;
  - la evidencia `product-surface-review`, que se agrega a `requiredEvidenceIds` de `.project-os/readiness-policy.json`;
  - la activación global con verificación del constructor y evidencia real, rastreada en #104.
- **Workflow nuevo `supply-chain-signatures.yml`** (del proyecto), en los PR que tocan `package.json` o el lockfile:
  - `npm audit signatures`, que verifica las firmas y la procedencia publicadas;
  - una comparación del constructor instalado con su tarball publicado, porque su entrada del lockfile no lleva `integrity`.
- **Spec `production-architecture-decision`:** se modifica el requisito de perfiles de evidencia.
- **Documentación:**
  - ADR-001 (secciones 8 y 12), decisiones, backlog, historia, índices, contexto de OpenSpec y guías;
  - la evidencia E-010;
  - la corrección de dos defectos del cierre de #88.

No hay código de producto ni dependencias de producto, y los spikes no cambian. El change no agrega horas oficiales (#103 tiene 0 h).

## Capabilities

### New Capabilities

- Ninguna.

### Modified Capabilities

- `production-architecture-decision`: el requisito "Evidence profiles declared before activation" deja de exigir una activación global antes del primer change de producto. Ahora exige:
  - definiciones de change de producto y de superficie;
  - la declaración de superficies en cada change de producto y su evidencia en el gate;
  - la revisión de superficies en todo change;
  - la activación global por perfil, solo con verificación del constructor y evidencia real.

## Impact

- **Herramientas del repositorio:**
  - `package.json`, `package-lock.json` y `.project-constructor/state.json`;
  - los archivos que pertenecen al constructor, como las instrucciones generadas, los espejos, el workflow, el manifiesto y los schemas;
  - `.project-os/harness-capabilities.json`, `.project-os/readiness-policy.json`, `.project-os/instructions.md` y la semilla `.project-os/tool-catalog.json`;
  - el recibo `.project-constructor/evidence/ci-local.json`.

  `.project-os/profiles.json` y `.project-constructor/config.json` no cambian.
- **Specs:** el Purpose de seis specs y la delta de `production-architecture-decision`.
- **Validador de residencia:** `scripts/check-residency-state.mjs` y sus pruebas comprueban que el change activo declare `documentation`.
- **Documentación:** ADR-001, decisiones, backlog, historia, índices, contexto de OpenSpec, guías y E-010.
- **CI:** el workflow advisory del constructor corre con Node 22.22.0 y 24.x en Ubuntu, Windows y macOS. El workflow nuevo de firmas corre con Node 24.18.0, y el de los spikes no se dispara.
- **GitHub:**
  - #103, retitulado según su alcance real, y su item del Project;
  - #104, nuevo, para la activación global.

  El PR cierra #103.
- **Riesgos:** ver el diseño.
- **Rollback:**
  - antes del merge, en esta copia: revertir las transacciones en orden inverso, restaurar desde `main` los archivos del proyecto que cambiaron y ejecutar `npm ci`;
  - después del merge: revertir el PR.

  Los journals de las transacciones no se versionan.
- **No objetivos:**
  - activar perfiles técnicos en `.project-os/profiles.json` o en `.project-constructor/config.json`;
  - código de producto, dependencias de producto o cambios en los spikes;
  - cambiar la etapa `environment-bootstrap` del constructor;
  - depender de la rama principal del constructor sin publicar, o publicar una versión nueva;
  - habilitar servidores MCP o herramientas del catálogo.
