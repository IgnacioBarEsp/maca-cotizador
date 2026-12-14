# ANEXOS

Los anexos reúnen los rubros 17 y 18 del Anexo XXVIII (Tecnológico Nacional de México, 2015, p. 217). El rubro 17 pide la carta de autorización de la empresa para la titulación y los demás anexos que sean necesarios; el rubro 18, los registros de productos. El Anexo A es el [glosario](glosario.md) del proyecto. El rubro 13, actividades sociales realizadas en la empresa, aplica solo cuando las hubo; durante la residencia no se realizaron actividades sociales en MACA, por lo que el reporte no incluye ese apartado.

<!-- THESIS-GLOSARIO -->

## Anexo B. Manual de usuario

El manual de usuario forma parte de la entrega del sistema (objetivo específico 9). Su criterio de aceptación exige que cubra cada módulo con capturas de datos ficticios (CA-ENT-02). El manual técnico, que corresponde al mismo objetivo, debe permitir que una persona que no participó en el desarrollo despliegue, respalde y restaure el sistema con las cuentas de MACA (CA-ENT-03).

Al cierre de este reporte existen dos piezas que el manual retoma:

- **La ayuda dentro de la aplicación**, accesible desde Ajustes, y el mapa de flujos del proyecto, que relaciona cada tarea de las floristas con sus pantallas y sus toques (E-045) y permite ordenar el manual por tarea y no por pantalla.
- **La guía de respaldo y restauración** del proyecto, que describe cómo generar el respaldo cifrado y restaurarlo y es la base del manual técnico (E-038).

[pendiente: manual de usuario entregado a MACA con la capacitación; se anexa la versión entregada]

## Anexo C. Carta de autorización de la empresa

Carta de MACA D'tallitos Florales que autoriza el uso del proyecto y de su información, en los términos de este reporte, para la titulación del residente. El reporte describe a las personas de la empresa por su rol y no publica precios, recetas ni datos de clientas.

[pendiente: carta firmada por la titular de MACA; se anexa el escaneo]

## Anexo D. Registros de productos

Al cierre de la residencia no consta ningún registro de productos derivado del proyecto: no hay solicitud de patente, registro de derechos de autor ni contrato de compraventa del sistema. El código se conserva en un repositorio privado sin licencia de uso publicada. El convenio de residencia entre el instituto y la empresa no contiene una cláusula sobre la propiedad intelectual del sistema, y este reporte no define su titularidad.

## Anexo E. Relación de objetivos, actividades y evidencias

La Tabla E.1 relaciona cada objetivo específico del capítulo I con las actividades que lo atendieron y con la evidencia que respalda su resultado. El estado distingue lo verificado de lo que depende de actividades con MACA. El objetivo 8 se marca como no cumplido.

**Tabla E.1**

*Objetivos específicos, actividades, evidencias y estado al 11 de diciembre de 2026*

| Objetivo | Actividades principales | Evidencia | Estado |
|---|---|---|---|
| 1. Documentar el proceso actual | Revisión de audios, videos, la hoja de cálculo, un formulario y mensajes con MACA; reconciliación del proceso sin datos privados | E-007; capítulo II | Verificado |
| 2. Requisitos, arquitectura, datos y criterios | Historias de usuario, prototipos técnicos, decisión de arquitectura, modelo de datos y criterios de aceptación | E-009, E-011; ADR-001 | Verificado |
| 3. Interfaz para el teléfono y usabilidad | Dirección visual, protocolo de diseño, rediseños con alternativas registradas, mapa de flujos y conteo de toques | E-014, E-026, E-034 a E-036, E-045, E-048, E-050, E-051, E-053, E-056, E-057, E-059, E-066, E-067 | Parcial: falta la prueba de usabilidad con tareas reales |
| 4. Catálogo y motor de cálculo | Catálogo con recetas y fotografías, motor de cálculo y comparación con la hoja del taller | E-012, E-013, E-020 | Verificado con casos de validación y datos ficticios |
| 5. Cotización, versión compartible e historial | Cotizar desde un ramo, tarjeta para la clienta, historial, edición en el lugar, envío y seguimiento | E-015, E-022, E-030, E-032, E-057 | Parcial: la cotización por presupuesto y el ramo especial quedan como «Muy pronto» |
| 6. Pedidos, pagos, agenda y avisos | Conversión en pedido, detalle, cobro, comprobante, agenda, fechas especiales, apartar, venta en tienda y contacto de quien recibe | E-017, E-023, E-024, E-033, E-048, E-050, E-067 | Parcial: la conversión, los pagos y la agenda de hoy y mañana se verificaron en pruebas; faltan los avisos de las demás reglas de compra y la agenda de la semana, y los olvidos se miden en el piloto |
| 7. Trabajo sin conexión, sincronización y cifrado | Prototipos con dos dispositivos, base local cifrada, cola de sincronización, respaldo cifrado, retención de datos personales y límites del servidor | E-006, E-009, E-017, E-038, E-041, E-054 | Parcial: verificado en pruebas con datos ficticios; faltan dos recorridos manuales en los equipos de prueba (Tabla 5.2) y el ensayo con el despliegue y los dispositivos de MACA |
| 8. Medición del tiempo de cotización | Protocolo por formulario y línea base con la hoja de cálculo | D-050, D-052; capítulo VI | No cumplido: el cronometraje se canceló (D-052) y no hubo tanda con el sistema; la línea base son dos tiempos que informó una florista |
| 9. Despliegue, capacitación y manuales | Entorno de pruebas, cadena de publicación, guía de respaldo y restauración y prueba de punta a punta en QA | E-017, E-038, E-065; PR #279 | Pendiente: despliegue en las cuentas de MACA, capacitación, manuales y acta de entrega |

*Nota.* Elaboración propia a partir de las evidencias del repositorio del proyecto.
