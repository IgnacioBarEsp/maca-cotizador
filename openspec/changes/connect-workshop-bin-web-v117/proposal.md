## Why

Más enumera Papelera («Recuperar registros y pedidos cancelados») sin destino conectado en la web v1.17. Hoy quitar un cliente, un ramo o un insumo es un borrado definitivo y un pedido cancelado no puede volver, así que un error de dedo cuesta el registro y las floristas no tienen dónde buscarlo.

## What Changes

- Abrir la Papelera desde Más con los filtros Todo, Clientes, Pedidos, Ramos e Insumos, la búsqueda «Nombre o folio» y sus tres vacíos de v1.17.
- Cambiar el borrado de clientes, ramos e insumos por la hoja «Mover a la papelera», con «Conservar ficha» o «Conservar <tipo>», la nota de v1.17 y el aviso «En Más → Papelera.» con Deshacer. El registro sale de las listas activas y de los selectores y conserva sus referencias históricas.
- Recuperar solo como administradora, con aviso de duplicado activo por teléfono o nombre. Reactivar un pedido cancelado a su estado anterior y a Agenda con su fecha mientras conserve sus datos de entrega.
- Guardar el estado en un campo opcional `binnedAt117` de cliente, ramo e insumo, y la reactivación como una transición de `order` desde `cancelado`, validados por el servidor.

## Capabilities

### Modified Capabilities

- `product-experience` · Papelera del taller en la web v1.17.

## Impact

[#555](https://github.com/IgnacioBarEsp/maca-cotizador/issues/555). Toca Más, las pantallas que hoy borran clientes, ramos e insumos, el diccionario (`client`, `model`, `material`, `order`) y las reglas de escritura del servidor. El plazo de retiro de datos de entrega es el de Reglas y precios ([#549](https://github.com/IgnacioBarEsp/maca-cotizador/issues/549)). Fuera de alcance: vaciar la papelera, borrar para siempre desde ella, cambiar la retención, recuperar pedidos entregados, fusionar duplicados y mover cotizaciones o pagos a la papelera.
