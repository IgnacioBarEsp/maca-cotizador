## Why

Issue [#83](https://github.com/IgnacioBarEsp/maca-cotizador/issues/83) identificó que seis guías de uso diario permanecen fuera del repositorio y ya contradicen alcance, horas y dirección técnica vigentes. El sistema de evidencia ya exige documentar cada cambio, pero todavía no obliga a revisar las vistas que Ignacio usa para saber qué sigue antes de archivar.

Plan maestro afectado: [docs/residencia/05-backlog-and-hours.md](../../../../docs/residencia/05-backlog-and-hours.md).

## What Changes

- Versionar dentro de `docs/residencia` seis guías actuales equivalentes a empezar aquí, plan, preguntas, acción, registro y auditoría.
- Declarar qué fuente canónica gobierna cada afirmación para que las guías sean vistas de consulta y no nuevas fuentes competidoras.
- Añadir a cada cambio SDD no trivial un artefacto `residency-state-review.json` que registre, para cada guía, si fue actualizada, revisada sin cambios o no aplica, siempre con justificación.
- Añadir un validador determinista con pruebas positivas y negativas.
- Ejecutar ese validador antes del readiness original de Project Engineering OS cuando se invoque `sdd:ready:archive`.
- Registrar la migración, la deriva corregida y la revisión adversarial en evidencia sanitizada.

## Capabilities

### New Capabilities

- `residency-document-maintenance`: define las guías vivas, su propiedad documental y la revisión obligatoria que precede al archivo SDD.

### Modified Capabilities

Ninguna. La fuente de verdad y el sistema de evidencia actuales se conservan; esta capacidad añade una comprobación previa y vistas orientadas a consulta.

## Impact

- **Documentación:** `README.md`, `docs/residencia/README.md`, seis guías nuevas, historia, decisiones y evidencia E-005.
- **Herramientas:** un script Node sin dependencias y comandos de `package.json`; el gate existente conserva sus argumentos y autoridad.
- **Dependencias y costos:** no se añaden paquetes, servicios, cuentas, licencias ni costos.
- **Riesgos:** duplicación documental y bloqueo excesivo. Se mitigan mediante enlaces canónicos, estados explícitos con justificación y pruebas negativas del contrato.
- **Rollback:** revertir guías, script y comandos como una unidad; las fuentes canónicas actuales y el readiness original permanecen recuperables.
- **No objetivos:** no editar los archivos históricos del Desktop, copiar datos privados, cambiar alcance u horas, elegir arquitectura ni reemplazar Project Engineering OS/OpenSpec.
