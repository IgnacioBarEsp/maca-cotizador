# Brownfield baseline — Constructor 1.0.0 y evidencia de perfiles por change

## 1. Estado actual

- `package.json` fija `create-project-engineering-os` 0.2.0, con `engines` en `^20.20.0 || >=22.22.0`. El entorno local usa Node 24.18.0 y npm 11.16.0.
- `.project-os/profiles.json` y `.project-constructor/config.json` tienen activos solo `documentation` y `harness-tooling`; la etapa es `environment-bootstrap`.
- El readiness de 0.2.0 exige exactamente esos dos perfiles. `.project-os/readiness-policy.json` ya trae en su catálogo las validaciones de todos los perfiles, y exige las evidencias `issue-link` y `adversarial-review`.
- [ADR-001](../../../../docs/residencia/08-architecture-decision.md), sección 8, y [D-038](../../../../docs/residencia/03-decisions.md) dicen que los perfiles técnicos se activan en una migración explícita antes del primer change de producto, y que hasta entonces no se propone ninguno.
- El workflow advisory del constructor corre Node 20.20.0 y 22.22.0 en Ubuntu, Windows y macOS. El de los spikes usa Node 22.22.0.
- El recibo `.project-constructor/evidence/ci-local.json` corresponde al workflow actual, con el veredicto de una ejecución del 1 de septiembre de 2026.
- 6 de las 7 specs vigentes tienen el Purpose que siembra el archive. Con 0.2.0 no hay gate que lo detecte.
- `.project-os/instructions.md`, la fuente de las instrucciones de los cinco harness, dice que el repositorio está en bootstrap y pide no elegir framework, base de datos ni proveedor, aunque el ADR-001 ya está aprobado.
- `.project-os/harness-capabilities.json` describe las reglas por ruta de Claude, Cursor y Copilot como un archivo agregado sin selección por ruta, que es lo que genera 0.2.0.
- `docs/residencia/04-history.md` tiene una fila que empieza con `$1|`, un defecto del cierre de #88 que desalinea la tabla. D-041 todavía lista como pendientes dos gates que pasaron el 3 de octubre.

## 2. Superficie tocada

- `package.json`, `package-lock.json` y `.project-constructor/state.json`.
- Los archivos que pertenecen al constructor:
  - reglas, instrucciones y espejos generados para los cinco harness;
  - el workflow `project-constructor.yml`;
  - el manifiesto, el envoltorio de OpenSpec, los schemas, `toolchain.mjs` y la matriz generada;
  - `CLAUDE.md` y tres documentos de `docs/engineering/`.
- Archivos del proyecto:
  - `.project-os/harness-capabilities.json` (tres celdas);
  - `.project-os/readiness-policy.json` (una evidencia requerida);
  - `.project-os/instructions.md` (el párrafo de la etapa);
  - la semilla nueva `.project-os/tool-catalog.json`, que no activa nada.
- `.project-constructor/evidence/ci-local.json`.
- El workflow nuevo `.github/workflows/supply-chain-signatures.yml`.
- `scripts/check-residency-state.mjs` y sus pruebas.
- El Purpose de seis specs y la delta de `production-architecture-decision`.
- `docs/residencia/`: decisiones, ADR-001, backlog, historia, índices, guías y la evidencia E-010.
- El contexto de `openspec/config.yaml`.
- Externo: #103, retitulado, y su item del Project; #104, nuevo.

## 3. Comportamiento actual

- Un change de producto no puede proponerse hasta que exista la migración.
- Si se activaran perfiles técnicos con 0.2.0, fallaría el readiness; con 1.0.0, fallaría el doctor.
- La evidencia de un perfil técnico solo se exige si alguien lo declara como superficie, y ninguna regla obliga a declararlo ni a registrar la revisión.

## 4. Comportamiento objetivo

- El constructor está en 1.0.0, y sus transacciones quedan registradas y probadas en reversa.
- Sync IN_SYNC, opsx-check sin FAIL, doctor PASS sin FAIL, debt check PASS y OpenSpec sin fallas.
- Cada change de producto declara las superficies que toca, y el gate de archivo exige su evidencia. Todo change registra `product-surface-review` (D-042).
- La spec dice qué es un change de producto y cuándo se activa un perfil globalmente. #32 puede proponerse.

## 5. Fuera de alcance

- Activar perfiles técnicos o cambiar la etapa del constructor.
- Código o dependencias de producto, y cambios en los spikes.
- Habilitar herramientas o servidores MCP del catálogo.
