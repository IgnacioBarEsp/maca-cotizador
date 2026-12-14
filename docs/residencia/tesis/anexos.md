# ANEXOS

Los anexos reúnen los rubros 17 y 18 del Anexo XXVIII (Tecnológico Nacional de México, 2015, p. 217). El rubro 17 pide la carta de autorización de la empresa para la titulación y los demás anexos que sean necesarios; el rubro 18, los registros de productos. El Anexo A es el [glosario](glosario.md) del proyecto. El rubro 13, actividades sociales realizadas en la empresa, aplica solo cuando las hubo; durante la residencia no se realizaron actividades sociales en MACA, por lo que el reporte no incluye ese apartado.

<!-- THESIS-GLOSARIO -->

## Anexo B. Manual de usuario

El manual de usuario forma parte de la entrega del sistema (objetivo específico 9). Su criterio de aceptación exige que cubra cada módulo con capturas de datos ficticios (CA-ENT-02). El manual técnico, que corresponde al mismo objetivo, debe permitir que una persona que no participó en el desarrollo despliegue, respalde y restaure el sistema con las cuentas de MACA (CA-ENT-03).

Al 14 de diciembre de 2026 existen los documentos siguientes. Este anexo los sintetiza y remite a ellos; no los reproduce.

- **[Borrador del manual de usuario](../manual/borrador-manual-usuario.md)** (#68). Está ordenado por tarea, siguiendo el mapa de flujos del proyecto (E-045): antes de empezar, Cotizar, Pedidos, Clientes, Catálogo, Ajustes y qué hacer si algo sale mal. Los nombres de botones y pantallas se copiaron del código, las capturas se tomaron en Edge a 360 px con datos ficticios y todos los nombres, folios y precios son inventados. El 14 de diciembre se actualizó con las cuentas con rol, Personas y la importación de archivos .xlsx; quedan tres puntos marcados para comprobar en el teléfono o con MACA ([PR #305](https://github.com/IgnacioBarEsp/maca-cotizador/pull/305)).
- **[Manual técnico](../manual/manual-tecnico.md)** (#69), borrador de traspaso del 14 de diciembre de 2026. Resume en una página la arquitectura (aplicación Expo con almacenamiento cifrado, Worker de Cloudflare con D1 y KV, Firebase Auth y el sitio público) y describe la estructura del repositorio, el arranque y las pruebas locales, la configuración, el despliegue y el APK, el respaldo y la restauración, el traspaso de cuentas, el flujo de desarrollo guiado por especificaciones y los problemas comunes. Nombra los secretos solo por su nombre.
- **Guías de operación** del proyecto, a las que remite el manual técnico: [respaldo y restauración](../guia/06%20RESPALDO%20Y%20RESTAURACION.md) (E-038), [producción y traspaso](../guia/07%20PRODUCCION%20Y%20TRASPASO.md) (E-069), [traspaso a cuentas de MACA](../guia/08%20TRASPASO%20A%20CUENTAS%20DE%20MACA.md), [capacitación](../guia/09%20CAPACITACION.md), un guion de 60 minutos con datos ficticios que remite a cada sección del manual de usuario, el [guion de pruebas en el Galaxy S21](../guia/10%20GUION%20S21.md) (#254) y el [protocolo de usabilidad con las floristas](../guia/11%20PROTOCOLO%20DE%20USABILIDAD.md) (#63, CA-CAP-02), que registra por tarea si cada florista la logró sola, con ayuda o no, sin tomar tiempos (D-052).
- **La ayuda dentro de la aplicación**, accesible desde Ajustes. Su rediseño con preguntas frecuentes y contacto se eligió el 14 de diciembre (P-24) y aún no se programa.

Ninguno de estos documentos se ha entregado a MACA ni se ha probado con una persona que no participó en el desarrollo, como piden CA-ENT-02 y CA-ENT-03.

[pendiente: manual de usuario entregado a MACA con la capacitación; se anexa la versión entregada]

## Anexo C. Carta de autorización de la empresa

Carta de MACA D'tallitos Florales que autoriza el uso del proyecto y de su información, en los términos de este reporte, para la titulación del residente. El reporte describe a las personas de la empresa por su rol y no publica precios, recetas ni datos de clientas.

[pendiente: carta firmada por la titular de MACA; se anexa el escaneo]

## Anexo D. Registros de productos

Al cierre de la residencia no consta ningún registro de productos derivado del proyecto: no hay solicitud de patente, registro de derechos de autor ni contrato de compraventa del sistema. El código se conserva en un repositorio privado sin licencia de uso publicada. El convenio de residencia entre el instituto y la empresa no contiene una cláusula sobre la propiedad intelectual del sistema, y este reporte no define su titularidad.

## Anexo E. Relación de objetivos, actividades y evidencias

La Tabla E.1 relaciona cada objetivo específico del capítulo I con las actividades que lo atendieron y con la evidencia que respalda su resultado. El estado distingue lo verificado de lo que depende de actividades con MACA. El objetivo 8 se marca como no cumplido.

**Tabla E.1**

*Objetivos específicos, actividades, evidencias y estado al 14 de diciembre de 2026*

| Objetivo | Actividades principales | Evidencia | Estado |
|---|---|---|---|
| 1. Documentar el proceso actual | Revisión de audios, videos, la hoja de cálculo, un formulario y mensajes con MACA; reconciliación del proceso sin datos privados | E-007; capítulo II | Verificado |
| 2. Requisitos, arquitectura, datos y criterios | Historias de usuario, prototipos técnicos, decisión de arquitectura, modelo de datos y criterios de aceptación | E-009, E-011; ADR-001 | Verificado |
| 3. Interfaz para el teléfono y usabilidad | Dirección visual, protocolo de diseño, rediseños con alternativas registradas, mapa de flujos y conteo de toques | E-014, E-026, E-034 a E-036, E-045, E-048, E-050, E-051, E-053, E-056, E-057, E-059, E-066, E-067, E-071 a E-077; galería P-01 a P-28 | Parcial: falta la prueba de usabilidad con tareas reales; P-24 a P-26 y P-28 tienen diseño elegido sin programar; P-27 se programó el 14 de diciembre (PR #322) |
| 4. Catálogo y motor de cálculo | Catálogo con recetas y fotografías, motor de cálculo y comparación con la hoja del taller | E-012, E-013, E-020 | Verificado con casos de validación y datos ficticios |
| 5. Cotización, versión compartible e historial | Cotizar desde un ramo, por presupuesto y como ramo especial; tarjeta para la clienta, historial, edición en el lugar, envío y seguimiento | E-015, E-022, E-030, E-032, E-057, E-073, E-074 | Cumplido en pruebas; revisión de diseño pendiente (E-073: capturas y revisión adversarial; E-074: re-revisión, mitad de diseño en Edge y capturas) y falta el Galaxy S21 |
| 6. Pedidos, pagos, agenda y avisos | Conversión en pedido, detalle, cobro, comprobante con desglose del envío, agenda, fechas especiales, apartar, venta en tienda, contacto de quien recibe, turnos, días sin envío y zonas | E-017, E-023, E-024, E-033, E-048, E-050, E-067, E-071, E-072 | Parcial: la conversión, los pagos y la agenda de hoy y mañana se verificaron en pruebas; faltan los avisos de las demás reglas de compra y la agenda de la semana, y los olvidos se miden en el piloto |
| 7. Trabajo sin conexión, sincronización y cifrado | Prototipos con dos dispositivos, base local cifrada, cola de sincronización, respaldo cifrado, retención de datos personales, límites del servidor, cambio de cuenta, cuentas con rol y auditoría de seguridad | E-006, E-009, E-017, E-038, E-041, E-054, E-064, E-070, E-075, E-076, E-079; #232 en curso (PR #299, #300, #301 y #319) | Parcial: verificado en pruebas con datos ficticios; faltan dos recorridos manuales en los equipos de prueba (Tabla 5.2), el ensayo con el despliegue y los dispositivos de MACA, y reevaluar los avisos de dependencias de herramientas de desarrollo que quedan |
| 8. Medición del tiempo de cotización | Protocolo por formulario y línea base con la hoja de cálculo | D-050, D-052; capítulo VI | No cumplido: el cronometraje se canceló (D-052) y no hubo tanda con el sistema; la línea base son dos tiempos que informó una florista y la hipótesis queda sin contrastar |
| 9. Despliegue, capacitación y manuales | Entorno de pruebas, cadena de publicación, prueba de punta a punta en QA, flujos de producción sin desplegar, guías 06 a 11, manual técnico y borrador del manual de usuario | E-017, E-038, E-065, E-069; PR #279, #302 y #305 | Pendiente: despliegue en las cuentas de MACA, capacitación, entrega del manual y acta de entrega |

*Nota.* Elaboración propia a partir de las evidencias del repositorio del proyecto.
