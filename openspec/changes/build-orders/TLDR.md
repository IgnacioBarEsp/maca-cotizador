# TL;DR — Pedidos y seguimiento

## Intención

Cerrar el ciclo diario de MACA D'tallitos desde que el cliente responde «Sí» hasta que el ramo se entrega y se liquida, sustituyendo las notas a mano, la memoria y las dudas por chat con folio único, comprobante compartible y agenda con recordatorios.

## Enfoque

- **De «Ya aceptó» a pedido:** captura todos los datos antes de «Guardar venta»; una sola confirmación durable e idempotente crea pedido y folio. La venta en tienda incluye cotización aceptada y pedido en la misma intención, recuperable tras interrupción.
- **7 estados con lenguaje de florería y entrega sin fotos ni firmas:** flujo guiado por un solo botón siguiente, retrocesos con motivo y evidencia de quién recibe (`D-028`).
- **Pagos informativos e inmutables:** anticipo y abonos con fecha efectiva; bajas y pagos compiten en una transacción; el rechazo queda visible tras reiniciar. Reversa exacta, saldo automático y aviso «Pagado de más» (`D-014`, `D-035`).
- **Comprobante seguro:** una proyección allowlist alimenta texto, vista previa/tarjeta y PNG; excluye por defecto teléfono, receptor, domicilio completo, referencias y tarjeta personal (`D-016`, `CA-NOT-04`).
- **Mínimo piloto:** folio, estados de Ignacio, entrega/cancelación, pagos/saldo, comprobante, agenda Hoy/Mañana con búsqueda y avisos locales genéricos. Se prueba temprano en dos dispositivos.
- **Navegación e historial:** la barra queda en `Cotizar · Pedidos · Catálogo · Más`; en `Cotizar`, «Tus cotizaciones» abre el historial con búsqueda y filtros. Sus tarjetas siguen el contrato visual y las cotizaciones aceptadas ya convertidas muestran «Ver pedido».
- **Después del piloto, sujeto a aprobación de alcance:** plataforma, resumen de compra extendido, todas las reglas configurables y resumen diario/paridad web. Las promesas permanecen en el plan hasta que se apruebe su fecha/owner.

## Límite

No incluye en el mínimo piloto (se libera después solo con aprobación registrada):
- captura de pedidos de plataforma;
- resumen semanal/ampliado de insumos, reglas operativas completas y resumen diario/paridad web de avisos;

No incluye en este change:
- inventario exacto, compras a proveedores, facturación ni cobros/reembolsos automáticos;
- por presupuesto, ramo especial, imagen de referencia o varias opciones de cotización (`#48`, `#49`, `#92`);
- fusión/borrado de clientes y anonimización automática (`#97`);
- reportes de temporada (`#66`) ni enlace público de seguimiento (`#98`);
- cuentas reales ni datos personales reales de MACA (`D-019`).
