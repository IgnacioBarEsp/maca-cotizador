# Residencia MACA — contexto del producto

## Empieza aquí

**Decisión del 21 de diciembre de 2026.** El HTML final v1.18 es la referencia visual y de comportamiento de la Web, elegida por Ignacio; manda sobre lo desplegado, v1.17, las guías y las alternativas en alcance WEB, y D-046 queda sustituida para WEB (D-064). El HTML v1.17 queda como línea base y las piezas en tránsito no son canon nuevo; el alcance y los recados resumidos en [#596](https://github.com/IgnacioBarEsp/maca-cotizador/issues/596) viven en [08](ux/08-protocolo-de-diseno.md) y la [galería P-134](ux/11-galeria.md). Las [diferencias y opciones aplazadas](descartadas.md) se revisarán después del prototipo. [Evidencia de compras y recetas](evidence/E-176-presentaciones.md). El [ensayo de carga por origen](evidence/E-177-carga-recuperable.md) es interno. [Consulta de Android](evidence/E-451-descarga-android.md) y [permiso de consulta web](evidence/E-452-consulta-web.md). [Actualización sin conexión](evidence/E-455-politica-sin-conexion.md). [Acción Android en laboratorio](evidence/E-457-accion-android.md). [Bienvenida en laboratorio](evidence/E-459-bienvenida.md). [Formularios en laboratorio](evidence/E-461-formularios.md). [Entrada conectada](evidence/E-463-entrada-conectada.md). [Caché de compilación](evidence/E-465-cache-taller.md). [Medios de Bienvenida](evidence/E-467-medios-bienvenida.md). [Recorridos en Edge](evidence/E-469-laboratorio-edge.md). [Menú Más](evidence/E-471-menu-mas.md). [Navegación](evidence/E-472-navegacion.md). [Flor y tamaño](evidence/E-474-flor-tamano.md). [Inicio de Cotizar](evidence/E-476-inicio-cotizar.md). [Presupuesto por tamaño](evidence/E-478-presupuesto.md). [Panel Por presupuesto](evidence/E-479-panel-presupuesto.md). [Precio automático](evidence/E-482-precio-automatico.md). [Cantidades de la receta](evidence/E-484-cantidades-receta.md). [Editor de cotización](evidence/E-486-editor-cotizacion.md). [Dos opciones de cotización](evidence/E-488-dos-opciones.md). [Editor y catálogo](evidence/E-490-editor-catalogo.md). [Recuperación de opciones](evidence/E-492-guardar-opciones.md). [Motivo opcional](evidence/E-494-motivo-opcional.md). [Catálogo del taller](evidence/E-496-catalogo-del-taller.md). [Borrador protegido](evidence/E-498-borrador-protegido.md). [Selección de insumos](evidence/E-500-insumos-receta.md). [Flores e insumos](evidence/E-502-selector-flores.md). [Segundo ramo](evidence/E-504-segundo-ramo.md). [Recorrido de Cotizar](evidence/E-506-recorrido-cotizar.md). [Detalles de Cotizar](evidence/E-508-detalles-cotizar.md). [Guardado del recorrido](evidence/E-510-guardar-recorrido.md). [Mis cotizaciones](evidence/E-512-retomar-cotizaciones.md). [Descuentos explícitos](evidence/E-514-descuento-explicito.md). [Ventana Descuento](evidence/E-516-ventana-descuento.md) [Cotizar en web](evidence/E-520-cotizar-web.md) [Fotos por opción](evidence/E-518-fotos-por-opcion.md) [Foto del ramo](evidence/E-522-foto-privada-web.md) [Compartir cotización](evidence/E-524-compartir-cotizacion-web.md) [Respuesta del cliente](evidence/E-527-respuesta-web.md) [Apartar el pedido](evidence/E-529-apartar-web.md) [Agenda y pedidos](evidence/E-531-agenda-pedidos-web.md) [Clientes y cotizaciones](evidence/E-533-clientes-web.md) [Flores e insumos](evidence/E-535-insumos-web.md) [Pegar desde Excel](evidence/E-537-excel-web.md) [Administrar ramos](evidence/E-539-ramos-web.md) [Compras](evidence/E-541-compras-web.md) [Ventas](evidence/E-543-ventas-web.md) [Ramos y detalles](evidence/E-545-ramos-detalles-web.md) [Fechas y promociones](evidence/E-547-fechas-promociones-web.md) [Preferencias](evidence/E-548-preferencias-web.md) [Guardados estables](evidence/E-574-guardados-estables-web.md) [Preguntas de Fechas](evidence/E-572-fechas-preguntas-web.md) [Reglas y precios](evidence/E-549-reglas-precios-web.md) [Pagos por revisar](evidence/E-550-revisar-pagos-web.md) [Apartar desde el borrador](evidence/E-597-apartar-desde-borrador.md) [Verificación final de la web v1.17](evidence/E-verificacion-final-web-v117.md) [Ajustes y Personas](evidence/E-557-ajustes-personas-web.md) [Mi página](evidence/E-565-mi-pagina-web.md) y [Reunir y separar fichas](evidence/E-629-reunir-separar-fichas-v117.md).

Estado al 21 de diciembre de 2026:
- la residencia terminó: la tesis y los documentos del ITESZ están entregados;
- la [página](https://maca-floreria.pages.dev/) y la app del taller están en producción;
- la app pasa al diseño v1.18 por partes, un PR por grupo de pantallas;
- los issues, el tablero, las ramas y los worktrees se depuraron el 21 de diciembre: lo cerrado conserva su motivo en un comentario.

Lee primero, en este orden:

1. Este archivo y el [tablero del proyecto](https://github.com/users/IgnacioBarEsp/projects/2), que dice qué está en curso.
2. [El mapa de contexto](../engineering/MAPA_DE_CONTEXTO.md): qué carga un agente, quién es su dueño y qué gana ante una contradicción.
3. [El sistema de diseño](ux/08-protocolo-de-diseno.md), antes de cualquier cambio visible, y [los flujos de la app](ux/10-flujos.md) y [la galería de variantes](ux/11-galeria.md), antes de una pantalla.
4. Las specs activas de `openspec/specs/` que toque tu change.

Lo que sigue:
- **App, diseño v1.18:** [#596](https://github.com/IgnacioBarEsp/maca-cotizador/issues/596) fija el canon; siguen [#651](https://github.com/IgnacioBarEsp/maca-cotizador/issues/651), [#653](https://github.com/IgnacioBarEsp/maca-cotizador/issues/653), [#655](https://github.com/IgnacioBarEsp/maca-cotizador/issues/655), [#656](https://github.com/IgnacioBarEsp/maca-cotizador/issues/656) y [#657](https://github.com/IgnacioBarEsp/maca-cotizador/issues/657).
- **Página:** [#663](https://github.com/IgnacioBarEsp/maca-cotizador/issues/663).
- **Después de publicar v1.18:** la prueba de las floristas y los resultados de la tesis ([#66](https://github.com/IgnacioBarEsp/maca-cotizador/issues/66)), «Mi página» conectada con la página pública ([#118](https://github.com/IgnacioBarEsp/maca-cotizador/issues/118)) y la conciliación de cuentas y datos de prueba ([#551](https://github.com/IgnacioBarEsp/maca-cotizador/issues/551)).

El tablero dice cuál está en curso. #127 y #144 son historia. Si algo choca con este archivo, gana este.

## Qué es este directorio

Este directorio es la fuente de verdad legible para personas y asistentes de IA sobre la residencia de MACA D'tallitos. Complementa el tablero de GitHub; no reemplaza el código, las especificaciones activas ni la evidencia verificable.

Actualizado: **21 de diciembre de 2026**. Alcance oficial: 14 de julio a 18 de diciembre de 2026, con **500 horas oficiales estimadas**. La residencia ya se entregó.

## Índice completo

1. [Contexto y fuentes](00-context-and-sources.md): problema, alcance y cómo tratar los insumos de la florería.
2. [Promesas del producto](01-promise-registry.md): qué se entregará y qué sigue siendo una posibilidad condicionada.
3. [Requisitos de trabajo](02-requirements.md): comportamiento esperado sin adelantar tecnología.
4. [Decisiones vigentes](03-decisions.md): acuerdos tomados y decisiones técnicas todavía pendientes.
5. [Historia verificable](04-history.md): hechos ya ocurridos, sin confundirlos con funcionalidades terminadas.
6. [Backlog y horas](05-backlog-and-hours.md): 500 horas oficiales contadas una sola vez.
7. [Sistema de evidencia para el reporte](06-report-evidence-system.md) y la carpeta [evidence](evidence/README.md).
8. [Discovery técnico](07-technical-discovery.md): alternativas, resultado del spike y gates antes de seleccionar arquitectura.
9. [E-004 — spike Expo universal](evidence/E-004-expo-universal-sync-spike.md): evidencia web y protocolo base para dispositivos físicos.
10. [E-006 — validación física del spike Expo](evidence/E-006-physical-expo-platform-validation.md): recorrido aprobado en cuatro superficies físicas; la falta del build exacto de Expo Go/Chrome es una deuda menor de reproducibilidad.
11. [E-007 — proceso real de MACA](evidence/E-007-maca-process-reconciliation.md): hallazgos sanitizados del proceso de cotización y pedido, precios, políticas, el mapa de decisiones D-012 a D-030 y la resolución de preguntas sin MACA.
12. [E-008 — sanitización de la receta del README histórico](evidence/E-008-historical-recipe-sanitization.md): primera aplicación de D-031, sin reproducir valores privados.
13. [Experiencia de usuario](ux/README.md): entregables basados en evidencia.
    - [Protopersonas](ux/01-protopersonas.md), incluidos los clientes de la florería.
    - [Mapas de empatía](ux/02-mapas-de-empatia.md).
    - [Journeys](ux/03-journeys.md).
    - [Historias de usuario](ux/04-historias-de-usuario.md).
    - [Plan de experiencia](ux/05-plan-de-experiencia-maca.md): dirección B, calidad de experiencia y guion de la sesión del cotizador (D-045 a D-047).
    - [Sistema de diseño](ux/08-protocolo-de-diseno.md): la única fuente para diseñar algo visible de la app (#216). El [contrato visual](ux/07-contrato-visual.md) es historia.
14. [ADR-001 — arquitectura universal de producción](08-architecture-decision.md): decisión aprobada el 3 de octubre de 2026 sobre plataforma, datos locales, servidor, identidad, sincronización, respaldos y costos, con sus gates pendientes.
15. [Ruta de escalamiento](09-scaling-path.md): cuándo y cómo pagar, con disparadores medibles y aprobación de MACA.
16. [E-009 — micro-spikes de la arquitectura](evidence/E-009-production-architecture-spikes.md): pruebas locales, remotas y en dispositivos que respaldan el ADR.
17. [E-010 — constructor 1.0.0 y evidencia de perfiles por change](evidence/E-010-constructor-upgrade-profile-evidence.md): la migración de perfiles de D-038 y D-042, con sus transacciones, el ensayo de rollback y sus validaciones.
18. [Modelo y diccionario de datos](10-data-model.md): entidades, campos, sincronización, estados y retención del producto (D-044).
19. [Criterios de aceptación por módulo](11-acceptance-criteria.md) y [mapa de cobertura](12-acceptance-coverage.md), con las referencias de prueba y los escenarios de OpenSpec que siguen sin cobertura.
20. [E-011 — modelo de datos y plan de cierre](evidence/E-011-data-model-and-closing-plan.md): retoma del 13 de noviembre, decisiones D-043 y D-044, y su revisión adversarial.
21. [E-012 — base del producto y catálogo](evidence/E-012-product-base-and-catalog.md): primer código de producto (`product/`), pruebas, auditoría de dependencias, modelo de amenazas y ensayo de respaldo.
22. [E-013 — casos de validación del cálculo](evidence/E-013-calculation-validation-cases.md): cinco casos al centavo y un caso de diagnóstico (#24, D-030), con los datos en la carpeta privada.
23. [Tesis de residencia](tesis/README.md): el reporte final (Anexo XXVIII) redactado como tesis, capítulo por capítulo, con fuentes verificadas. Incluye el [capítulo I](tesis/capitulo-1-generalidades.md) y el [capítulo V](tesis/capitulo-5-desarrollo.md), archivado tras su revisión. También reúne la [introducción general](tesis/introduccion-general.md), las [competencias](tesis/competencias.md) y el [glosario](tesis/glosario.md).
24. [E-014 — experiencia MACA](evidence/E-014-maca-experience.md): sistema de diseño de la dirección B, catálogo con fotos y receta con − y +, con las capturas junto a la referencia (D-045, D-046).
25. [E-015 — cotizador desde un ramo](evidence/E-015-build-quoter.md) reúne los resultados de #112, incluida la API desplegada con dos cuentas ficticias, la CPU del Worker, el recorrido en el Galaxy S21 y la verdad visual contra la dirección B. La sesión con las floristas sigue en el plan de experiencia.
26. [E-016 — cargar el catálogo completo](evidence/E-016-load-real-catalog.md) registra la carga del catálogo de MACA en un solo archivo (#43): el plan antes de cargar, la prueba con un paquete ficticio y la llegada del catálogo real al Galaxy S21, solo con conteos.
27. [E-017 — Pedidos](evidence/E-017-build-orders.md) reúne las pruebas locales y las comparaciones con la tarjeta del cliente y la landing de #123.
28. [E-018 — deuda de producto y gates de D-041](evidence/E-018-pay-product-debt.md) reúne la revisión del alcance, las pruebas de interfaz y la evidencia de QA del #128.
29. [E-019 — «Más» pasa a «Ajustes»](evidence/E-019-reorganize-app-settings.md) reúne la barra de cinco pestañas, Ajustes, Preferencias y la carga desde Catálogo de #126, con las capturas del S21 y de Edge frente al prototipo v4 y la [revisión adversarial](evidence/E-019-revision-adversarial.md).
30. [E-020 — Precios y descuentos](evidence/E-020-prices-and-discounts.md) registra cálculo, transición a v3, comparación para la tesis y verificación de #121. Incluye la [nota de versión](nota-version-121.md).
31. [E-021 — Clientes como personas](evidence/E-021-client-relationships.md) registra la lista de personas, la ficha aprobada, las cifras de la relación y los niveles de 134-A.
32. [E-022 — Editor de cotización](evidence/E-022-quote-editor-in-place.md) registra la comparación al centavo y la revisión de la alternativa B.
33. [E-023 — Detalle del pedido](evidence/E-023-order-detail-in-place.md) registra el inventario de acciones y el recorrido de la alternativa A en Edge.
34. [E-025 — Filtros de listas en el título](evidence/E-025-list-title-filters.md) registra la alternativa A del historial y la agenda, la búsqueda global y el rendimiento a 500 registros.
35. [E-032 — Inicio de Cotizar A y retiro de la barra de marca](evidence/E-032-quote-entry-without-brand-banner.md) registra Inicio A sin `BrandBar`, el tamaño por disponibilidad (`64 px` / `48 px`), «Pendientes» con conteo, «Ver todas» y la continuidad de avisos en Ajustes.
36. [E-029 — Carga desde Excel](evidence/E-029-protect-excel-import-source.md) protege la fuente vigente frente a cancelaciones, fallos y lecturas tardías y presenta la pantalla «Corrige el archivo en Excel» (#179).
37. [E-030 — Vista previa de cotización](evidence/E-030-quote-preview-share-next-to-card.md) ubica «Compartir» en contorno junto a la tarjeta con lista plana, foco seguro y los seis estados (#172).
38. [E-031 — Comprobante del pedido](evidence/E-031-order-receipt-fixed-share.md) ancla «Compartir» en pie fijo sobre `AmountPanel plain`, oculta el rótulo del folio y protege la casilla opcional de foto (#173).
39. [E-028 — Recuperar un pago ya anotado](evidence/E-028-show-original-order-on-payment-recovery.md) registra «Pago ya anotado», la conciliación serializada, el envío de `related` en `payment_id_in_use` y las capturas de 360 × 800 y 320 × 560.
40. [E-026 — Ficha del ramo en el lugar](evidence/E-026-bouquet-sheet-in-place.md) documenta el rediseño de la ficha del ramo, receta con búsqueda en línea, tamaños y pruebas de #168.
41. [E-027 — Consistencia de precios por tamaño](evidence/E-027-keep-quote-size-price-consistent.md) documenta la paridad racional hasta siete decimales al abrir o cambiar de tamaño en el cotizador (#180).
42. [E-033 — Fechas especiales y precio de promoción](evidence/E-033-special-dates-reminders.md) registra las pruebas del aviso editable y la tarjeta de promoción.
43. [E-024 — Convertir en pedido](evidence/E-024-order-conversion-single-screen.md) registra la pantalla única de conversión y venta en tienda, el plegado en anticipo, el saneamiento y la revisión adversarial.
44. [E-048 — Detalle del pedido P-01 F′](evidence/E-048-order-detail-p01-archive.md) registra el recorrido accesible en Edge, la fecha de entrega ampliada y la recuperación del recorrido de conversión.

## Guías para Ignacio

Los seis nombres de la carpeta anterior se conservan como vistas breves y vigentes. Cada una enlaza la fuente canónica que gobierna sus afirmaciones:

1. [00 EMPIEZA AQUI](<guia/00 EMPIEZA AQUI.md>)
2. [01 PLAN DEL PROYECTO](<guia/01 PLAN DEL PROYECTO.md>)
3. [02 PREGUNTAS PARA MACA](<guia/02 PREGUNTAS PARA MACA.md>)
4. [03 PLAN DE ACCION](<guia/03 PLAN DE ACCION.md>)
5. [04 REGISTRO DE ACTUALIZACIONES](<guia/04 REGISTRO DE ACTUALIZACIONES.md>)
6. [05 AUDITORIA DE ALCANCE Y TITULACION](<guia/05 AUDITORIA DE ALCANCE Y TITULACION.md>)

La guía [06 RESPALDO Y RESTAURACION](<guia/06 RESPALDO Y RESTAURACION.md>) es nueva (#64): es el runbook del respaldo cifrado, la restauración y los accesos que se entregan a MACA.

Los homónimos de la carpeta anterior del escritorio son antecedentes del 24 de agosto. Hoy se conservan en la carpeta privada del repositorio, que Git ignora. El flujo SDD revisa estas versiones del repositorio antes de cada archivo mediante `residency-state-review.json`.

## Regla simple de alcance

- Todo lo interno presentado en el deck final es una **promesa real**: catálogo, recetas, cotizador, cotizaciones, pedidos, seguimiento, registro de pagos, resumen de materiales y reportes de temporada. Desde el 29 de septiembre de 2026 también lo son el precio con referencias y precio final humano, la ficha mínima de cliente, la agenda con avisos, el folio con comprobante, los pedidos de canal externo, las reglas configurables, la imagen de referencia y la protección de datos ([promesas](01-promise-registry.md)).
- El catálogo público fue una posibilidad condicionada. La landing ya permite explorar los ramos y preparar una solicitud por WhatsApp. El pase final, el permiso escrito y la publicación se siguen en #142. El enlace público de seguimiento del pedido sigue condicionado. [Estado y fuentes](01-promise-registry.md#alcance-público).
- No se manejan etiquetas intermedias como “demostrativo”, “por validar” o “comprometido” para maquillar el alcance. Si aparece una duda, se registra como decisión pendiente con su pregunta concreta.

## Privacidad y límites

Las recetas, costos, fotografías, contactos, audios y archivos originales permanecen fuera de Git. Viven en carpetas privadas del repositorio que Git ignora, y el validador de residencia lo comprueba (D-026). Aquí se conserva únicamente una descripción sanitizada de su estructura, procedencia y uso autorizado. No se incluye información de clientes ni secretos en issues, commits, PRs o evidencia pública.

## Cómo se trabaja

Cada cambio relevante sigue el flujo SDD del repositorio: issue → preparación → propuesta OpenSpec → implementación → pruebas y revisión adversarial → revisión de las seis guías → archivo/sincronización → PR/CI → cierre. La arquitectura de producción está en el [ADR-001](08-architecture-decision.md), aprobado por Ignacio el 3 de octubre de 2026 (#88).

La [auditoría del flujo del 14 de diciembre de 2026](../engineering/auditoria-flujo/README.md) compara este método con la industria, mide su costo en CI y tokens, y deja las mejoras pendientes con su clase.
