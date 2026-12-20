## Context

La búsqueda del editor hoy produce una elección por insumo. El editor de ramo asigna presentationId null al añadir la fila. La ficha y el importador disponen de un solo costo base.

## Goals / Non-Goals

Aplicar P-123 A, elegida por Ignacio. Sin navegación adicional. Conservar marco, colores, íconos y tipografía del selector aprobados. Mantener las reglas existentes de la receta y del costo. Los snapshots de enviados y apartados quedan iguales. Sin adelantar migración o papelera de #609.

## Decisions

Muestra una fila por insumo. Una sola presentación activa y con costo se añade desde la fila. Si hay varias, desplegar sus nombres y costos debajo, sin perder búsqueda. Costos faltantes se marcan y no se usan. Conserva el ID y recalcula con contrato vigente al validar una acción; detecta la elección obsoleta. La fila muestra la presentación al lado del costo.

La ficha reutiliza filas y formularios vigentes para editar nombre, unidad, cantidad y costo de paquete. Los metadatos icon y color se preservan. Si una unidad ya está en uso, crear otra presentación para ofrecer una unidad distinta y mantener referencias anteriores. No tratar el cambio de unidad como actualización de precio.

El pegado acepta una columna Insumo para agrupar y una fila por presentación. Conserva la previsualización y el formato legado. Reporta ambigüedad o fila no válida antes de aplicar. Revisar insumos indica cada costo pendiente. Coordinar con #607 para que solo clientes compatibles escriban atributos que el servidor ya entiende.

## Risks / Trade-offs

Conservar foco, búsqueda y reflujo del selector, incluso con títulos largos y varias filas. No guardar si alguna selección cambió tras sincronizar. Comprobar que los estados en Por presupuesto y compras previas no regresan. Separar escritura durable de cambios de vista.

## Migration Plan

No consolidar saldos ni mover/recuperar registros en esta entrega. Revertir la ruta o detener escritura si no es compatible con clientes existentes. Mantener los datos en el corte compatible antes de volver a un lector anterior.
