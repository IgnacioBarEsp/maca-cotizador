# TLDR

Portar F25 «Pagos por revisar» y F26 «Consulta de folio pública» a la Web del taller v1.18 (#655) con el HTML final v1.18 elegido por Ignacio (P-134, D-064): libro de caja verde con clip y vacío de recibo sellado «Todo cuadra», y consulta pública con canon de folio de la landing y la línea base funcional de v1.17. Reutiliza pagos append-only, permisos, reversa, corrección de fecha, idempotencia, enlace con código en fragmento, backend público de solo lectura, vista previa local y foto solo con opt-in activo y fuente permitida; no agrega endpoints, tablas, campos ni migraciones. Conserva autorización, expiración, límites y la proyección pública mínima sin dinero, domicilio ni datos internos. Coordina las costuras con #648 (pedidos, detalle y cobros) y #651 (Más, Ajustes, tema y avisos), usa solo fixtures ficticios y queda lista para implementar tras la revisión de la spec.

# Propuesta: portar Pagos por revisar y consulta pública de folio al taller v1.18

## Why

El HTML final v1.18 es la referencia visual y de comportamiento de la Web del taller (D-064, P-134) y manda sobre la línea base v1.17. «Pagos por revisar» y la consulta pública del folio todavía conservan la presentación de v1.17; esta fase porta ambas superficies al canon sin reescribir los contratos que ya protegen el dinero, las sesiones, la autorización, la privacidad y la caducidad. Issue: [#655](https://github.com/IgnacioBarEsp/maca-cotizador/issues/655).

## What Changes

- Portar «Pagos por revisar» a v1.18: libro de caja verde con su clip, vacío con recibo sellado «Todo cuadra», texto de qué aparecerá aquí y `Volver`; conservar la lista de pagos marcados, el motivo y el acuse junto al importe, y la hoja de revisión con confirmar, anular y corregir fecha.
- Reutilizar el dominio y el Worker actuales de pagos: `paymentChecks117`, pagos append-only, reversa por anulación, reemplazo por fecha corregida, permisos de `pedidos`, validaciones del servidor, marcas de idempotencia y cierre de revisión aunque se pierda el rastro del pedido. Sin endpoints, tablas, campos ni migraciones nuevos.
- Cubrir con fixtures ficticios los motivos `rechazado`, `duplicado` y `fecha_incorrecta`, la reversa, el reintento idempotente, una segunda sesión con revisión vieja y la recuperación de `Deshacer` sin duplicar dinero.
- Portar la consulta pública de folio al canon de la landing y a la presentación v1.18, tomando la línea base funcional de v1.17: enlace de acceso con el código en el fragmento, folio escrito o prellenado, estados de avance por modalidad, cancelado y cerrado/vencido bajo la misma respuesta no encontrada.
- Mantener la vista previa local «Ver como cliente» en el detalle del pedido con la misma proyección pública, sin pedir la consulta al servidor, y mostrar foto solo cuando el pedido está activo, el opt-in del pedido está activo, hay una foto elegida y su fuente sigue permitida; nunca en pedido pendiente (incluida la etapa «Aceptada · Falta apartar»), cancelado, cerrado/entregado, caducado, anonimizado, borrado, ni con fuente privada o foto de referencia. La misma guarda compartida se aplica en el Worker a los dos endpoints públicos (booleano de foto y descarga de foto) y en la vista previa local, sin rutas nuevas.
- Mantener el código de acceso fuera de logs, trazas, consola, analítica, mensajes de error, diagnósticos, métricas, `Referer`, query y ruta; viaja solo en el fragmento del enlace y en el cuerpo de la petición, y se guarda solo en la sesión de la pestaña.
- Portar la entrada real de F26 desde la landing: los enlaces de `landing/index.html` y `landing/landings.js` apuntan a `/seguimiento`; la Pages Function `landing/functions/seguimiento.js` redirige en la misma pestaña al `/seguimiento` ya servido por el Worker (`PAGINA_API`), sin token ni query, conservando el fragmento `#acceso=`; si falta `PAGINA_API` queda el respaldo accesible `landing/seguimiento.html` con retorno a Cómo pedir y WhatsApp, sin `meta` refresh ni scripts en línea. La pantalla pública sin acceso guardado explica que necesita folio y enlace enviado por el taller, sin prometer consulta solo por folio; el enlace compartido directo no suma pasos. #653 no toca `seguimiento.html`.
- Reutilizar `POST /api/v1/public/track` y `POST /api/v1/public/track/photo` y sus reglas de solo lectura, código de un solo uso por encendido, comparación en tiempo constante, límites por dirección y folio, caducidad por retención, encabezados privados y respuesta mínima sin dinero, domicilio, contactos, notas ni identificadores internos.
- Coordinar la integración con #648 para detalle, estados, agenda y cobros, y con #651 para Más, Ajustes, tema, efectos y avisos, sin duplicar shell, navegación ni escritores. La base parte de main con el empaquetado de la landing #659 (`11439bf5`) ya integrado.

## Capabilities

### Modified Capabilities

- `product-experience`: «Pagos por revisar» v1.18 con libro de caja, vacío dibujado y revisión accesible; consulta pública de folio con canon de la landing, estados permitidos, vista previa local y foto condicionada al opt-in activo; reflujo al 200 %, Día/Noche, foco y movimiento reducido.
- `product-orders`: «Pagos por revisar» reutiliza pagos append-only, permisos, reversa, corrección de fecha, idempotencia y conflictos de dos sesiones; la consulta pública reutiliza el contrato de seguimiento de solo lectura, autorización por folio y código, expiración y proyección mínima.

## Impact

Superficies `documentation`, `ui`, `backend-api`, `data-migration-sync` e `infra-deploy` por la entrada de la landing. Toca la presentación web de «Pagos por revisar», la página pública de folio, la vista previa de seguimiento (`product/app/src/ui`) y la entrada de seguimiento de la landing (`landing/`, con su Pages Function), y reutiliza dominio y contratos existentes (`product/shared/src/domain/payment-review.ts`, `tracking117.ts`, `product/server/src/sync.ts`, `tracking.ts`). No hay migración de esquema ni endpoints nuevos. Todo dato de prueba será ficticio; no se tocan pagos, fotos, enlaces ni registros reales. Rollback: revertir la UI y las pruebas de #655; los pagos, movimientos, marcas, códigos de seguimiento, vínculos y auditoría existentes permanecen intactos y legibles. Fuera de alcance: rediseñar el dominio de pagos o seguimiento, cambiar reglas de negocio, precios, retención, APK, agregar rutas o publicar material privado.
