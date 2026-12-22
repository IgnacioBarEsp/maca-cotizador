# Propuesta: portar Apartar, Agenda, pedidos, Mis pedidos y Papelera al taller v1.18

## Why

La Web del taller ya tiene canon v1.18 (D-064, P-134) y base web preparada por #643, pero Apartar, Agenda, la comanda del pedido, Mis pedidos y la Papelera siguen en la experiencia v1.17. La fase 3B del [port v1.18](https://github.com/IgnacioBarEsp/maca-cotizador/issues/596) debe llevar esos flujos a la variante HTML final elegida por Ignacio, conservar integridad de pedidos, pagos, folios, datos sincronizados e historial anterior, y dejar una sola Papelera en Más compartida con #647 sin romper lectores v1.17. Issue: [#648](https://github.com/IgnacioBarEsp/maca-cotizador/issues/648).

## What Changes

- **Apartar (F-06):** seis canales de clienta, clienta existente o nueva sin fusionar automáticamente, calendario kraft con días bloqueados y conteo, hora escrita en 24 horas, entrega en tienda o domicilio con costo por zona, receptor, dedicatoria/tarjeta, anticipo y validación completa. Conservar lo escrito ante error, regreso, recarga o reintento y confirmar un único pedido y un único anticipo a través del Worker.
- **Agenda (F-08):** teléfono y lista en ancho grande, estilo Corcho por omisión, estados con palabra y color/leyenda, calendario y menú accesible. Conservar los atajos actuales compatibles hasta la fase de gestos; no portar la Agenda de pared ni el motor de gestos de F7.
- **Comanda del pedido (F-08/F-09):** folio visible y copiable, «Ver cotización» en lectura de solo lectura, estados, pagos y movimientos, entrega editable, notas y receptor. Con saldo, la salida principal es cobrar primero; entregar con saldo es una acción explícita. Entrega a domicilio registra receptor y relación. Cancelar conserva la opción de crédito a favor y el pedido cancelado puede reabrirse con las guardas existentes.
- **Mis pedidos y Papelera (F-10/F-27):** Mis pedidos con Entregados, Archivados y Cancelados, búsqueda, foto y sello; archivar, sacar del archivo, reactivar y mandar a la Papelera con «Deshacer». El cesto sobre un pedido activo abre Cancelar; la caja de entregado archiva. Una sola Papelera en Más para pedidos, cotizaciones, clientas, ramos e insumos, sobre Bin555 y el escritor de descarte #635. Nada se purga ni se borra automáticamente en este cambio.
- **Compatibilidad y coordinación:** reutilizar los escritores y guardas existentes (`book117`, `actions117`, `state`, `payments`, Bin555, `reactivateRefund117`, `discard117`). #645 (Clientes/Club) y #647 (Cotizar/archivo de cotizaciones) quedan aislados: no se cambia su alcance ni sus datos. #647 define antes de código el contrato compatible de archivo/Papelera de cotizaciones porque el lector v1.17 estricto rechaza campos nuevos en el registro `quote`; #648 consume ese contrato para la vista global y el lado de pedidos, sin una ruta paralela de Papelera.
- **Evidencia y rollback:** pruebas automáticas de contrato, fallos, reintentos, dos sesiones, desconexión, permisos y compatibilidad; evidencia visual local ficticia a 360, 390 y 1280 px en día y noche y al 200 %; privacidad de fuentes y rollback sin migración destructiva.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-experience`: se añaden requisitos observables del port v1.18 para Apartar, confirmación única, Agenda Corcho, comanda, cobro primero, entrega con saldo explícita, cancelación con crédito y reapertura, Mis pedidos, Papelera única sobre Bin555/#635, compatibilidad con lector v1.17 y ausencia de purga o automatismos nuevos.

## Dependencies and coordination

- Dependencia declarada del issue: #643, cerrada. DoR de #648: PASS 13/13.
- **#647 (Fase 3A, Cotizar/Mis cotizaciones y lado cotización/archivo):** dueño del contrato compatible de archivo, descarte #635 y Papelera de cotizaciones. Debe resolver y probar el almacenamiento o proyección compatible antes de implementar la Papelera/archivo de #648. #648 no añade campos nuevos al registro `quote` ni crea una Papelera alternativa.
- **#645 (Fase 2, Clientes/ficha/Club):** dueño de canales visibles, validación de teléfono por canal, alta y Club. #648 reutiliza su contrato para la clienta existente/nueva de Apartar; no modifica pantallas, alcance ni datos de Clientes/Club.
- **Integración:** ambos cambios se integran antes del ensayo conjunto del port v1.18. #648 define tareas de integración y pruebas de convivencia, sin editar los flujos de #645/#647.

## Impact

- **UI web:** `Booking117.web.tsx`, `Agenda117.web.tsx`, `OrderDetail117.web.tsx`, `Orders117.web.tsx`, `Bin555.web.tsx` y piezas v1.18 nuevas; `src/flows/registry.ts` y pruebas de contrato de diseño/flujo en apply.
- **Dominio y app:** `order/book117.ts`, `bookingRules117.ts`, `actions117.ts`, `state.ts`, `payments.ts`, `bin117.ts`, `bin555` compartido y adaptadores de lectura/escritura compatibles.
- **Servidor y datos:** guardas de revisión/permiso y validación en `product/server/src/sync.ts` y diccionario compartido para el contrato compatible de archivo/Papelera de pedidos; sin purga retroactiva ni migración destructiva. Las cotizaciones quedan bajo el contrato que fije #647.
- **Documentación y evidencia:** delta de `product-experience`, tareas, readiness, residencia y evidencia local ficticia; sin fuentes privadas versionadas.

## Riesgos

- Escritura parcial al reservar, cancelar, cobrar, archivar o entregar. Se mitiga reutilizando operaciones idempotentes y guardas de revisión existentes, con pruebas de rechazo, reintento y dos sesiones.
- Pérdida de historial, folio o saldo por archivo/Papelera. Se mitiga con almacenamiento/proyección compatible, proyecciones antes/después de recuperar y pruebas de rollback.
- Duplicación de pedidos o pagos tras volver en línea. Se mitiga con `opId`, comprobantes y pruebas de concurrencia.
- Ruptura de lectores v1.17 por campos nuevos. Se mitiga con el contrato compatible de #647 y pruebas de lectura/escritura con registros anteriores.
- Divergencia de canales con #645. Se mitiga consumiendo su contrato y probando la integración sin cambiar su ámbito.

## Rollback

Revertir los cambios de UI, contrato compatible y guardas de esta fase conservando pedidos, pagos, folios, historial y registros guardados. No hay migración destructiva ni purga retroactiva. Verificar que la versión anterior lea los registros existentes y que pedidos y pagos mantengan su historial y saldo; repetir pruebas de lectura de ambas versiones antes de reactivar.

## No objetivos

- F7 Agenda de pared, gestos nuevos globales o motor de gestos.
- Folio público, pago de suscripción, automatización de retención, vaciado automático, borrado definitivo, purga retroactiva o limpieza periódica.
- Rediseño de Clientes/Club (#645), Cotizar/Mis cotizaciones (#647), APK, datos reales o publicación del prototipo privado.
- Producción, despliegues, commits o publicación en esta fase de propuesta.
