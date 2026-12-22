# Diseño: portar Apartar, Agenda, pedidos, Mis pedidos y Papelera al taller v1.18

## Contexto

`main` `c8eb86f9` tiene el canon v1.18 (D-064, P-134) y la base web de #643. La Web del taller sigue en v1.17 para Apartar, Agenda, comanda, Mis pedidos y Papelera. #645 (Clientes/ficha/Club) y #647 (Cotizar/Mis cotizaciones y archivo/Papelera de cotizaciones) avanzan en paralelo y quedan aislados. El issue #648 tiene DoR PASS 13/13. La fuente visual y de comportamiento es el HTML final v1.18 (P-134), sin variantes nuevas; las fuentes privadas saneadas se leen en solo lectura y no se versionan.

## Objetivos / No objetivos

**Objetivos**

- Portar Apartar con seis canales, clienta existente/nueva, calendario kraft, hora 24 h, entrega por zona con costo, receptor, tarjeta/dedicatoria, anticipo y validación; conservar lo escrito y confirmar un único pedido y pago a través del Worker.
- Portar Agenda en estilo Corcho por omisión, con estados por palabra y color/leyenda, calendario, menú accesible, teléfono y lista en ancho grande; conservar atajos actuales compatibles.
- Portar la comanda con folio, «Ver cotización» de lectura, estados, pagos/movimientos, entrega y notas; cobrar primero cuando hay saldo, entrega con saldo explícita, receptor en domicilio, cancelación con crédito y reapertura.
- Portar Mis pedidos y una sola Papelera en Más sobre Bin555 y el descarte #635, reversibles, sin purga ni automatismos nuevos.
- Reutilizar escritores y guardas existentes; conservar compatibilidad real con lectores v1.17 y resolver la dependencia de integración con #647 y #645.

**No objetivos**

- F7 Agenda de pared, gestos nuevos globales o motor de gestos.
- Cambiar alcance, pantallas o datos de Clientes/Club (#645) o de Cotizar/Mis cotizaciones (#647).
- Añadir campos nuevos a `quote` (o a `order`) que el lector v1.17 estricto rechace; crear una Papelera paralela de cotizaciones.
- Vaciar el cesto, borrar para siempre, archivo automático, limpieza periódica, retención nueva o purga retroactiva.
- Producción, APK, datos reales, commits o publicación en esta fase de propuesta.

## Decisiones

1. **Una sola Papelera en Más, compartida con #647.** La vista canónica vive en Más y lista pedidos, cotizaciones, clientas, ramos e insumos desde Bin555 y el escritor de descarte #635. #647 es dueño del lado cotización/archivo; #648 es dueño de la vista global y del lado de pedidos. No se crea una papelera alternativa de cotizaciones ni una ruta paralela. Los pedidos cancelados viven en Mis pedidos › Cancelados y no caen solos en la Papelera; los registros antiguos siguen siendo legibles y recuperables.
2. **Contrato compatible antes de código.** El lector v1.17 rechaza claves desconocidas en `quote` y `order`. #647 elige y prueba el almacenamiento o proyección compatible para cotizaciones/archivo antes de implementar la Papelera/archivo de #648. #648 adopta ese mismo mecanismo para las marcas reversibles de pedidos (archivo/cesto), sin añadir campos desconocidos a los registros existentes, y extiende Bin555 y las guardas del Worker con revisión, permiso y administración. Si el contrato de #647 no está disponible, la parte de archivo/Papelera de #648 no se implementa; las demás piezas no inventan un almacenamiento paralelo.
3. **Reutilizar escritores y guardas.** Apartar usa `book117`/`useBooking117`/`bookingRules117` y `engine.createOrder` con `opId`; las acciones del pedido usan `actions117`, `state`, `payments` y `paymentReview117`; la Papelera usa Bin555, `reactivateRefund117` y el descarte #635. Las pantallas nuevas no escriben registros directamente ni duplican validaciones de servidor. Los cambios de estado, pagos, cancelación, archivo, cesto y recuperación conservan revisión, permiso `pedidos`, ámbito de taller y reconciliación de fallos.
4. **Apartar v1.18.** Una pantalla de trabajo con calendario kraft (seis renglones estables, días sin envío/pasados bloqueados, conteo y vuelta de hoja con alternativa reducida), hora opcional escrita en 24 h (7:00–21:00, acepta `16:00`, `16`, `1630`, `9:30`, `930`), entrega en tienda o domicilio con zona y costo sumado al total, receptor, dedicatoria/tarjeta, anticipo (porcentaje, todo, otro importe o sin pago) y validación con errores junto al dato y foco en el primero. La clienta existente se elige sin cambiar su ficha; la nueva usa el contrato de canales/teléfono de #645 (seis canales visibles, teléfono obligatorio solo en WhatsApp/Teléfono) y un duplicado ofrece su ficha sin fusionar. Ante error, rechazo, recarga o reintento se conserva lo escrito y no se duplica pedido ni pago.
5. **Agenda Corcho y estados.** Estilo Corcho por omisión en teléfono y lista en ancho grande; cada pedido muestra estado con palabra y color/leyenda (Apartado, Armando, Listo, En camino, Entregado, Cancelado), cliente, ramo, hora y saldo. Calendario con conteo y menú accesible; búsqueda y filtros existentes compatibles. Los cambios se ven tras confirmación local y los fallos se reconcilian sin dejar una fila optimista falsa. Se conservan atajos actuales compatibles; F7 (pared y gestos) queda fuera.
6. **Comanda y dinero.** Folio visible y copiable; «Ver cotización» abre una copia de solo lectura sin editar ni cobrar. Estados, entrega editable, pagos append-only, movimientos, notas y receptor. Con saldo > 0 la acción principal es cobrar; entregar con saldo es una acción secundaria explícita que avisa el saldo y no se ejecuta por omisión. En domicilio se exige receptor y relación; en recolección por otra persona, receptor. Cancelar conserva `credito`, `reembolso` o `ninguno`; con crédito el saldo a favor queda visible y reabrir no cambia pagos; con reembolso se reutiliza la reversa atómica y las guardas de administración, y sin datos de entrega vigentes no se reabre. Los pedidos cancelados se reabren desde Mis pedidos › Cancelados y, para compatibilidad, desde la Papelera cuando corresponda.
7. **Mis pedidos, archivo y cesto reversibles.** Mis pedidos abre en Entregados, con Archivados y Cancelados, búsqueda por clienta/folio/ramo y fila con foto, sello, total y resta. Archivar/sacar del archivo, reactivar y mandar a la Papelera ofrecen «Deshacer»; la Papelera ofrece «Recuperar»/«Restaurar» con guardas de administración. El cesto sobre un pedido activo abre Cancelar (no lo manda a la Papelera); la caja de entregado archiva. No se implementan vaciar, borrar para siempre, limpieza automática, retención nueva ni purga retroactiva; la retención de privacidad existente conserva su contrato.
8. **Compatibilidad y migración.** Sin migración destructiva. Los registros existentes se leen igual; las marcas nuevas viven en el contrato compatible acordado con #647 y se proyectan a Bin555. Rollback: revertir UI/contrato/guardas de la fase conservando pedidos, pagos, folios e historial; probar lectura con la versión anterior y repetir pruebas de convivencia antes de reactivar.
9. **Evidencia y privacidad.** Evidencia local ficticia a 360, 390 y 1280 px en día y noche y al 200 %, con teclado, foco, movimiento reducido, estados vacíos/carga/error/desconexión y dos sesiones. Pruebas automáticas de app, dominio y Worker para idempotencia, reintentos, concurrencia, permisos, compatibilidad v1.17 y reversibilidad. Solo datos ficticios; nunca se versionan fuentes privadas, capturas con datos reales ni secretos. En propose no se ejecuta implementación ni validación de producto.
10. **Superficies y flujos.** Se declaran `documentation`, `ui`, `backend-api` y `data-migration-sync` (D-042). En apply se actualizan `src/flows/registry.ts` y `10-flujos.md` con los toques medidos; la galería conserva P-134 (elegida por Ignacio) sin abrir variantes. La revisión adversarial cubre código y diseño (cuatro preguntas y mínimos de 08).

## Alternativas comparadas

- **Guardar archivo/cesto en campos nuevos del registro `quote`/`order`:** descartada. El lector v1.17 estricto rechaza claves desconocidas y rompería convivencia y rollback. #647 debe resolver el contrato compatible; #648 no repite el error.
- **Almacenamiento o proyección compatible acordado con #647, extendido a pedidos:** elegida. Conserva los registros originales, permite lectura v1.17 y una sola Papelera sobre Bin555/#635. Coste: coordinación de contrato y pruebas de ambas versiones; sin dependencias ni licencias nuevas.
- **Papelera alternativa solo de cotizaciones o ruta paralela en Más:** descartada. Duplicaría vistas, descarte y reglas; contradice F10 y la revisión de #647.
- **Escritores nuevos para reserva/acciones/archivo:** descartada. Perdería guardas de revisión, permisos, idempotencia y auditoría ya probadas. Se reutilizan los existentes.
- **Variantes visuales nuevas:** descartadas. P-134 HTML final ya fue elegida por Ignacio; se aplica con revisión de diseño por pantalla.

## Riesgos y compensaciones

- **Escritura parcial o duplicada al reservar/cobrar/cancelar/entregar:** operaciones idempotentes y guardas de revisión existentes; pruebas de rechazo, reintento, desconexión y dos sesiones.
- **Pérdida de historial, folio, saldo o datos de entrega:** contrato compatible, proyecciones antes/después de recuperar, reapertura con guardas #555 y pruebas de rollback.
- **Ruptura de compatibilidad v1.17:** prohibido añadir claves desconocidas; contrato compatible de #647 y pruebas de lectura/escritura con registros anteriores.
- **Divergencia con #645/#647:** contratos de integración explícitos, sin editar sus archivos/datos, y ensayo conjunto antes de cerrar.
- **Purga o automatismo accidental:** el alcance excluye vaciar/borrar/limpieza automática; pruebas negativas verifican que no existen.

## Migración y rollback

No hay migración destructiva ni purga retroactiva. Las marcas reversibles se guardan mediante el contrato compatible; los registros existentes conservan folio, pagos, movimientos e historial. Rollback: revertir la UI y el contrato/guardas de la fase, verificar que la versión v1.17 lea los registros y que pedidos/pagos mantengan saldo e historial, y repetir las pruebas de convivencia. En esta fase de propuesta no se declara ninguna validación de producto como ejecutada.
