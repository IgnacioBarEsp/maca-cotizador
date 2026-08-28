# E-001 — Fuente de verdad y conciliación del Project

- Fecha: 28 de agosto de 2026.
- Issue / Project: [#79](https://github.com/IgnacioBarEsp/maca-cotizador/issues/79) / [Residencia MACA 2026](https://github.com/users/IgnacioBarEsp/projects/2).
- Cambio OpenSpec: `establish-maca-project-source-of-truth`.
- Objetivo y promesa relacionada: preparar el repositorio y el expediente de residencia antes de decidir tecnología o implementar los módulos internos prometidos.

## Qué se hizo

1. Se inspeccionó el deck final de 15 diapositivas y la estructura de las fuentes privadas de MACA: 22 fichas técnicas en tablas, un libro de cotizador con tres hojas y fórmulas, y un listado de flores. No se copiaran sus valores, recetas, fotos, contactos ni audio al repositorio.
2. Se conservó el README previo como historial y se creó `docs/residencia/` con contexto, promesas, requisitos, decisiones, historia, backlog y sistema de evidencia.
3. Se normalizó la promesa: todo lo interno del deck es real; la página pública conserva su condición explícita.
4. Se ajustó el Project: las nueve épicas quedaron con 0 horas y las tareas hoja mantienen 500 horas oficiales. El Project pasó de 1,000 a 500 horas estimadas sin eliminar historial.
5. Se consolidaron cuatro issues ruidosos o duplicados: #28, #73, #76 y #77 quedaron cerrados y archivados en el Project, con referencia al trabajo vigente. El resumen de materiales se integra en #60 y los reportes de temporada en #66. Las posibilidades públicas #74 y #75 permanecen pendientes, sin fase ni horas oficiales.

## Resultado verificable

| Comprobación | Resultado |
|---|---|
| Horas de épicas | 0 h. |
| Horas de tareas hoja | 500 h. |
| Total estimado del Project | 500 h. |
| Ítems en `Parking` | 0. |
| Estados después de conciliar | 5 archivados, 3 completados, 5 en progreso y 59 pendientes. |
| Pre-propose gate de #79 | 13 PASS, 0 FAIL. |
| Validación OpenSpec estricta | 1 change válido, 0 fallos. |
| `project-os:check` | PASS, sin drift. |
| Doctor del repositorio | 12 PASS, 0 FAIL, 4 WARN esperados, 13 SKIP de perfiles aún inactivos. |
| Archivo SDD | `2026-08-28-establish-maca-project-source-of-truth` archivado por OpenSpec; la especificación activa `residency-source-of-truth` validó estrictamente. |

## Recuperación y revisiones

- Se ejecutó una falla inyectada de bootstrap en un repositorio Git temporal aislado: `tx-2026-08-28T03-57-27-263Z-ddf5b2e0`.
- El rollback exacto devolvió 1 archivo creado por la transacción y terminó con código 0. El directorio temporal se conserva fuera del repositorio para auditoría; sus fallos posteriores del doctor son esperados porque era un destino vacío sin `package.json` ni dependencias, no una falla del repositorio MACA.
- La revisión adversarial está en [E-002](E-002-adversarial-review-source-of-truth.md).

## Horas reales invertidas

Pendiente de registrar por Ignacio en su bitácora personal. No se asigna un número inventado y este cambio tiene 0 horas oficiales en el Project para no alterar la estimación aprobada de 500 horas.

## Riesgos, límites y siguientes pasos

- Falta discovery para reglas de cálculo, arquitectura universal, sincronización, conflictos y pruebas en iPhone.
- El siguiente cambio debe iniciar con investigación de cotización y una decisión técnica sustentada; no se debe activar una plataforma por esta documentación.
- Antes del reporte final, toda evidencia con horas reales pendientes debe recibir su dato desde la bitácora de Ignacio.

## Datos privados

Ninguno en el repositorio. La evidencia cita únicamente estructura y conteos sanitizados de los archivos externos autorizados.
