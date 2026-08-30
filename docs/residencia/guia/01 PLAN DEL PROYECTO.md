# Plan vigente del proyecto

Actualizado: **30 de agosto de 2026**.

## Resultado

Construir una experiencia universal para Android, iPhone y web que permita a Mayra y Stephanie trabajar con cuentas separadas equivalentes, continuar las acciones esenciales sin internet y sincronizar al reconectarse.

El título administrativo permanece fijo:

> Análisis, diseño e implementación de un sistema web para la gestión de cotizaciones y pedidos en MACA D'tallitos

La palabra “web” pertenece al título aprobado y no impide la dirección universal del producto.

## Alcance real

Todo lo interno mostrado en el deck es promesa: catálogo de materiales, modelos y recetas; cotización desde catálogo, desde cero y por presupuesto; ajustes especiales; historial; salida compartible sin costos internos; conversión a pedido; seguimiento; pagos informativos; resumen de materiales y reportes de temporada.

La página pública de catálogo y solicitud para clientes conserva la frase condicionada: se intentará si el sistema interno queda bien terminado. No tiene horas oficiales reservadas.

El sistema no es punto de venta, no cobra, no factura y no mantiene un CRM separado. Los datos del cliente viven en cada cotización y pedido; los anticipos y pagos sólo se anotan.

## Plan oficial de 500 horas

| Fase | Horas en tareas hoja |
|---|---:|
| Trámite | 33 |
| Investigación | 48 |
| Diseño | 53 |
| Catálogos y recetas | 80 |
| Cotizador | 100 |
| Nota al cliente | 30 |
| Pedidos | 50 |
| Calidad y despliegue | 58 |
| Documentación y entrega | 48 |
| **Total** | **500** |

Las épicas agrupan y valen 0 horas. Las horas reales se registran por separado y sólo con datos proporcionados por Ignacio; nunca se inventan ni reajustan retrospectivamente para que sumen 500.

## Orden de construcción

1. Investigación y reglas verificadas.
2. Arquitectura, modelo de datos, criterios y prototipo responsivo.
3. Catálogo, materiales, modelos y recetas.
4. Motor de cotización y tres formas de entrada.
5. Nota compartible para el cliente.
6. Pedidos, seguimiento y pagos informativos.
7. Calidad, seguridad, respaldo y despliegue.
8. Manuales, capacitación, reporte y entrega.

Cada resultado no trivial pasa por issue → DoR → OpenSpec → implementación → QA → revisión adversarial → revisión de guías → archive readiness → archivo → PR/CI → cierre.

## Gates actuales

- La validación física #85 pasó en Android, iPhone y navegador móvil; la selección de arquitectura todavía espera el ADR y conservará la limitación menor de no haber registrado builds exactos de Expo Go/Chrome.
- El motor de precios espera aclarar fórmulas contradictorias y reproducir cinco casos históricos.
- Los datos reales deben permanecer privados y sólo producir derivados sanitizados.

## Fuentes canónicas

- [Promesas del producto](../01-promise-registry.md)
- [Requisitos](../02-requirements.md)
- [Decisiones](../03-decisions.md)
- [Backlog y horas](../05-backlog-and-hours.md)
- [Discovery técnico](../07-technical-discovery.md)
