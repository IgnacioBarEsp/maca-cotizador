# Compras · #541

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/541) · [Galería](../ux/11-galeria.md) · [Recorridos](../ux/10-flujos.md) · [Ramos](E-539-ramos-web.md).

## Elección previa

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-109. Compras, Por comprar y En el taller de v1.17. |
| Huecos | Periodo arriba, faltantes y existencias en columnas en PC. Lista apilada en móvil. |
| Alcance | Marcar una compra no cambia las existencias. Recuento en una hoja con confirmación y vuelta atrás. |
| Símbolo | Casilla por faltante y detalle desplegable por pedido. La unidad acompaña a la cifra. |
| Familia | Papel, tinta, acento y botones del recorrido de pedidos. |

F-20. Referencias del HTML aprobado `supplies`, `basket`, `materialLines`, `reservations`, `shelfOption`, `editShelf`, `saveShelf` y `stockChange`. Primero se elige el periodo. Cada faltante abre los pedidos que lo requieren. Marcar una compra es reversible. Al anotar cantidades se incluyen las ya apartadas.

## Comprobaciones

- El filtro Todos incluye la rosa del pedido confirmado y su desglose de tres piezas.
- Marcar la rosa conserva el faltante. Tras anotar 99 y deshacer, al volver a entrar se mantiene la marca.
- Tras entregar cuatro de cinco tallos y devolver el segundo ramo a preparación, queda uno y faltan tres.
- Se rechaza una escritura con la revisión anterior sin cambiar el recuento vigente.

## Revisión y decisiones

Se corrigió el encadenamiento de operaciones para que un cambio de anticipo pendiente no autorice la escritura de un recuento obsoleto. Dos ediciones del mismo recuento sí se encadenan. La escritura comprueba sesión, autor, permiso de catálogo, almacén, revisión y datos del pedido y del insumo. Las existencias se reconstruyen por insumo, unidad e historial. Los apartados se cuentan incluso si el pedido está fuera de las fechas elegidas. Se comprobó el cambio de hora entre equipos, el empate entre dos pedidos y la cancelación después de preparar. Una cancelación no reincorpora flores ya consumidas.

La segunda revisión independiente de código y diseño confirmó la corrección de los hallazgos sobre sincronización y consumo. Verificó el buscador, el desplegable de 48 px y los bordes de contraste 3,55 a 1 en las vistas de la lista y del recuento. El plural de las cantidades y el medio paquete se ajustaron a la función `units` del HTML. Ver [límites del registro](../descartadas.md).

Edge mostró una vez el aviso de otra pestaña durante una recarga de la misma página. Se acotó la espera al caso de recarga con bloqueo ocupado. La revisión independiente simuló la contención entre dos pestañas. Solo una obtuvo el bloqueo. Las seis pruebas del bloqueo pasaron, incluida la denegación permanente.

## Evidencia y reversión

Aplicación 2361 y 63 de scripts. Dominio 552 y Worker D1 347. El aviso de interrupción de workerd se repite en el ensayo de corte de solicitudes y las pruebas de D1 concluyeron. Los scripts de publicación en Windows registraron 124 PASS, 7 FAIL y 1 SKIP por las herramientas de Bash y firma. Comprobar en Linux antes de integrar. WebKit ignora la directiva interactive-widget sin impedir el recorrido.

WebKit móvil a 390 × 844, texto al 200 % a 360 × 800 y Edge a 1366 × 850. Capturas sintéticas locales 541-shots-webkit5, 541-shots-zoom5 y 541-shots-edge5. La prueba usa el paquete web exportado, datos sintéticos, almacenamiento del navegador y transporte controlado. No acredita la puesta en producción. Prueba física y auditoría extensa aplazadas.

Si cambian las cantidades sin causa, detener la edición, desactivar Compras y conservar los pedidos y la cola de sincronización. Restaurar el último recuento físico confirmado. Mantener el lector del campo opcional y la validación de revisión. Si falla la exclusión de pestañas, volver al bloqueo inmediato y recargar una única pestaña.
