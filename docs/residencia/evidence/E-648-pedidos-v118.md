# E-648 — Apartar, Agenda, Mis pedidos y Papelera v1.18

[Revisión independiente de #648](https://github.com/IgnacioBarEsp/maca-cotizador/issues/648#issuecomment-7933746393). Comparación con P-134 y datos ficticios.

## Edge

- Apartar abre seis canales, cuatro filas y calendario kraft.
- Agenda Corcho muestra estados mediante texto y color.
- Comanda con saldo prioriza cobrar. La cancelada muestra el crédito.
- Mis pedidos abre tres listas. Papelera reúne cinco tipos de registro.
- Comparación en 360, 390 y 1280 px, Día y Noche, con 62 capturas locales.
- Reflujo al 200 % en 360 Día y 390 Día y Noche. Sin desborde ni excepciones en esas ejecuciones.
- En 360 px, Mis pedidos tiene márgenes de 20 px, acciones de al menos 48 px y dibujo para el pedido sin foto.

## Contratos y reversión

- Apartar conserva la misma clienta al reintentar y usa el contrato de teléfono por canal.
- La reserva actualiza la cotización y crea el pedido con el anticipo en un lote.
- El cesto de activo abre Cancelar. La caja de entregado archiva con Deshacer.
- La marca lateral se guarda y se revierte junto con el cambio de cancelación.
- La exclusión de archivo usa la fecha efectiva de cada entrega.
- El Worker anterior lee el pedido entregado, por el mismo enlace y desde el mismo D1.
- La reversión conserva el importe y la marca lateral en D1 y responde en salud.

Se probaron 82 casos de app tras integrar Cotizar y Clientes y 26 de Workerd de marcas de pedido y reserva. El contrato de recuperación comprueba permiso, revisión, clienta coincidente, respuesta perdida y repetición de la operación. Las escrituras se hicieron solo en D1 de laboratorio. #651 se encarga de la retención y el vaciado definitivo.

## Teclado y corte integrado

- En Apartar, las flechas mueven el foco por el calendario, Enter conserva la fecha elegida y Escape lo devuelve a la fila.
- Pago, reactivación y cotización de lectura enfocan sus controles dentro del diálogo y respetan los dos bloqueos.
- Los radios de Mis pedidos se recorren con las flechas e indican cuál está seleccionado.
- El respaldo y la restauración conservan exactamente las filas de pedido, marca de archivo y pago.

El corte sobre #660 y #661 pasó 116 pruebas dirigidas de app, 96 de Workerd y tipado de ambos. Edge repitió las 62 capturas sin errores y las acciones por teclado. [Revisión final](https://github.com/IgnacioBarEsp/maca-cotizador/issues/648#issuecomment-7934488460).

Se corrigió el foco de retorno de «Ver cotización» en WebKit y el lint de Apartar y su fixture. Chromium Edge y WebKit pasaron las mismas 62 capturas y el recorrido por teclado. WebKit de laboratorio ignora la directiva de viewport `interactive-widget`. La comprobación de teclados del sistema en un dispositivo físico queda fuera de este ensayo. La integración conserva el estilo de PIN de #654 y el sistema común de ventanas.

La segunda CI reprodujo una carrera entre cerrar Cuándo y enfocar Clienta. La prueba nueva comprueba que una restauración diferida de WebKit no interrumpe la hoja que acaba de abrirse. También comprueba que «Olvidé mi PIN» devuelva foco al disparador del PIN que sigue abierto. Se repitieron 34 pruebas dirigidas. En la suite local se agotó el tiempo de un caso Android de worklets, que pasó con 37 de 37 en su suite aislada.
