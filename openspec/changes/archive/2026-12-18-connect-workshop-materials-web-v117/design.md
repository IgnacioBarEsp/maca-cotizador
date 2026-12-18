## Context

La app anterior administra insumos y costos por paquete. La variante v1.17 permite usar insumos al cotizar, pero todavía no da acceso al mantenimiento desde Más. #60 cubre planificación de compras por periodo y requiere un recorrido aparte.

## Goals / Non-Goals

La florista entra por Más o por la acción de insumos. Puede buscar un insumo, registrarlo y editarlo sin salir del taller. El costo por paquete se convierte a unitario con el cálculo de dominio. La vigencia de temporada vuelve al costo habitual al vencer. El insumo se recupera al recargar y se usa en una cotización real. Cancelar, fallar o cambiar de sesión no aplica datos ajenos. Queda fuera lo siguiente. Pedidos de compra, existencias, administración de ramos y otras opciones del menú se conectan por sus flujos. Sin importaciones privadas ni comunicaciones externas.

## Decisions

Usar las pantallas elegidas de Más, Flores e insumos y Flor o insumo. El material es el mismo que lee el editor, con una familia opcional y vigencia del costo de temporada. Conservar los costos por paquete en centavos, calcular por unidad según el dominio y tomar el día del taller. Solo los precios con vigencia expresa cambian de forma automática. Mantener nombres y unidades del catálogo anterior, incluidas las presentaciones y colores. Revisar duplicados, sesión y versión antes de guardar.

## Risks / Trade-offs

Alterar un precio histórico, cambiar una unidad sin revisar la receta o mezclar insumos de otro taller. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Desactivar la variante web del taller, conservar lectura compatible del catálogo. Revisar el insumo por identificador en el mismo taller y corregir el valor con la base vigente. Conservar las cotizaciones ya enviadas.
