# Compartir cotización en la web · #524

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/524) · [Recorrido](../ux/10-flujos.md) · [Galería](../ux/11-galeria.md) · [Adjuntos](E-522-foto-privada-web.md).

## Elección previa

Ignacio eligió el diálogo Compartir cotización del único HTML v1.17. P-101 conserva la tarjeta, los datos por opción, las herramientas y las acciones al pie. La versión móvil apila la tarjeta y las herramientas. En escritorio se ven juntas. Se mantienen Ampliar, Cómo comprar, Incluir folio, Mensaje para WhatsApp, Válida hasta y Texto de la cotización. No se ofrece simular un envío en la aplicación real.

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-101. Compartir cotización desde Revisar mensaje en el editor web. |
| Huecos | Respetar el orden de lectura y evitar que el pie tape datos o acciones al ampliar. |
| Alcance | Desde Revisar mensaje se puede comprobar la tarjeta y cambiar su contenido. Cerrar conserva la edición. Solo confirmar el envío mueve la cotización a Por responder. |
| Símbolo | Compartir, ampliar y copiar tienen nombre. Mantener objetivos de al menos 48 px y foco de teclado visible. |
| Familia | Conservar el tratamiento de papel, tinta, ilustración y tipos del HTML. No añadir un segundo editor ni una pantalla de publicación. |

En el flujo web el selector del sistema puede cancelar. La confirmación conserva la versión que la florista revisó. Deshacer permite volver al borrador. No se puede retirar un mensaje ya enviado desde otra aplicación. Las reglas de la antigua ficha y su selector Android continúan en su ámbito.

## Alcance y datos

La ruta web conectada se activa únicamente en el taller de prueba. Desde Revisar mensaje se guarda el borrador con su revisión, se abre la tarjeta y se prepara la imagen. La florista puede cerrarla, cambiar la selección o descargarla. Abrir el selector del navegador no cambia el estado. Ya la envié confirma. Deshacer devuelve el borrador. En esta etapa no se reserva un pedido ni se recibe dinero.

La tarjeta respeta las dos opciones, los precios y el anticipo por opción. La selección parte sin adjuntos privados. La proyección pública omite notas de trabajo, costos, recetas, claves de fotos, identidad, sesión y datos de la clienta. La imagen se genera localmente. La vía de impresión del botón contiene solo la imagen. No hay enlace público ni servicio nuevo.

La versión se guarda con `sent117` en los campos privados de la cotización. El servidor rechaza alterar la versión, crearla directamente como enviada o reservar de nuevo el mismo folio o versión tras deshacer. Se mantienen la reserva y el máximo local para evitar reutilizaciones. Sin tabla nueva. Las claves de fotos quedan en el índice de referencias existente. Deshacer conserva los adjuntos de trabajo y retira del índice las fotos exclusivas de la presentación. Las propuestas anteriores conservan su contrato.

## Revisión independiente

El revisor de código y diseño identificó riesgo de incluir el editor privado al imprimir. Se aisló la impresión y se ocultó el resto de la página al imprimir desde el navegador. Se corrigieron la confirmación con cuatro imágenes, la colisión de identificadores al recomponer una versión, la vigencia del taller, la pérdida de la foto al cambiar de opción y el control de sesión en la vista. Durante el ensayo se corrigió la identidad del borrador al entregar la edición al guardado. El dispositivo sintético usa el mismo formato de código que el servidor.

En la segunda revisión se impidió exportar vigencias inválidas o copiar mensajes vacíos. Se dio prioridad a los errores y se separó cada anticipo de su precio, con ajuste de textos largos. El revisor comprobó las correcciones y la captura móvil. Sin bloqueos ni mayores abiertos en el alcance revisado.

## Pruebas web

- WebKit táctil 390 × 844 y Edge 1366 × 850 sobre la exportación aislada `524-web-v9`. En ambos, desde el borrador recuperado, una acción abre Revisar mensaje. Se prueban dos propuestas, fechas inválidas y restauradas, foto por opción, Cómo comprar, folio y confirmación. La versión se recupera desde Por responder con el mismo folio y Deshacer vuelve a mostrar el borrador.
- Cancelar conserva el borrador. Edge descarga el PNG y simula la cancelación del selector. La imagen elegida vuelve a estar disponible tras pasar por Sin foto. La impresión desde el navegador genera una página con la tarjeta y sin editor. Sin envío externo.
- Evidencias sintéticas locales en `524-shots-final` y `524-e2e-final.log`. Aviso de WebKit por la directiva de ventana ignorada. Las desconexiones de API provocadas se limitan al ensayo. Cierre por teclado en el diálogo nativo, etiquetas y acciones de al menos 48 px revisadas en código. No se probó en un teléfono físico, con lector de pantalla ni en el selector real de una aplicación externa.

## Operación y reversión

Ante una anomalía se retira la activación web para el taller, conservando el origen, la base y la cola. Se mantiene el servidor compatible mientras existan envíos. Edge comprobó que al quitar la activación desaparece la entrada del taller y al restaurarla se recupera el borrador. D1 confirmó la reversión de enviada a borrador. Los mensajes externos no se pueden retirar desde MACA.

## Señales

PASS en tipos de los tres paquetes, 550 pruebas de dominio, 2225 de aplicación y 63 de sus scripts. Se probaron la impresión aislada y el resultado de copia con dobles en memoria. El motor superó de nuevo sus 25 pruebas tras ajustar dos mensajes de folio. PASS en 342 casos del servidor, incluidos 9 de propuestas emparejadas. El proceso local de Workers notificó una solicitud interrumpida en la suite general. La suite específica de la propuesta terminó sin ese aviso.

Los scripts de publicación del servidor dieron 124 PASS, 7 FAIL y 1 SKIP en esta sesión de Windows. Los fallos afectan a los ensayos de la firma APK con shell y herramientas de Java. Falta keytool. Se exige verificar los 132 en Linux antes de integrar. La CI queda enlazada a la solicitud de integración.

Doctor con 14 PASS, 2 WARN por árbol de trabajo y deuda remota y 13 SKIP. Sin dependencia nueva. [Diferencias y decisiones](../descartadas.md).
