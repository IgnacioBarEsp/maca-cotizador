Originating issue: [#32](https://github.com/IgnacioBarEsp/maca-cotizador/issues/32), que también resuelve [#36](https://github.com/IgnacioBarEsp/maca-cotizador/issues/36).

Dependencias: [#103](https://github.com/IgnacioBarEsp/maca-cotizador/issues/103), cerrada por el PR #105.

Plan maestro afectado: Residencia MACA 2026 ([backlog y horas](../../../../docs/residencia/05-backlog-and-hours.md)).

## Why

No existe un modelo de datos del producto ni criterios medibles por módulo, y el primer change de producto (catálogo) los necesita. Además, el trabajo estuvo detenido del 5 de octubre al 13 de noviembre y quedan cinco semanas para la entrega: hace falta un plan de cierre que ordene los bloques por valor sin quitar promesas (D-024).

## What Changes

- **Modelo y diccionario de datos** en [`10-data-model.md`](../../../../docs/residencia/10-data-model.md): tipos, clases de sincronización del protocolo v1, campos de cada entidad (ajustes, material, modelo, cliente, cotización, pedido y pago), estados, retención y datos derivados.
- **Criterios de aceptación por módulo** en [`11-acceptance-criteria.md`](../../../../docs/residencia/11-acceptance-criteria.md), trazables a requisitos, historias e issues.
- **D-043 (plan de cierre)** y **D-044 (representación de datos)** en las decisiones; D-039 queda anotada por el ajuste del piloto.
- **Documentación:** backlog, historia, índices, las seis guías, notas en el ADR-001 (secciones 12 y 13) y la evidencia E-011. Las fechas objetivo del Project ya se ajustaron al plan.

Es un change de diseño (D-042): no agrega código, migraciones ejecutables ni dependencias. #32 y #36 no tienen horas oficiales nuevas.

## Capabilities

### New Capabilities

- `product-data-model`: contrato del modelo de datos del producto: diccionario versionado, tipos exactos de dinero y cantidad, clases de sincronización, snapshot y congelamiento de cotizaciones, unicidad de folio y de conversión, pagos solo por anexión y retención de datos personales.
- `product-acceptance-criteria`: contrato de los criterios de aceptación medibles por módulo y de cómo cada change de producto los convierte en escenarios con evidencia.

### Modified Capabilities

- Ninguna.

## Impact

- **Documentación:** dos documentos nuevos, decisiones, backlog, historia, índices y guías.
- **GitHub:** #32 y #36, y sus items del Project. El PR cierra los dos.
- **Riesgos:** el calendario de cinco semanas; que falte un dato al implementar, que se agrega con la delta del change de producto; y exponer datos de MACA en ejemplos, que se evita con datos ficticios y barrido.
- **Rollback:** revertir el PR; no hay código, datos ni servicios.
- **No objetivos:** código de producto, cambiar el ADR-001 o las reglas de D-035, quitar promesas y cargar datos reales. Las diferencias del modelo con el spike están en su sección 8 y las implementa el change de producto.
