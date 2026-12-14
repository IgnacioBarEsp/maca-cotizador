# Auditoría del flujo: después de los cambios

Medida el 14 de diciembre de 2026 con el mismo guion ([medir.mjs](medir.mjs)), en la misma PC y sobre la rama del PR.
La línea base está en [antes.md](antes.md) y el informe en [README.md](README.md).

## Pruebas y comprobaciones locales

| Comprobación | Antes | Después | Cambio |
|---|---|---|---|
| `project-os:check` | 0 · 2.5 s | 0 · 2.6 s | igual |
| `design:test` | 0 · 19 pruebas | 0 · 20 pruebas | +1 prueba: los turnos automáticos no disparan el aviso |
| `openspec:validate` | 0 · 0.8 s | 0 · 0.8 s | igual |
| `tsc` shared / server / app | 0 / 0 / 0 | 0 / 0 / 0 | igual |
| `npm test` shared | 328 · 2.2 s | 328 · 1.8 s | igual (ruido de tiempo) |
| `npm test` server | 290 + 127, **4 fallan** · 118 s | 290 + 127, **4 fallan** · 126 s | igual: las mismas 4 de `keytool` (m4, WARN de entorno) |
| `npm test` app | 1 320 + 24 · 22.3 s | 1 320 + 24 · 14.5 s | igual (la primera corrida calentó la caché) |

No empeoró nada en las pruebas. Las diferencias de tiempo son ruido de la máquina: ningún cambio toca el código que
esas pruebas ejecutan.

## Contexto por sesión

| Fuente | Antes | Después | Cambio |
|---|---:|---:|---|
| `CLAUDE.md` y sus espejos | 20 405 | 20 405 | igual: el recorte de la matriz (M5) va en el constructor, después del 18 |
| `docs/residencia/README.md` | 13 637 | 13 845 | **+208 caracteres (≈ 52 tokens)** por el enlace a esta auditoría |
| Aviso del hook de diseño en turnos automáticos | ≈ 160 tokens por turno | 0 | ahorro en cada aviso de fin de tarea o de otra sesión |

- **El enlace nuevo** cuesta unos 52 tokens en una lectura obligatoria. Se deja porque la regla de documentación pide
  los documentos críticos a dos enlaces del README. Es menos de lo que el hook ahorra en un solo turno automático.
- **En esta sesión hubo al menos tres turnos automáticos**: dos tareas de fondo y una revisión. Con el cambio, cada
  sesión que orquesta subagentes se ahorra unos 160 tokens por aviso.

## CI

| Medida | Antes | Después |
|---|---|---|
| `concurrency` en Product | ninguna: 9 corridas traslapadas en 30 días (12.5 min) | cancela la corrida vieja del mismo PR; con `workflow_call` no cancela nunca |
| Workflows de producción | 0 corridas | 0 corridas (M2 sigue en «Te espera a ti») |
| Protección de `main` | ninguna | ninguna (M1 sigue en «Te espera a ti») |

El ahorro en CI se verá en las próximas semanas. Hoy solo se comprueba que el workflow es válido: la CI del PR corre
Product porque `product.yml` está en sus propios `paths`.

## Lo que no se midió

- **El ahorro real de tokens de M4 y M5:** son recomendaciones aplazadas y no hay cambio que medir.
- **La carga del hook con el payload real** de un turno automático: la prueba usa el texto que mostraron los avisos de
  esta sesión, no una captura del payload. Es la Question 2 de la revisión adversarial.
