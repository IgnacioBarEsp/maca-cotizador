# Plan vigente del proyecto

Actualizado: **29 de septiembre de 2026**.

## Resultado

Construir una experiencia universal para Android, iPhone, tablet y web que permita a Mayra y Stephanie:
- trabajar con cuentas separadas equivalentes;
- cotizar a partir de sus recetas;
- no olvidar ningún pedido;
- dar certeza al cliente;
- continuar las acciones esenciales sin internet y sincronizar al reconectarse.

El título administrativo permanece fijo:

> Análisis, diseño e implementación de un sistema web para la gestión de cotizaciones y pedidos en MACA D'tallitos

La palabra "web" pertenece al título aprobado y no impide la dirección universal del producto.

## Alcance real

**Promesa interna, todo lo mostrado en el deck:**
- catálogo de materiales, modelos y recetas;
- cotización desde catálogo, desde cero y por presupuesto;
- ajustes especiales e historial;
- salida compartible sin costos internos;
- conversión a pedido, seguimiento y pagos informativos;
- resumen de materiales y reportes de temporada.

**Promesa interna desde el 29 de septiembre de 2026** ([promesas](../01-promise-registry.md)):
- precio con referencias configurables y precio final humano;
- ficha mínima de cliente con historial;
- imagen de referencia;
- folio y comprobante del pedido;
- pedidos de canal externo;
- reglas operativas como avisos;
- agenda con avisos locales;
- protección de datos.

**Posibilidades condicionadas**, que se intentarán solo si lo interno queda bien terminado y no tienen horas oficiales reservadas:
- la página pública de catálogo con solicitud para clientes;
- el enlace público de seguimiento del pedido.

**Fuera de alcance:** el sistema no es punto de venta, no cobra ni reembolsa, no factura y no es un CRM con campañas ni puntos. La ficha mínima de cliente sí forma parte del alcance (D-013). Los anticipos y pagos solo se anotan.

## Plan oficial de 500 horas

| Fase | Horas en tareas hoja |
|---|---:|
| Trámite | 32 |
| Investigación | 36 |
| Diseño | 47 |
| Catálogos y recetas | 77 |
| Cotizador | 102 |
| Nota al cliente | 30 |
| Pedidos | 64 |
| Calidad y despliegue | 64 |
| Documentación y entrega | 48 |
| **Total** | **500** |

La distribución cambió el 29 de septiembre de 2026 para dar horas a los issues nuevos #91 a #97, sin alterar el total ([backlog y horas](../05-backlog-and-hours.md)). Las épicas agrupan y valen 0 horas. Las horas reales se registran aparte, solo con datos que proporciona Ignacio; nunca se inventan ni se reajustan retrospectivamente para que sumen 500.

## Orden de construcción

1. Reconciliación del proceso real (#90).
2. ADR de arquitectura universal (#88).
3. Modelo de datos, criterios, prototipo (teléfono, tablet y web) y congelamiento del alcance.
4. Catálogo, materiales, adicionales, modelos y recetas.
5. Cotizador: referencias, tres formas de entrada, ficha de cliente e imagen de referencia.
6. Nota compartible y comprobante con folio.
7. Pedidos: canal externo, reglas con aviso, pagos informativos, agenda y avisos.
8. Calidad, seguridad, retención, respaldo y despliegue.
9. Manuales, capacitación, reporte y entrega.

Cada resultado no trivial pasa por issue → DoR → OpenSpec → implementación → QA → revisión adversarial → revisión de guías → archive readiness → archivo → PR/CI → cierre.

## Gates actuales

- **Arquitectura:** espera el ADR, que ahora debe cubrir avisos locales, vinculación de dispositivos y folio, fusión de clientes, retención y seguridad del dispositivo ([discovery](../07-technical-discovery.md)).
- **Motor de precios:** su comportamiento ya está decidido (D-012) y sus valores se resolvieron sin preguntar a MACA (D-027). Se valida con cinco casos al centavo (la cotización del video, la cargada en el libro y tres armadas con fichas) y un caso de diagnóstico (D-030).
- **Datos reales:** no se cargan hasta que MACA confirme los plazos de retención propuestos (D-019, D-029), en la capacitación. Mientras tanto se trabaja con datos ficticios y derivados sanitizados.
- **Calendario:** se mantienen todas las promesas con riesgo aceptado (D-024).

## Fuentes canónicas

- [Promesas del producto](../01-promise-registry.md)
- [Requisitos](../02-requirements.md)
- [Decisiones](../03-decisions.md)
- [Backlog y horas](../05-backlog-and-hours.md)
- [Discovery técnico](../07-technical-discovery.md)
