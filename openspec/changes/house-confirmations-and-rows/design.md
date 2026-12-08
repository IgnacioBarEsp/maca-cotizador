## Context

Paso 0 del protocolo 08: no se arregla con un dato ni con un nombre. Los textos son correctos; lo que rompe la regla de hegemonía es la forma de caja.

El modelo mental de la florista viene de la ronda 1 de #201 y de la D-10 de #120:
- una pregunta del momento («¿salgo sin guardar?», «¿borro este ramo?») se contesta junto a lo que se tocó;
- las acciones de Ajustes y de Pedidos se leen como renglones;
- un aviso se lee como una nota, no como un botón.

Ignacio eligió «1. C · 2. C · 3. B» el 8 de diciembre de 2026 ([comentario en #201](https://github.com/IgnacioBarEsp/maca-cotizador/issues/201#issuecomment-7526213340)). Aceptó la FALLA de la prueba en frío de C1 y los divisores en grupos de 2 o 3 filas.

## Goals / Non-Goals

Fuera de Catálogo no queda ningún `Button` secondary ni danger con caja blanca, ni ningún aviso con recuadro. Las acciones conservan sus nombres accesibles y sus 48 px.

Quedan fuera:
- los `Notice` info y error, las tarjetas `Card` y las píldoras `Tag`;
- los botones primary y los quiet que van solos;
- el contorno de la vista previa;
- la salida y el borrado de la ficha del insumo, que ya son de texto (#120);
- «Deshacer» en «Quitar»;
- la prueba en el Galaxy S21, que va en el siguiente lote de APK.

## Decisions

- **D1. Ventana de confirmación (`ConfirmWindow`).** Es hermana de `PhotoPicker` y usa sus mismas piezas:
  - un `Modal` transparente con velo negro al 22 %;
  - papel de 264 px con sombra y filas de 48 px en serif de 16.5 px, separadas por una línea;
  - la entrada que crece desde el control (`transformOrigin`), y solo se desvanece con movimiento reducido.

  Se ancla con `measureInWindow` al control que la abrió y abre debajo (`side="below"`) o encima (`side="above"`). Si no cabe en ese lado, cambia al otro, y sin medida abre centrada. Una copia del control queda sobre el velo, como la cámara de la foto. La primera fila puede ir en rojo; la ventana no tiene título ni «No». `onRequestClose` cubre atrás y Escape, y tocar el velo también cierra. En la web, el foco entra en la ventana y no en la fila roja. Al cerrar, la pantalla devuelve el foco al control.

  `PhotoPicker` no cambia, para no mover su contrato aprobado.
- **D2. Ficha del ramo.**
  - **Salir con cambios:** la ventana nace de «‹ Catálogo» (`BackBar` con `controlRef`), con «Descartar cambios» en rojo y «Seguir editando». Cambiar de pestaña con cambios abre la misma ventana desde el mismo control.
  - **Borrar:** «Borrar este ramo» es texto rojo (`TextAction` danger) con una línea arriba. Abre la ventana hacia arriba con «Sí, borrar «nombre»» en rojo y «Dejar de ofrecerlo» u «Ofrecerlo otra vez». Al cerrar, el foco vuelve a «Borrar este ramo».
  - **Quitar:** «Quitar», en la línea de receta abierta, es texto rojo, igual que el disparador de borrar.
- **D3. `TextAction` al kit.** La acción de texto de 48 px de la ficha del insumo pasa a `kit.tsx` sin cambios y la usan las dos fichas.
- **D4. Filas (`ActionRow` y `ActionRows`).** Cada fila es un `Tap` ancho de 48 px o más con una línea arriba. El texto va en sans semibold de 15 px, en tinta, rojo o azul. El ícono, si lo hay, mide 20 px y va en tinta. `ActionRows` agrupa filas seguidas y cierra el grupo con una línea abajo. Las filas deshabilitadas usan la opacidad de `Tap`. El paso de cada botón:
  - secondary pasa a fila de tinta;
  - danger, a fila roja;
  - un quiet que acompaña a esas filas, a fila azul;
  - el primary y el quiet que va solo no cambian.
  - sin ningún uso, la variante `danger` de `Button` sale del kit.
- **D5. Pantallas con filas.** Todas siguen la regla de D4:
  - Ajustes: «Abrir Tu cuenta y este teléfono».
  - Tu cuenta y este teléfono: «Guardar todo ahora», con la nube, y las acciones de cada aviso.
  - Cargar desde Excel: los dos «Elegir archivo», con su ícono, y «Volver a Catálogo».
  - Precios y descuentos: las dos revisiones y «Descartar cambios». Con una promoción elegida, «Guardar precios» es fila de tinta y «Descartar cambios» fila azul, porque ahí ya no compite con el dorado.
  - Pagos por revisar: «Ver el pedido», «Actualizar», «Entendido» y «Anotar en el pedido elegido».
  - Cancelación del pedido: «Confirmar cancelación» y «Conservar pedido».
  - Captura por revisar en Pedidos: «Sí, descartar» y «Conservar».
  - Salida de la conversión a pedido: «Descartar» y «Seguir aquí».
  - «Olvidé mi clave»: «Borrar lo de este navegador» y «Cancelar».
- **D6. Aviso como línea.** `Notice` warn pierde el fondo, el relleno y las esquinas. Queda el texto en sans semibold de 13 px y 19 de interlínea, en dorado oscuro (5.73:1 sobre crema), con la región viva. Info y error no cambian.
- **D7. Contrato.** `designContract.test.ts` falla si:
  - aparece un `Button` secondary o danger en las pantallas de D5 o en la ficha del ramo;
  - el aviso warn recupera su fondo;
  - la ventana deja de anclarse o de cerrarse con atrás;
  - la ventana usa `Button`;
  - una fila recupera el fondo de papel o las esquinas;
  - la sección «Tu cuenta» vuelve a una `Card`, o «Entrar con mi cuenta» deja de ser contorno.

  Cada regla tiene su mutación negativa.
- **D8. Tu cuenta sin tarjeta (ronda 2, alternativa A).** La sección «Tu cuenta» de «Tu cuenta y este teléfono» va sobre el crema, sin `Card`, con el mismo espacio de 12 px entre piezas. «Entrar con mi cuenta» usa la nueva variante `outline` del kit: transparente, con borde de tinta de 1.5 px y sin sombra, como «Compartir» en la cotización. Es la única acción de la pantalla (P3). Las `Card` de cambios fallidos y diferencias no cambian.

## Risks / Trade-offs

- **Sin «No» escrito.** La ventana se cierra al tocar fuera, con atrás o con Escape, como la de la foto. Ignacio lo aceptó al elegir C.
- **La fila roja va primero.** El foco del teclado entra en la ventana, no en esa fila. TalkBack la lee primero, pero no la activa.
- **Divisores en grupos chicos.** Los grupos de 2 o 3 filas rompen la regla de divisores solo desde 4 filas. Ignacio lo aceptó al elegir B.
- **Avisos más ligeros.** Un aviso sin fondo pesa menos. El semibold y el dorado oscuro lo distinguen del cuerpo.
- **Dos fichas, dos salidas.** La ficha del ramo confirma en la ventana y la del insumo con texto (#120). Se le pregunta a Ignacio en el PR si lleva la ventana también al insumo y a la salida de la conversión a pedido.
