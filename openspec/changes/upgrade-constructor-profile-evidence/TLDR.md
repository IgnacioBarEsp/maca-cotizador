# TL;DR — Constructor 1.0.0 y evidencia de perfiles por change

## Intención

Resolver D-038 antes de #32 sin romper los gates (#103):
- un change de producto no se archiva sin la evidencia de los perfiles que declara;
- todo change deja registrada una revisión de sus superficies.

## Enfoque

- **Constructor:** pasa de 0.2.0 a 1.0.0 en una transacción revisada y reversible. Node queda en `^22.22.0 || ^24.18.0`.
- **Evidencia por change (D-042):**
  - define qué es un change de producto y cuándo toca un perfil, usando la condición de "no aplica" del propio perfil;
  - el gate exige la evidencia de los perfiles declarados y la evidencia `product-surface-review` en todo change;
  - la revisión adversarial trata una superficie omitida como Blocker, porque el gate no verifica veracidad;
  - cada perfil se activa globalmente solo cuando una versión publicada del constructor verifique sus expedientes y haya evidencia real (#104). Hoy, con 1.0.0, activarlos haría fallar el doctor.
- **Deudas visibles:**
  - el Purpose de seis specs;
  - el recibo de CI local;
  - la matriz de capacidades desactualizada;
  - dos defectos del cierre de #88.
- **Registro:** D-042, el ADR-001 (sección 8), la spec, las guías y la evidencia E-010.

## Resultado esperado

- El constructor actualizado, sin FAIL en sync, opsx, doctor ni debt.
- El CI advisory verde en Node 22 y 24.
- #32 listo para empezar como change de diseño, con su revisión de superficies.

## Límite

No activa perfiles, no agrega código ni dependencias de producto y no toca los spikes.
