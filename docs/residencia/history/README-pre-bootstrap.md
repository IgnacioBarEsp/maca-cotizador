# MACA D'tallitos — Sistema de cotizaciones y pedidos

Residencia Profesional · Instituto Tecnológico de Estudios Superiores de Zamora (TecNM)
**Ignacio Barboza Espinoza** · 22010068 · Ing. en Tecnologías de la Información y las Comunicaciones
Periodo: 14 de julio – 18 de diciembre de 2026 · 500 horas

> **Análisis, diseño e implementación de un sistema web para la gestión de cotizaciones y pedidos en MACA D'tallitos**

## El problema

MACA D'tallitos cotiza sus arreglos florales en una hoja de cálculo, capturando a mano cada flor
e insumo mientras el cliente espera. El 80 % de los pedidos son modelos que ya tienen definidos
y con nombre, pero aun así se recapturan desde cero cada vez.

## La solución

Sistema web interno donde cada modelo se guarda como una **receta** (por ejemplo, un modelo con
sus flores, insumos y cantidades), de modo que cotizar se vuelve
seleccionar el modelo. Incluye catálogo de materiales con precios variables, motor de cálculo
con márgenes y descuentos, nota compartible para el cliente y seguimiento de pedidos.

> **Nota de sanitización (30 de septiembre de 2026, D-031):** este pasaje usaba como ejemplo la receta real de un modelo de MACA, con sus cantidades. Se sustituyó por una descripción genérica; las cantidades viven solo en las fuentes privadas. El resto del documento no se modificó.

**El sistema es interno.** Costos, precios de paquete y márgenes nunca salen de la florería;
al cliente sólo le llega la nota con el total.

## Alcance

| | Estado |
|---|---|
| Catálogos, recetas, cotizador, nota al cliente | Núcleo — prioridad absoluta |
| Seguimiento de pedidos, anticipos y agenda | Comprometido |
| Catálogo público, resumen de materiales, reportes de temporada | Trabajo futuro, sin horas reservadas |

Fuera del alcance: facturación electrónica, procesamiento de pagos, punto de venta,
inventario en tiempo real, control de merma, compras, proveedores, producción y app nativa.

## Seguimiento

- **Tablero:** [Residencia MACA 2026](https://github.com/users/IgnacioBarEsp/projects/2) — 60 tareas, 500 horas estimadas, agrupadas en 10 épicas.
- **Hitos:** los *milestones* de este repositorio corresponden al cronograma del reporte preliminar.
- **Punto de control:** 8 de noviembre de 2026.

Cada commit debe cerrar o referenciar su issue (`Closes #42`) para que el historial del
repositorio sirva como evidencia de las horas y actividades ante el ITESZ.

## Documentación

El expediente del trámite, la investigación con la florería y los entregables de UX se
mantienen fuera de este repositorio por contener datos personales y de costos del cliente.
