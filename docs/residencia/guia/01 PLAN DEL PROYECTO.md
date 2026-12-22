# Plan vigente del proyecto

Actualizado: **27 de noviembre de 2026**.

> La residencia se entregó en diciembre de 2026. Esta guía queda como historia; el estado al día está en [«Empieza aquí»](../README.md#empieza-aquí).

## Resultado

Construir una experiencia universal para Android, iPhone, tablet y web que permita a las floristas de MACA:
- trabajar con cuentas separadas equivalentes;
- cotizar a partir de sus recetas;
- no olvidar ningún pedido;
- dar certeza al cliente;
- continuar las acciones esenciales sin internet y sincronizar al reconectarse.

El título administrativo registrado es el siguiente; conservarlo está pendiente de confirmación del asesor interno ([plan de la tesis](../tesis/README.md)):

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
2. ADR de arquitectura universal (#88), aprobado en el [ADR-001](../08-architecture-decision.md) el 3 de octubre de 2026, y la migración de perfiles de evidencia (#103, D-042).
3. Modelo de datos y criterios ([10-data-model](../10-data-model.md), [11-acceptance-criteria](../11-acceptance-criteria.md)); la app funcional en incrementos sirve de prototipo para teléfono, tablet y web, y el alcance se congela en la sesión con MACA (D-043).
4. Catálogo, materiales, adicionales, modelos y recetas.
5. Cotizador por incrementos. #112 cubre la entrada desde un ramo, el precio final, la ficha mínima, la tarjeta compartible y el historial. Por presupuesto, ramo especial e imagen de referencia siguen previstos en el siguiente incremento (#48, #49, #92).
6. Comprobante del pedido con folio.
7. Pedidos: conversión, pagos informativos, comprobante, agenda y avisos locales en el piloto. El canal externo y las reglas ampliadas pasan por la aprobación posterior al piloto. [E-017](../evidence/E-017-build-orders.md).
8. Calidad, seguridad, retención, respaldo y despliegue.
9. Manuales, capacitación, reporte y entrega.

Cada resultado no trivial pasa por issue → DoR → OpenSpec → implementación → QA → revisión adversarial → revisión de guías → archive readiness → archivo → PR/CI → cierre.

Para la sesión del 2 o 3 de diciembre, el cotizador tiene evidencia local y un Worker de prueba desplegado. La API de pruebas ya confirmó sincronización entre dos cuentas ficticias y bloqueo de una enviada. El recorrido autenticado en navegador y Galaxy S21 sigue como comprobación del producto. [E-015](../evidence/E-015-build-quoter.md).

## Gates actuales

- **Arquitectura:**
  - **Aprobada** el 3 de octubre de 2026 en el [ADR-001](../08-architecture-decision.md) (D-032 a D-041), con evidencia en E-009.
  - **Gates pendientes:** el iPhone sin conexión, la cuenta fuera del allowlist en producción, el registro deshabilitado en Firebase, la alineación de 16 KB, el navegador que guarda datos y el ensayo de restauración, entre otros. La lista completa está en la sección 12 del ADR.
- **Evidencia de los perfiles (D-042):** cada change de producto declara las superficies de producto que toca, y el gate de archivo le exige la evidencia de esos perfiles. Todo change registra su revisión de superficies. Cada perfil técnico se activa en todo el repositorio cuando una versión publicada del constructor pueda verificar su evidencia y el perfil tenga evidencia real (#104, [E-010](../evidence/E-010-constructor-upgrade-profile-evidence.md)).
- **Motor de precios:** su comportamiento ya está decidido (D-012) y sus valores se resolvieron sin preguntar a MACA (D-027). Se valida con cinco casos al centavo (la cotización del video, la cargada en el libro y tres armadas con fichas) y un caso de diagnóstico (D-030).
- **Datos reales:**
  - los datos personales no se cargan hasta que MACA confirme los plazos de retención, en la sesión del prototipo (D-019, D-029, D-039);
  - el catálogo y las recetas reales se cargan solo en las cuentas de MACA y después del ensayo de restauración;
  - mientras tanto se trabaja con datos ficticios y derivados sanitizados.
- **Calendario:** se mantienen todas las promesas con riesgo aceptado (D-024).

## Fuentes canónicas

- [Promesas del producto](../01-promise-registry.md)
- [Requisitos](../02-requirements.md)
- [Decisiones](../03-decisions.md)
- [Backlog y horas](../05-backlog-and-hours.md)
- [Discovery técnico](../07-technical-discovery.md)
- [ADR-001](../08-architecture-decision.md)
