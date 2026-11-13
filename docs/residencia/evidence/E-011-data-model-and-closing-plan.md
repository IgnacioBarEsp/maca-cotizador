# E-011 — Modelo de datos, criterios de aceptación y plan de cierre

- **Estado:** revisión adversarial cerrada con 0 Blockers y 0 Majors; se integra por PR.
- **Fecha:** 13 de noviembre de 2026.
- **Issues / Project:** [#32](https://github.com/IgnacioBarEsp/maca-cotizador/issues/32) y [#36](https://github.com/IgnacioBarEsp/maca-cotizador/issues/36) / [Residencia MACA 2026](https://github.com/users/IgnacioBarEsp/projects/2).
- **Cambio OpenSpec:** `define-product-data-model`, con las capabilities nuevas `product-data-model` y `product-acceptance-criteria`.
- **Tipo (D-042):** change de diseño; no agrega código, migraciones ni dependencias.
- **Datos privados:** esta nota y los documentos del change usan solo datos ficticios.
- **Horas:** #32 y #36 conservan sus horas oficiales del backlog. Horas reales: sin dato; las registra Ignacio en su bitácora.

## Qué se hizo

- **Retoma.** El trabajo estuvo detenido del 5 de octubre al 13 de noviembre de 2026. Ignacio delegó las decisiones necesarias para retomar ([registro en #32](https://github.com/IgnacioBarEsp/maca-cotizador/issues/32#issuecomment-6861760487)).
- **Plan de cierre ([D-043](../03-decisions.md#plan-de-cierre-y-datos-del-producto-13-de-noviembre-de-2026)).** Orden por valor sin quitar promesas, la app como prototipo, una sola sesión con MACA el 2 o 3 de diciembre y gobierno proporcional. Las fechas objetivo del Project se ajustaron (43 items); el respaldo de las anteriores está en la carpeta privada.
- **Modelo de datos ([10-data-model](../10-data-model.md), D-044).** Tipos, clases de sincronización, siete entidades, estados, retención, datos derivados y los cambios que requiere sobre el protocolo v1 del spike.
- **Criterios de aceptación ([11-acceptance-criteria](../11-acceptance-criteria.md)).** 60 criterios en nueve grupos; cada historia de usuario HU-01 a HU-18 tiene al menos uno.

## Revisión adversarial independiente (13 de noviembre de 2026)

Un revisor con contexto limpio revisó el change en solo lectura. Resultado: **1 Blocker, 10 Majors, 16 Minors y 5 Questions.** Todos se atendieron:

| Grupo | Hallazgos | Resolución |
|---|---|---|
| Pedidos de plataforma | B1: el pedido no tenía receta y el protocolo rechazaba un pedido sin cotización | El pedido lleva sus propias líneas; el de plataforma se acepta sin cotización |
| Protocolo y tamaños | M1, M2: deltas no declaradas sobre el spike y un límite de 2000 caracteres que no admite recetas | Sección 8 del modelo con cada delta y el orden de despliegue; límites de 16 KB por campo JSON y 32 KB por registro |
| Clientes | M3: la fusión no dejaba rastro y no había fusión manual | `mergedInto` en la ficha absorbida y fusión manual sin comparar teléfonos |
| Cálculo | M4, m1: factor efectivo con división entre cero y decimales que no representan 1/3 | Reglas para costo sin factor y para precios bajo el costo; aritmética racional exacta |
| Retención y auditoría | M5, M6: pedidos cancelados e imágenes sin plazo; sin autor en todas las entidades | Tabla de retención completa; `createdBy` y fechas efectivas de pago y entrega |
| Criterios | M7, M8: requisitos sin criterio y un umbral de 2 minutos sin respaldo | Criterios nuevos y la medición de la sesión con el protocolo de #23 |
| Plan | M9, M10: el ADR sin nota del cambio de orden y dependencias rotas en el calendario | Nota en el ADR; #93 pasa a pedidos, la carga real de #43 al bloque del despliegue y una llamada de respaldo para la sesión de cuentas |
| Preguntas | Q1 a Q5 | Decididas por delegación: #34 conserva sus horas y se cierra en la sesión; el ajuste especial es una línea de monto libre; motivo obligatorio bajo la referencia base; la delegación queda registrada; D-043 registra las 439 horas pendientes |

## Re-verificación (13 de noviembre de 2026)

El mismo revisor confirmó corregidos B1 y M1 a M10, y encontró **1 Blocker, 4 Majors, 6 Minors y 1 Question** nuevos, salidos de las correcciones:

| ID | Hallazgo | Resolución |
|---|---|---|
| R1 (Blocker) | El motivo obligatorio bajo la referencia base contradecía D-012 y HU-02, que lo hacen opcional | El motivo sigue opcional; es obligatorio solo por debajo de la referencia más baja, que se trata como descuento (D-013) |
| R2 (Major) | "Sin consultar otros registros" impedía rechazar pagos sobre pedidos borrados | El servidor lee solo los registros que nombra la operación, dentro del presupuesto de D1 |
| R3 (Major) | Con registros de hasta 32 KB, una página de pull podía agotar el CPU del plan gratuito | Página de pull con tope de 256 KB y sin volver a interpretar los campos |
| R4 (Major) | Los plazos de retención nuevos no se presentaban a MACA | Quedan como propuestas pendientes de confirmar en la guía 02, el ADR y CA-SES-02 |
| R5 (Major) | La medición posterior y la prueba de tareas dependían del piloto | Se miden en la capacitación; #63 y #66 pasaron al último bloque |
| R6 a R11 (Minor) | `setting` borrable, autoría sobrescribible, límites de líneas del pedido, plazos de borradores, validación de transiciones y artefactos desactualizados | Corregidos |
| RQ1 (Question) | El registro de la delegación estaba en tercera persona desde la cuenta de Ignacio | El comentario dice que lo escribió Claude Code desde su sesión y cita sus palabras |

## Confirmación final (13 de noviembre de 2026)

El revisor confirmó corregidos R1 a R4 sin regresiones. Encontró **0 Blockers y 1 Major (R5b)**: la medición posterior y la prueba de tareas seguían en el grupo de calidad, y los reportes de temporada (#66) habían quedado sin bloque. También señaló el mismo problema en la carga real del catálogo (CA-CAT-07).

- La medición y la prueba de tareas pasaron a un grupo propio de la capacitación (CA-CAP-01 y CA-CAP-02).
- Los reportes se construyen en el bloque de calidad, y de #66 solo la medición pasa al último bloque.
- La carga real del catálogo es un criterio del bloque de despliegue (CA-CAL-16).

Quedan 60 criterios en nueve grupos.
