# Evidencia de la residencia

Este directorio contendrá una nota Markdown por cambio o hito relevante. La nomenclatura recomendada es `E-<número>-<slug>.md`.

No se guardan aquí capturas con datos de clientes, costos, teléfonos, recetas completas ni archivos originales de MACA. Cuando una evidencia dependa de un insumo privado, se describe la fuente de forma sanitizada y se registra dónde se resguarda fuera de Git.

## Evidencias disponibles

- [E-001 — fuente de verdad y conciliación del Project](E-001-source-of-truth-and-project-reconciliation.md)
- [E-002 — revisión adversarial de la fuente de verdad](E-002-adversarial-review-source-of-truth.md)
- [E-003 — discovery técnico](E-003-technical-discovery.md)
- [E-004 — spike Expo universal](E-004-expo-universal-sync-spike.md)
- [E-005 — guías vigentes y revisión documental pre-archive](E-005-residency-guides-and-prearchive-review.md)
- [E-006 — validación física del spike Expo universal](E-006-physical-expo-platform-validation.md) — flujo aprobado en Expo Go Android/iPhone y Chrome/Safari móviles; el build exacto de Expo Go/Chrome no fue registrado y queda como deuda menor de reproducibilidad.
- [E-007 — proceso real de MACA incorporado como evidencia y decisiones](E-007-maca-process-reconciliation.md) — hallazgos sanitizados del material de septiembre de 2026, decisiones D-012 a D-026, protección de fuentes privadas y entregables UX.
- [E-008 — sanitización de la receta del README histórico](E-008-historical-recipe-sanitization.md) — sustitución de un ejemplo con la receta real de un modelo por una descripción genérica, con verificación por barrido privado (D-031).
- [E-009 — micro-spikes de la arquitectura de producción](E-009-production-architecture-spikes.md) — evidencia del ADR #88: servidor y simulador de convergencia, despliegue remoto, web sin conexión y build de Android con SQLCipher, con sus hallazgos y los gates que no se ejecutaron.
- [E-010 — constructor 1.0.0 y evidencia de perfiles por change](E-010-constructor-upgrade-profile-evidence.md) — migración de perfiles de #103: pruebas en copias aisladas, transacción de actualización, rollback ensayado, Purpose de las specs, recibo de CI local y D-042.
- [E-011 — modelo de datos, criterios de aceptación y plan de cierre](E-011-data-model-and-closing-plan.md) — #32 y #36: diccionario de datos, 60 criterios por módulo, plan de cierre D-043 y revisión adversarial.
- [E-012 — base del producto y catálogo](E-012-product-base-and-catalog.md) — #40 a #43: código compartido, Worker y app Expo con el catálogo y su importación; pruebas, auditoría de dependencias, prueba en el navegador, modelo de amenazas y ensayo de respaldo.
- [E-013 — casos de validación del cálculo](E-013-calculation-validation-cases.md) — #24: el motor reproduce al centavo el costo y las referencias de cinco casos de MACA y corrige el caso de diagnóstico; los datos quedan en la carpeta privada.
- [E-014 — experiencia MACA](E-014-maca-experience.md) — #110 y #42: sistema de diseño de la dirección B, lenguaje de florería con prueba automática, catálogo con fotos y receta con − y +, con capturas junto a la referencia.

- [E-015 — cotizador desde un ramo](E-015-build-quoter.md) — #112: tarjeta, cotización local, sincronización entre dos cuentas ficticias y CPU en QA. Distingue las comprobaciones de API y el recorrido físico.
- [E-016 — cargar el catálogo completo](E-016-load-real-catalog.md) — #43: el paquete con ramos, recetas y fotos, su plan antes de cargar, la carga ficticia en QA y la llegada del catálogo real al Galaxy S21, solo con conteos (D-048).
- [E-017 — Pedidos](E-017-build-orders.md) — #123: conversión, pagos, agenda, avisos y comparaciones visuales del piloto.
- [E-018 — deuda de producto y gates de D-041](E-018-pay-product-debt.md) — #128: correcciones y resultados de QA.
- [E-019 — «Más» pasa a «Ajustes»](E-019-reorganize-app-settings.md) — #126: cinco pestañas, Ajustes, Preferencias, carga desde Catálogo y su [revisión adversarial](E-019-revision-adversarial.md).
- [E-020 — Precios y descuentos](E-020-prices-and-discounts.md) — #121: nombres por porcentaje real, calculadora G1, transición a v3 y pruebas en Edge y el S21.
- [E-021 — Clientes como personas](E-021-client-relationships.md) — #134-A: lista de personas, ficha aprobada, cifras de la relación y niveles.
- [E-022 — Editor de cotización](E-022-quote-editor-in-place.md) — #164: alternativa B, importes al centavo y recorrido en Edge.
- [E-023 — Detalle del pedido](E-023-order-detail-in-place.md) — #165: alternativa A, saldo, movimientos y acciones dentro del pedido.
- [E-025 — Filtros de listas en el título](E-025-list-title-filters.md) — #167: el título como filtro en historial (7 estados) y agenda (Hoy, Mañana, Próximos días, Cancelados) con búsqueda global.
- [E-032 — Inicio de Cotizar A y retiro de la barra de marca](E-032-quote-entry-without-brand-banner.md) — #171: Inicio A con fotos, retiro de `BrandBar` en Cotizar/Pedidos/Catálogo, 4 combinaciones `64/48 px`, «Pendientes» y «Ver todas».
- [E-029 — Carga desde Excel](E-029-protect-excel-import-source.md) — #179: conservación de fuente al cancelar, invalidación en reemplazo/lectura tardía, identidad nativa y recuperación «Corrige el archivo en Excel».
- [E-030 — Vista previa de cotización](E-030-quote-preview-share-next-to-card.md) — #172: «Compartir» junto a la tarjeta (variante A), seis estados, confirmación única y respaldo estable a «Compartir texto».
- [E-031 — Comprobante del pedido](E-031-order-receipt-fixed-share.md) — #173: variante B con pie fijo «Compartir», `AmountPanel plain`, casilla opcional de foto y respaldo estable a «Compartir texto».
- [E-028 — Mostrar el pedido real al recuperar un pago ya anotado](E-028-show-original-order-on-payment-recovery.md) — #178: identificación del pago canónico (`id_in_use`, `payment_id_in_use` y conciliación serializada), «Pago ya anotado» con «Ver el pedido» y verificación en Edge a 360 × 800 y 320 × 560.
- [E-026 — Ficha del ramo en el lugar](E-026-bouquet-sheet-in-place.md) — #168: receta y búsqueda en línea, conversión de unidad, tamaños en vivo y guardas de salida.
- [E-027 — Consistencia de precios por tamaño](E-027-keep-quote-size-price-consistent.md) — #180: paridad de cantidades y precios al cambiar tamaño dentro del cotizador.
- [E-034 — Catálogo B con pestañas y cuadrícula de fotos](E-034-catalog-tabs-grid.md) — #120: pestañas Ramos/Insumos, cuadrícula fotográfica unificada, desplazamiento independiente, «+» directo, Excel al pie y recorrido en Edge.
- [E-035 — Texto al 200 % sin palabras partidas](E-035-large-text-one-line.md) — #190: alternativa A, pestañas en una línea a 1.2×, modos de Cotizar y total apilados desde 150 %, precio y título de Catálogo hasta 1.5×, y recorridos de Edge al 200 % en 320 × 560 y 360 × 800.
- [E-036 — Confirmaciones de la casa y filas en lugar de cajas blancas](E-036-house-confirmations-and-rows.md) — #201: «1. C · 2. C · 3. B», la ventana de la casa para salir con cambios y borrar en la ficha del ramo, filas de 48 px en lugar de los Button secondary y danger, aviso warn como línea sin fondo, Tu cuenta sin tarjeta y con contorno (ronda 2, A) y contrato de diseño con dieciocho mutaciones.
- [E-037 — Avisos, secciones y estados de la casa](E-037-house-notices-cards-and-pills.md) — #204: «2 A · 3 A · 4 B», ventana de la casa en la ficha del insumo y en la conversión, avisos info, ok y error como línea sin fondo, las 5 tarjetas sobre el crema, el estado como palabra del renglón con la tarjeta de Catálogo B en «Desde un ramo» pie del pedido en filas de la casa (C de la ronda del pie) y contrato de diseño con veinticuatro mutaciones nuevas.
- [E-038 — Respaldo cifrado diario y ensayo de restauración](E-038-encrypted-backup-and-restore-drill.md) — #64: Workflow diario que cifra cada página de D1 con la llave pública de MACA, script de restauración con guarda y reaplicación de borrados, salida tras Time Travel y ensayo con dos dispositivos ficticios.
- [E-039 — Ola 1 del alma: cifras, fechas, margen, subrayado, nombres y el moño](E-039-app-soul-foundations.md) — #208: cifras que no quedan solas, una sola fecha, margen de 20, un solo subrayado de lo editable (también en nativo), «Armando» y «Empezar a armar», los arreglos A-14 a A-27 y el moño rediseñado, con recorridos de Edge antes y después.
- [E-040 — Sonidos de florería en la app](E-040-florist-sounds.md) — #116: siete tomas de foley real elegidas de oído, cinco logros que suenan junto a su vibración, «Sonidos» en Preferencias, silencio con el teléfono en silencio y en la web, y `expo-audio` sin permisos de micrófono ni segundo plano.
- [E-041 — Retención y anonimización de datos personales](E-041-retention-anonymization.md) — #97: retención diaria en el Workflow antes del respaldo, rechazo de datos personales sobre lo anonimizado, clienta anonimizada fuera de la lista y copias mensuales sin datos personales.
- [E-042 — Límites de la prueba en frío y del primer vistazo en el sitio del catálogo](E-042-design-test-limits.md) — #205: dos señales que se contradicen en «Cómo llegar» (dos rondas), veredictos que dependen de la acción esperada escrita y variación del modelo; resumen sin imágenes de la tanda 2 del sitio.
- [E-043 — Un solo sistema de diseño](E-043-consolidate-design-system.md) — #216: 08 como única fuente (tokens, diez reglas y patrones con alcance), 07 y 09 como historia, hook sin bloqueo, gate con «Revisión visual», auditoría de `designContract.test.ts` y ronda 1 de la Agenda.
- [E-044 — Un arnés que dice la verdad](E-044-audit-harness-and-context.md) — #218: instrucciones de 108 a 76 líneas, tres skills activas, «Empieza aquí», contexto de OpenSpec corregido, la verdad visual en 08 y un mapa de contexto con 12 contradicciones; los límites del constructor siguen en #224.
- [E-046 — Delegar en lugar de esperar](E-046-delegate-owner-approvals.md) — #227: la galería de variantes, la elección por delegación con su P-NN en el gate, «gana la mejor variante» en 08 y los permisos de push y fusión.
- [E-045 — Los flujos antes que las pantallas](E-045-map-app-flows.md) — #219: 19 flujos con sus toques, 35 acciones con su vuelta atrás, el contrato `flowContract.test.ts`, la skill `flow-design` y los 5 flujos que más cuestan.

- [E-033 — Fechas especiales y precio de promoción](E-033-special-dates-reminders.md) — #135: verificación local del aviso, la promoción preparada y la tarjeta del cliente.
- [E-024 — Convertir en pedido en una sola pantalla](E-024-order-conversion-single-screen.md) — #166: alternativa A y P1–P6, plegado en anticipo, saneamiento y venta en tienda en Edge.
- [E-048 — Detalle del pedido P-01 F′](E-048-order-detail-p01-archive.md) — #235: teclado, foco, avisos, comprobante y fecha de entrega al 200 % en Edge.
- [E-049 — Publicación de la landing](E-049-landing-publicada.md) — #230: despliegue, Range de audio, Lighthouse y pendientes de verificación.
- [E-050 — Apartar y Venta en tienda P-02 A](E-050-reserve-and-store-sale-p02-archive.md) — #238: fecha obligatoria, venta en una acción, recuperación de la venta interrumpida, revisiones adversariales y Minor aceptados.
- [E-051 — Precio P-03 A](E-051-price-flow-p03-archive.md) — #241: precios de la regla a la vista, «Quitar» en la línea con «Deshacer» en su lugar, precio elegido que sigue a la receta, revisión adversarial y Minor aceptados.
- [E-052 — Revisión adversarial del cierre de la tesis](E-052-thesis-closing-sections-review.md) — #243: 0 Blockers y 0 Majors tras corregir 2 Majors y 8 Minors; Q2 y las marcas pendientes quedan para Ignacio y la medición.
- [E-053 — Catálogo P-04 A](E-053-catalog-flow-p04-archive.md) — #245: carga desde Excel en una pantalla, lo nuevo marcado con «Deshacer», cotizar desde la ficha, revisión adversarial y Minor aceptados.
- [E-055 — Recorridos y spec de entrada a cotizar](E-055-quote-entry-checks-archive.md) — #249: siete recorridos de Edge al día, fecha de un pago pendiente con la forma de la casa, campos de la ficha de la clienta como fallo conocido de #250 y revisión adversarial.
- [E-054 — Endurecimiento tras la auditoría X-02](E-054-security-hardening.md) — #247: topes y límite de tasa del Worker, visor 3D propio, CSP sin CDN, paquete sin archivos internos, revisión adversarial y riesgo aceptado de la cuota diaria.
- [E-056 — Clientas P-05 B](E-056-clients-flow-p05-archive.md) — #250: buscar encuentra o crea, ficha solo con «Guardar clienta», ninguna ventana sobre el bloqueo, dos revisiones adversariales y Minor aceptados.
- [E-057 — Cotizar y Enviar P-06 A](E-057-quote-flow-p06-archive.md) — #253: «Enviar» y el siguiente paso en un solo botón, «Por responder» sin afirmar el envío, «No la mandé», rollback ensayado, tres revisiones adversariales y Minor aceptados.
- [E-059 — Ajustes P-07 «C en Ajustes»](E-059-settings-undo-p07-archive.md) — #256: «Deshacer» en las acciones que borraban y sin «Restaurar fechas de México», precios y reglas que nunca se borran, tope en todos los títulos, fechas en una sola clave que se rescata si se daña, y cuatro revisiones adversariales.
- [E-060 — Landing: vista previa al compartir, 404 y datos para Google, L-02](E-060-landing-share-seo-l02-archive.md) — #259: imagen opaca de 1200 × 630, 404 en cualquier ruta, lo esencial sin JavaScript, pausa de la franja, JSON-LD sin horario, dos revisiones adversariales y pendientes de direcciones propias y horario.
- [E-066 — Cambiar de pestaña sin perder lo escrito en Catálogo](E-066-tab-change-guard-archive.md) — #264: la ficha del insumo y la carga desde Excel preguntan como el ramo al tocar otra pestaña, «‹ Catálogo» en la carga también, nota [Local] de P-04 y revisión adversarial.
- [E-061 — Corte adversarial de la tesis y su revisión](E-061-thesis-final-cut-review.md) — #258: dos revisiones independientes, 0 Majors abiertos, capítulos coherentes entre sí y 19 marcas pendientes que esperan la medición, a Ignacio y a MACA.
- [E-062 — Tesis sin cronometraje y agradecimientos](E-062-thesis-without-timing.md) — #266: el cronometraje se canceló (D-052), la línea base queda como la respuesta de una florista, la hipótesis sin contrastar y la capacitación pendiente.
- [E-067 — Teléfono de quien recibe y costo de envío, P-12 A](E-067-order-recipient-contact-p12-archive.md) — #260: «Llamar» y «Escribir» en «Datos del envío», el número en su propia línea que no se parte con letra grande, costo de envío, rollback ensayado y revisión adversarial.
- [E-065 — App web más ligera: fuentes, sondeo y arranque](E-065-web-fonts-qa.md) — #233 y #231: seis WOFF2 latinas sin conexión y sin 307 en QA, paquete web 15 % menor, sondeo de 12 s sin redibujar y recordatorios al cambiar el día; en Edge la app queda lista en 3.6 s en vez de 5.1 s; el redibujo sin novedades queda pendiente.

La primera evidencia del cambio de preparación #79 se añadirá antes de su cierre, junto con el resultado de los gates SDD, la conciliación del Project y el PR correspondiente.
