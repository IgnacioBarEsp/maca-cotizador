# Brownfield baseline — Modelo de datos, criterios y plan de cierre

## 1. Estado actual

- No existe código de producto. El spike del ADR (`spikes/production-architecture/`) guarda registros genéricos con el protocolo v1 y solo modela `material`, `client`, `quote`, `order` y `payment` con campos de prueba.
- [02-requirements](../../../../docs/residencia/02-requirements.md), las [historias de usuario](../../../../docs/residencia/ux/04-historias-de-usuario.md) y las [decisiones](../../../../docs/residencia/03-decisions.md) D-012 a D-030 describen los datos, sin diccionario ni criterios medibles por módulo.
- El Project tenía fechas objetivo de octubre y principios de noviembre ya vencidas: el trabajo estuvo detenido del 5 de octubre al 13 de noviembre de 2026.

## 2. Superficie tocada

- Nuevos: `docs/residencia/10-data-model.md` y `docs/residencia/11-acceptance-criteria.md`.
- Nuevo: `docs/residencia/evidence/E-011-data-model-and-closing-plan.md`.
- Actualizados: decisiones (D-016, D-039, D-043, D-044 y la decisión pendiente 4), ADR-001 (notas en las secciones 12 y 13), backlog, historia, índices, contexto de OpenSpec y guías.
- El change en `openspec/changes/define-product-data-model/` y dos specs nuevas al archivar.
- Externo: #32 y #36, y las fechas objetivo del Project (respaldo en la carpeta privada).

## 3. Comportamiento objetivo

- Un diccionario que el primer change de producto implementa sin redefinir datos.
- Criterios medibles que cada change de producto convierte en escenarios con evidencia.
- Un plan de cierre registrado, con el Project alineado a él.

## 4. Fuera de alcance

- Código, migraciones ejecutables y dependencias.
- Cambios al ADR-001, a las reglas de D-035 o al alcance. Las diferencias con el spike que necesita el modelo están en su sección 8 y las implementa el change de producto.
