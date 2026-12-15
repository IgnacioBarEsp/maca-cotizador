# 10 · Flujos de la app

Issue [#219](https://github.com/IgnacioBarEsp/maca-cotizador/issues/219), 9 de diciembre de 2026. Este archivo dice qué tareas hacen las floristas en la app, por qué pantallas pasa cada una, cuántos toques cuesta y dónde ocurre cada acción. Es la versión legible de [`product/app/src/flows/registry.ts`](../../../product/app/src/flows/registry.ts). La prueba [`flowContract.test.ts`](../../../product/app/src/flows/flowContract.test.ts) falla en tres casos:
- una pantalla no pertenece a ningún flujo;
- un paso apunta a una pantalla que ya no existe;
- una acción que borra o mueve dinero no dice cómo se vuelve atrás.

Antes de diseñar una pantalla, ubícala aquí ([08](08-protocolo-de-diseno.md), paso 0). Si su flujo no existe, se escribe primero.

**Cómo se contó.** Se hizo un recorrido automatizado de la exportación web a 360 × 800, con el catálogo ficticio y una clienta ficticia, hecho en la mañana del 9 de diciembre y repetido esa noche sobre el `main` con #216 y #218. Cada toque, selección o campo llenado suma 1. «Usual» es el camino corto. «Largo» es el camino con todos sus pasos. F-14, F-16 y F-17 se contaron en el código: el recorrido no los provoca, y en F-14 se detuvo en el formulario. Los toques de cada flujo quedan en `product/app/src/flows/registry.ts`; las capturas y el guion del recorrido, en la carpeta privada ignorada.

**Lugar** (regla 9 de 08):
- **dato:** la acción ocurre sobre el dato, en su lugar;
- **hoja:** ocurre en una hoja corta;
- **pantalla:** lleva a otra pantalla.

## Mapa

| Flujo | Pestaña | Pantallas, en orden | Toques usual · largo | Termina en |
|---|---|---|---|---|
| F-01 Cotizar desde un ramo | Cotizar | Cotizar → Desde un ramo → Ajustar la cotización → Lista para enviar | 9 | Cotización aceptada |
| F-02 Ajustar la receta y fijar el precio | Cotizar | Ajustar la cotización | 8 · 16 | Precio final escrito |
| F-03 Cotizar un ramo especial | Cotizar | Cotizar → Ramo especial → Ajustar la cotización → Lista para enviar | 15 · 19 (código) | Borrador con la lista de flores en su tarjeta |
| F-03b Fotos de referencia (integración pendiente) | Cotizar | Previsto: Ajustar la cotización › Fotos de referencia → visor; consulta en Detalle del pedido | 2 · 4 (componente aislado) | Previsto: hasta 3 fotos con nota que pasan al pedido y quedan privadas (P-26 A2, #92) |
| F-04 Cotizar por presupuesto | Cotizar | Cotizar → Por presupuesto → Ajustar la cotización | 8 · 10 (código) | Borrador con su presupuesto |
| F-05 Enviar y dar seguimiento | Cotizar | Tarjeta → Cotizar → Ver cotizaciones («Pendientes», P-34) → Tarjeta | 3 · 10 (seguir una pendiente: 4) | Aceptada, rechazada, cancelada o versión nueva |
| F-06 Apartar el pedido | Cotizar | Apartar → Detalle del pedido (desde Pedidos, «Apartar un pedido» → Aceptadas, P-37) | 3 · 15 | Pedido apartado con fecha elegida |
| F-06b Venta en tienda | Pedidos | Pedidos → Ramos → Venta en tienda → Detalle | 3 · 8 | Venta pagada y entregada |
| F-07 Cobrar | Pedidos | Detalle del pedido | 3 · 6 | Saldo al día |
| F-08 Agenda y detalle | Pedidos | Pedidos → Detalle del pedido | 2 · 5 | La florista sabe qué sigue |
| F-09 Armar, entregar y comprobante | Pedidos | Detalle → Comprobante | 4 · 8 | Entregado |
| F-09b Cancelar un pedido | Pedidos | Detalle → Pedidos | 3 · 5 | Cancelado |
| F-10 Clientas | Clientas | Clientas → Ficha → Datos de la clienta | 4 · 13 | Ficha al día |
| F-11 Catálogo | Catálogo | Catálogo → Cargar desde Excel, Ficha del insumo o Ficha del ramo | 3 · 9 | Lo cargado marcado «Nuevo», o ramo o insumo guardado |
| F-11b Cotizar desde la ficha del ramo | Catálogo | Catálogo → Ficha del ramo → Ajustar la cotización | 3 | Borrador de cotización |
| F-12 Precios y Calcular porcentaje | Ajustes | Ajustes → Precios y descuentos → Calcular porcentaje | 3 | Precios guardados |
| F-13 Primer uso y clave | Arranque | Bienvenida → Cotizar con un aviso (P-32) | 5 · 7 | Dentro de la app, en Cotizar |
| F-13b Volver a entrar y Cuenta | Arranque | Hola de nuevo → Cuenta | 1 · 5 | Dentro de la app |
| F-14 Fechas especiales | Ajustes | Ajustes → Preferencias → Precios y descuentos | 4 (código) | Fecha guardada |
| F-15 Reglas, Preferencias y Ayuda | Ajustes | Reglas, Preferencias, Ayuda | 1 · 5 | Preferencias guardadas |
| F-16 Recuperar lo que no se guardó | Pedidos | Pedidos, Cuenta (avisos y lo perdido al restaurar), aviso de pedido que ya no existe | 2 (código) | Nada queda a medias |
| F-17 Guardar una cotización como ramo nuevo | Cotizar | Lista para enviar | 2 (código) | Ramo nuevo en el Catálogo |
| F-18 Turnos, días sin envío y zonas | Ajustes | Ajustes → Reglas → Días y horas de envío o Zonas de envío | 6 · 16 (código) | Cada día dice qué turnos salen |
| F-19 Ver resultados de la temporada | Pedidos | Pedidos → «Resultados de San Valentín» o «de Día de las Madres» | 2 · 6 (código) | Sabe cuánto vendió y cuántas cotizaciones aceptaron |

Falta un flujo de las historias de usuario: el pedido de la plataforma. F-04 (por presupuesto, #48) y F-03 (ramo especial, #49) entraron con P-09. F-03b (P-26 A2, #92) tiene un componente probado de forma aislada. La integración en el editor y el pedido sigue pendiente en la [tarea 2.2](../../../openspec/changes/add-reference-photo-rules/tasks.md): el contrato sincroniza claves de imagen y aún necesita admitir las notas.

La medición histórica de una venta completa por WhatsApp fue de **25 toques** y 1 dato escrito, sin contar la clienta nueva. Con P-01 se estiman **23 toques** hasta repetir el recorrido completo. El cálculo suma cotizar (10), apartar (6), cobrar el resto (3, antes 5) y armar y entregar (4). Con el rediseño de Cotizar y Enviar ([E-057](../evidence/E-057-quote-flow-p06-archive.md)), cotizar baja a 9 y la suma estimada a **22 toques**. El caso largo de cobro incluye anular un pago y se estima en 6 toques (antes 7). Con P-03 (#241), ajustar la cotización (F-02) se mide en 6 toques en el caso usual y 15 en el largo, antes 10. Con P-04 (#245), cargar un Excel y ver lo que entró (F-11) se mide en 3 toques y el caso largo, que suma agregar a mano la fila que quedó fuera y cotizar un ramo desde su ficha, en 9; antes 8 · 21 sin casos descritos.

## Pasos por flujo

Cada fila dice la pantalla, la acción, dónde ocurre y qué queda. Debajo de cada flujo van, en este orden:
- lo que viaja de un paso al siguiente;
- cómo se sale o se deshace;
- el estado final.

**F-01 Cotizar desde un ramo.** Empieza en Cotizar › «Desde un ramo». También empieza desde «Cotizar este ramo» en la ficha del ramo y desde «Cotizar» en la ficha de la clienta.

| Pantalla | Acción | Lugar | Queda |
|---|---|---|---|
| Cotizar | Desde un ramo | pantalla | La lista de ramos |
| Desde un ramo | Elegir el ramo | pantalla | El editor |
| Ajustar la cotización | La clienta en «Para: …» y «Ver para enviar» | dato | La tarjeta |
| Lista para enviar | «Compartir» en el pie y, al volver de la app elegida, «Ya aceptó» en el mismo lugar (P-51) | dato | Aceptada, con «Deshacer» y «Apartar pedido» |

- Viaja: el ramo y la clienta.
- Salida: ‹ Atrás en cada paso y, ya enviada, a Cotizar; el borrador se guarda solo y «Descartar» pide confirmar.

**F-02 Ajustar la receta y fijar el precio.** Todo ocurre en el editor, sobre el dato:
- − y + por flor, con la cantidad escrita entre ellos; el − desde un paso quita la flor y el aviso ofrece «Deshacer» 5 s;
- «Cambiar» al tocar el nombre de la flor, en una hoja con las alternativas del ramo primero;
- el precio de la cotización arriba, con «Te cuesta · ganas» debajo, y las tarifas de la regla en chips de un toque con su porcentaje real («Al 100 %», «Al 69 %»);
- «Precios de temporada», un interruptor que solo aparece si algún insumo tiene precio de temporada;
- el motivo, en chips, cuando el precio baja de lo habitual;
- «Mostrador» arriba a la derecha oculta costo, ganancia, tarifas y temporada para enseñar la pantalla a la clienta, y muestra el anticipo para apartar (P-50).

El recorrido de Edge (`test-price-flow.mjs`, P-50) mide 8 toques en el caso usual y 16 en el largo: quitar Eucalipto, de 3 varitas, cuesta tres «−», donde P-03 lo quitaba de un toque.

**F-03 Cotizar un ramo especial.** Empieza en Cotizar › «Ramo especial», o en «Armar uno desde cero» de Por presupuesto (#49, P-09 variante A).

| Pantalla | Acción | Lugar | Queda |
|---|---|---|---|
| Cotizar | Ramo especial | pantalla | Las flores e insumos del catálogo, con un buscador |
| Ramo especial | Buscar y poner la cantidad | dato | Lo elegido sube al entrar o al buscar, nunca bajo el dedo; el pie suma al 100 % |
| Ramo especial | «Seguir» | pantalla | El editor al 100 %, ligado a la regla |
| Ajustar la cotización | La clienta en «Para: …» y «Ver para enviar» | dato | La tarjeta con la lista de flores |

- La app no elige flores ni propone cantidades. Desde Por presupuesto, el pie dice «Quedan $…» o «Te pasas $…» y el monto viaja hasta la cotización guardada.
- La tarjeta lleva lo que la clienta ve en el ramo (flores, surtidos y follaje) con su cantidad, sin precios ni insumos. «Cambiar la lista de flores» la corrige antes de enviar, y al enviar se guarda la lista que vio la clienta (revisión nube #49, B1).
- Salida: ‹ Ramo especial conserva lo elegido; − baja hasta 0 y la flor deja de contar; + la devuelve en su lugar. Nada se guarda antes de «Seguir». Sin foto (#92) ni cargos libres.
- Toques estimados con el código: 15 en el caso usual y 19 en el largo, que suma cambiar el nombre y «Guardar como ramo nuevo». Falta medirlos con el recorrido.

**F-04 Cotizar por presupuesto.** Empieza en Cotizar › «Por presupuesto» (#48, P-09 variante A).

| Pantalla | Acción | Lugar | Queda |
|---|---|---|---|
| Cotizar | Por presupuesto | pantalla | El monto, vacío y con el teclado abierto |
| Por presupuesto | Escribir el monto | dato | Debajo, los ramos que entran, del más cercano al más lejano, con «ganas» y el último precio cobrado |
| Por presupuesto | Elegir el ramo | pantalla | El editor con el monto o el 100 %, lo que sea menor, y «Presupuesto» |
| Por presupuesto | Ninguno entra: elegir uno de los 3 más cercanos | pantalla | El editor al 100 % con «te pasas», que baja al quitar flores |
| Ajustar la cotización | La clienta en «Para: …» y «Ver para enviar» | dato | La tarjeta |

- Entra un ramo, y cada tamaño por separado, si el monto alcanza su precio más bajo de la regla **sin promociones**. Se cobra el monto o el 100 %, lo que sea menor; nunca menos que la regla.
- Viaja: el monto (`budgetCents`) hasta la cotización guardada y a «Hacer otra versión»; el ramo y su tamaño.
- Salida: ‹ Por presupuesto conserva el monto y la lista; − y + se revierten entre sí y quitar una flor ofrece «Deshacer». Nada mueve dinero ni borra.
- Toques estimados con el código: 8 en el caso usual y 10 en el largo. Falta medirlos con el recorrido.

**F-05 Enviar y dar seguimiento.** En la tarjeta, el único botón lleno está en el pie, junto al precio y el anticipo, y es siempre el siguiente paso: «Compartir», «Ya aceptó» y «Apartar pedido»; lo demás vive en «⋮» y sus hojas (P-51). Después se vuelve desde «Ver cotizaciones», que abre en «Pendientes» con el título como filtro (P-34):
- «Compartir» pasa a «Por responder» al volver de la hoja de compartir. Android no dice si la mandó o cerró la hoja, así que la app tampoco lo afirma. El aviso dice «Quedó por responder.» con «Deshacer» de 5 s. Solo si la hoja no abrió, o si el navegador avisa que se cerró, sigue «Lista para enviar»;
- «Ya la mandé», en «⋮», la anota cuando salió por otro medio, con su sonido; justo después de «No la mandé» pregunta en una hoja y la deja como estaba, sin cambiar su fecha ni su vigencia;
- «No la mandé» la regresa a borrador mientras nadie conteste, sin temporizador: como «Deshacer» del aviso al compartir y, después, en «⋮». Si los precios cambiaron, queda «Por revisar» y el botón es «Ajustar la cotización»;
- «Ya aceptó» y «No le interesó» ofrecen «Deshacer»; la respuesta se guarda al salir, al seguir o al pasar la app a segundo plano;
- «No le interesó», «Compartir otra vez», «Hacer otra versión», «No la mandé» y «Cancelar cotización» viven en «⋮»; cancelar pide confirmar en una hoja (P-51);
- «Hacer otra versión» crea un borrador y es el botón principal cuando ya venció.

El caso usual cuenta 3 toques: «Ver para enviar», la clienta y «Compartir». El largo cuenta 10: además, volver a Cotizar, «Ver todas», filtrar, abrir la cotización, hacer otra versión y regresar. Cuando la clienta contesta, de Cotizar a «Apartar el pedido» son 3.

**F-06 Apartar el pedido.** «Apartar el pedido», en la cotización aceptada, abre el formulario con la fecha vacía. Desde Pedidos, la fila «Apartar un pedido ›», con «N cotizaciones aceptadas sin pedido», junto a «Venta en tienda» y sobre la lista (P-41), abre «Aceptadas» sin las que ya tienen pedido y vuelve con ‹ Pedidos; sin aceptadas lleva a Cotizar. De Pedidos al formulario son 3 toques, antes 6 por Cotizar, «Ver cotizaciones» y el filtro (P-37). En el editor, «Ver para enviar» es el primario del pie, junto al precio y la ganancia (P-50). Apartar es una sola pantalla (P-52): la fecha en chips («Hoy», «Mañana», el día siguiente u «Otra fecha…» en una hoja), la hora escrita si se acordó, la entrega en segmentos y el anticipo en chips con su cifra, ya en el sugerido. El pie dice «Faltará $X» y su único botón, «Apartar con $X» o «Apartar sin anticipo», se enciende cuando la fecha y los datos requeridos son válidos y, mientras no, dice por qué. Al guardar se abre el detalle con «Pedido apartado». Antes de guardar, ‹ Cotización con datos escritos pide en una hoja «Descartar el pedido» o «Cancelar». Después, el detalle permite corregir o cancelar y anular un pago desde su historial.

El caso usual cuenta 3 toques desde la cotización aceptada: «Apartar pedido», la fecha y «Apartar con $X», con el anticipo sugerido y efectivo ya elegidos. El largo cuenta 19 con otra fecha, hora, envío, turno, zona, domicilio, referencias, teléfono, destinataria, tarjeta, otro importe y forma de pago. Estimados con el código (P-52); falta medirlos con el recorrido.

**F-06b Venta en tienda.** Desde Pedidos, se toca «Venta en tienda», se elige el ramo y se toca «Registrar venta pagada y entregada». La pantalla muestra total, pago completo, forma de pago y «Ya entregado». El caso usual cuenta 3 toques con efectivo. El largo cuenta 8 al cambiar la forma y capturar nombre y nota de pago. Se abre el detalle con saldo cero. La venta entregada sale de los pendientes y se puede buscar por folio. Desde el detalle se corrige el estado con motivo y se puede anular el pago con confirmación.

**F-07 Cobrar.** Ocurre dentro del detalle del pedido:
1. «Anotar pago»;
2. el importe, o «Liquidar restante»;
3. «Guardar pago».

Al guardar, la hoja se cierra y el saldo actualizado queda en el detalle. El recorrido largo abre también «Fecha y nota del pago», cambia la fecha y escribe una nota. Un pago se anula desde «Historial de pagos», con «Confirmar anulación».

**F-08 Agenda y detalle.** En Pedidos, el título elige el día: Hoy, Mañana, Próximos días o Cancelados. También hay búsqueda. El detalle reúne:
- la hora y quién recoge o recibe, arriba;
- el estado en tres pasos y su acción siguiente en el pie fijo;
- el saldo y los pagos;
- los datos de la recolección o del envío; en un envío, el teléfono de quien recibe con «Llamar» y «Escribir» y el costo de envío (#260);
- la receta;
- el historial;
- el comprobante;
- «Cancelar pedido».

**F-09 Armar, entregar y comprobante.** La acción siguiente cambia con el estado:
1. «Empezar a armar»;
2. «Marcar listo para recoger»;
3. «Marcar entregado» abre la hoja. Con saldo ofrece «Cobrar ahora», «Entregar con saldo pendiente» y «Volver». Tras cobrar, se vuelve a la hoja de entrega.

El caso usual desde el detalle es armar, marcar listo, abrir la hoja y confirmar (4). El largo cobra el saldo propuesto antes de confirmar y abre y comparte el comprobante (8). Son conteos del código para una recolección con los datos de entrega ya puestos. «Volver a un estado anterior» permite corregir el estado con motivo.

**F-09b Cancelar un pedido.** «Cancelar pedido» abre una hoja desde la última fila del detalle. Pide qué pasa con el anticipo y «Confirmar cancelación». El pedido sale de la agenda y aparece en «Cancelados».

**F-10 Clientas.** En Clientas se busca por nombre o teléfono y se abre a quien ya está. Si no está, «Crear «nombre»» con lo buscado, o «Agregar clienta», abre sus datos: nombre, teléfono, por dónde te contacta y una nota. Nada se guarda hasta «Guardar», y salir con algo escrito ofrece guardarlo, descartarlo o seguir. Si el teléfono ya está en otra ficha, la pantalla dice de quién es y su botón pasa a «Usar la ficha de …». Un nombre igual, o un teléfono que sin su «+» es de alguien, avisa y deja guardar. La ficha (#416) tiene «Llamar» y «Escribir»: sin teléfono se apagan y una línea dice por qué, y «Escribir» pregunta si por WhatsApp o por mensaje de texto, salvo que ya se anotó que contacta por WhatsApp. Siguen la nota, el Club Florece en un renglón («3 de 8»), sus pedidos y sus cotizaciones, con qué fue y cuándo. El caso usual son 4 toques (pestaña, ficha, escribir, por dónde), el largo 13 y una clienta nueva, 7 hasta cotizar. «Nueva cotización» lleva a F-01. El renglón del Club (#199, P-28) abre una hoja con la tarjeta de 8 d'tallitos y por qué cada pedido suma o no. Con 8 de 8, «Canjear d'tallito sorpresa» abre la tarjeta siguiente en 0 de 8 y ofrece «Deshacer» mientras el regalo no se entregue; el canje se guarda solo en ese teléfono hasta que exista su registro de sincronización.

**F-11 Catálogo.** Tiene dos vistas, «Ramos» y «Flores e insumos», cada una con su buscador y un solo botón al pie: «Agregar ramo» o «Agregar flor o insumo» (#416). Los ramos van en cuadrícula, con foto vertical, nombre y precio; si sus tamaños cambian el precio, dice «Desde». Las flores e insumos van en renglones, con lo que cuesta cada pieza. Buscar también encuentra lo que ya no se ofrece y, si no hay nada, ofrece «Crear «…»» con lo escrito. Al final de cada lista, «Archivados» o «Ya no se ofrecen» abre una hoja con «Ofrecer». «Cargar desde Excel», al final de Flores e insumos, abre el selector del sistema y llega a una sola pantalla con el plan: cuántas flores e insumos entran, las filas por corregir con su nombre y «Así se van a cargar», con un único botón en el pie («Cargar 11 flores e insumos»). Si se cancela el selector, la misma pantalla ofrece elegir otro archivo, el catálogo completo o pegar las celdas. Al cargar, Catálogo pasa a Flores e insumos con lo nuevo primero y marcado «Nuevo», «Deshacer» arriba y «Agregar» en cada fila que quedó fuera, que abre la ficha con el nombre puesto. La ficha de una flor o un insumo pide nombre, cómo se cuenta, cuántas piezas trae el paquete y su precio; foto, tipo, precio en temporada, ganancia, otros nombres y nota van en «Más detalles». «Guardar» está siempre al pie, dice qué falta y avisa cuántos ramos cambian de precio. La ficha del ramo muestra foto, nombre, precio, receta y tamaños; cada renglón se toca y se cambia en su hoja. Con cambios, el pie dice «Guardar» y la ficha se queda abierta. El ⋮ de cada ficha guarda dejar de ofrecer y borrar, que pide confirmarlo. Al salir de una ficha con cambios, con «‹» o con «atrás» del teléfono, una hoja ofrece «Guardar», «Descartar» y «Seguir editando»; cambiar de pestaña la deja como está. La carga desde Excel a medias pregunta «Descartar la carga» o «Seguir con la carga». Un ramo nuevo sin nada escrito sale sin preguntar. En un teléfono sin cuenta y sin ramos, Ramos dice «Tu catálogo del taller está en tu cuenta», con «Entrar con mi cuenta», que abre Ajustes › Cuenta, y «Empezar uno aquí», que abre un ramo nuevo (P-31).

**F-11b Cotizar desde la ficha del ramo.** «Cotizar este ramo» es el botón fijo al pie de la ficha y abre el editor, que sigue como F-01. Con cambios sin guardar, el pie dice «Guardar» y, al guardar, vuelve «Cotizar este ramo». Sin cambios siguen siendo 3 toques.

**F-12 Precios y Calcular porcentaje.** El camino es Ajustes › «Precios y descuentos». Ahí un precio se edita, se quita con «Deshacer» o se agrega con «Calcular porcentaje». Todo se guarda con «Guardar precios». «Descartar cambios» deja «Deshacer» en su lugar hasta salir de Precios o empezar otro cambio. La primera vez que Precios se puede editar, sin otro aviso pendiente, el tutorial de P-39 (#352) usa su ramo («Con tu ramo … · te cuesta», «Cambiar» abre en su lugar hasta 5 ramos): al tocar un precio, una línea dentro de la fila elegida, entre la fila y la regla, dice de dónde sale y cuánto le queda; al soltar la regla, en cuánto queda, con «Entendido». No guarda nada por ella. Sin cuenta no aparece sola ni se marca.

**F-13 y F-13b Clave y cuenta.** Desde P-30 la app abre directo; la clave existe solo si se activa «Máxima seguridad» en Preferencias, y un navegador que ya tenía clave la conserva. Con ella, se entra escribiéndola. «Olvidé mi clave» pide «Borrar lo de este navegador» o «Cancelar». «Cuenta» (antes «Tu cuenta y este teléfono», P-21) vincula la cuenta y muestra los avisos. Sin cuenta, arriba elige entre «Iniciar sesión» y «Crear cuenta» (la fila de Ajustes ya dice «Sin cuenta»); crear pide nombre, correo y la contraseña dos veces, y deja la solicitud esperando a una administradora: nadie entra solo con el enlace. Mientras entra o crea cuenta, la pantalla es solo esa tarea: una línea de ayuda, y el aviso que produce el botón va debajo de él. Con cuenta, arriba van su nombre, su rol, lo que puede cambiar y, si es colaboradora, lo que cambia una administradora, «Cambiar de cuenta» y «Cerrar sesión» (con ventana; lo no enviado queda apartado como en P-13). Una administradora ve «Personas» (P-22): quién espera, con «Aprobar a …» y «Rechazar», y cada persona con «Cambiar permisos» y «Quitar acceso» (con ventana), menos ella misma; la fila «Cuenta» de Ajustes dice cuántas esperan. «Borrar mi cuenta…» va al final, pide la contraseña y la ventana de la casa con «Conservar» primero; la última administradora no puede borrarse ni quitarse. Si entra otra cuenta y el teléfono tiene algo sin enviar, el formulario se pliega y aparece la decisión (P-13): «Volver a la cuenta anterior», que pide su contraseña ahí mismo, o «Dejar pendiente y entrar», que lo deja aparte en el teléfono; «Entrar con otro correo» la cierra sin cambiar nada. En un teléfono sin cuenta con algo hecho sin cuenta, la ayuda lo nombra («En este teléfono, sin cuenta: 1 clienta.») y entrar abre bajo el botón la ventana de la casa con «Llevarlo a mi cuenta» (P-43: clientas, cotizaciones, pedidos, pagos y fotos pasan como el teléfono nuevo; los precios no, y la ventana lo dice), «Seguir sin cuenta» y «Borrar de este teléfono y entrar» (P-40). Lo apartado queda en «Sigue solo en este teléfono», con cuánto espera y el correo oculto. «Entrar con esa cuenta» pide su contraseña, y también su correo si el teléfono se vinculó antes de esta versión y no lo guardó. Con eso se envía o, con la ventana de la casa y «Conservar» primero, se borra. Si otra cuenta está dentro con trabajo propio sin enviar, la decisión ofrece «Seguir en la cuenta que usas ahora» en lugar de volver. Lo que una restauración le quitó a una cuenta se aparta con ella y solo se ve cuando entra su dueña (D-056), sin «Borrar …» hasta que el teléfono lea su cuenta (m3); si su fila solo trae eso, dice «Entrar y verlo» y «Borrar sin verlo», porque no hay nada que enviar; lo que el servidor ya había rechazado vuelve a «por revisar» (D-055). Si el dispositivo apartado fue revocado, la cuenta entra como un dispositivo nuevo, lo apartado se borra al terminar el cambio y se le dice (D-054); si el cambio no termina, no se borra nada.

**F-13 Primer uso (P-32, #137).** La primera vez en un teléfono sin cuenta, la app abre en la bienvenida; se vuelve a ver desde Ajustes › Ayuda. La clave sigue existiendo solo con «Máxima seguridad» (P-30).

| Pantalla | Acción | Lugar | Queda |
|---|---|---|---|
| Bienvenida | «Entrar con mi cuenta» | dato | Correo y contraseña en su lugar; la banda del logo se pliega |
| Bienvenida | Correo, contraseña (con «Mostrar») y «Entrar»; si no la recuerda, «Olvidé mi contraseña» y «Enviarme el enlace» | dato | La cuenta vinculada y Cotizar con un solo aviso, «Empieza aquí» |
| Cotizar | «Desde un ramo», junto al aviso | pantalla | La lista de ramos, la primera acción real; el aviso se va |

- Toques: usual 5; largo 7, con «Olvidé mi contraseña» y «Enviarme el enlace» antes de entrar. Contados en el recorrido de Edge `scripts/test-first-run.mjs`.
- Viaja: el correo y la contraseña de su cuenta.
- Salida: «Cancelar» cierra el formulario; «Usar sin cuenta, solo en este teléfono» entra sin cuenta (P-31); «Entendido» quita el aviso.
- Estado final: dentro de la app, en Cotizar.

**F-14 Fechas especiales.** «Fechas especiales» vive en Ajustes › Preferencias, al final, desde P-21 (antes era la última fila de Ajustes): un interruptor general y una lista donde cada fecha tiene el suyo. «Agregar fecha» abre una hoja corta con nombre y día, y se guarda con «Guardar fecha». El recordatorio abre Precios con la promoción preparada. Cuesta 4 toques: «Agregar fecha», nombre, día y «Guardar fecha». Solo las fechas que ella agregó tienen «Quitar fecha», con «Deshacer» en su línea mientras haya lugar para devolverla. Las de México no se quitan: se apagan, y si les cambió el día, «Volver al …» lo devuelve. Desde P-29 ronda 2, con el general apagado la lista, «Ver tus N fechas» y «Agregar fecha» se ocultan (el largo suma 1 toque: encender el general); encendido, cada fecha muestra su día en gris, apagada o no, y plegada se ven las 3 próximas que avisan. Apagar una no mueve la lista. «Día de la Mujer» ya no viene entre las de México.

**F-15 Reglas, Preferencias y Ayuda.** Son filas de Ajustes que llevan a su pantalla y vuelven con ‹ Atrás. En Preferencias, el interruptor «Máxima seguridad» (P-30, apagado por defecto) abre una hoja corta: activarla pide una clave nueva dos veces; quitarla, la actual. En el teléfono confirma con huella o PIN. Ningún cambio toca los datos. Ayuda reúne «Volver a ver» (P-39): «Bienvenida» y «Cómo sale el precio», que abre Precios con su línea desde el paso 1 sin cambiar la marca de visto.

**F-16 Recuperar lo que no se guardó.** Un pedido que la cuenta no tomó, porque se borró o cambió su cotización o por otro rechazo, sigue completo en el teléfono, y su anticipo sale en «Pagos por revisar» para anotarlo en el nuevo. Se recupera desde Pedidos, con «Recuperar en una cotización», o se descarta con «Sí, descartar». En Cuenta, cada ficha tiene un solo aviso. Se quita con «Quitar aviso». «Borrar …» toma su lugar solo cuando la cuenta nunca tuvo ese registro, no le queda otro aviso ni cambio por enviar y nada más lo usa, como una cotización que nombra a esa clienta; entonces se borra de este teléfono. Las dos dejan «Deshacer» hasta salir de Cuenta. Precios y reglas nunca se borran. Si la cuenta volvió a una copia anterior, «Se perdió al restaurar tu cuenta» lista lo que solo quedó en este teléfono, cada registro con lo que ella escribe en la app y solo tiene esa copia, para recapturarlo: de un pedido, también la tarjeta, el teléfono de quien recibe, las referencias, la zona, quién recoge y la receta; de una cotización, su estado, tamaño, receta, si usa precios de temporada, el precio, el monto de la clienta cuando vino «Por presupuesto» y el texto para la clienta; de un ramo, su receta con las opciones de cada línea; de un insumo, su precio, sus unidades y los nombres de «También le dicen»; de un pago, su nota; de un ajuste, lo que cambió. Lo que esta versión no deja escribir y lo que la app llena sola no se muestra. Su acción dice «Borrar …» con su nombre y «Solo está en este teléfono.», porque borra la única copia. Si la cuenta tiene ese registro en otra versión, la fila dice dónde compararla (un ajuste, en Precios y descuentos, Reglas de tus cotizaciones, «Ajustes › Reglas de tus cotizaciones › Días y horas de envío», «Ajustes › Reglas de tus cotizaciones › Zonas de envío» o Ajustes, según lo que cambió; con turnos, fechas sin envío o zonas, también los muestra) y su acción es «Quitar la copia de …», que borra solo la versión de este teléfono. Mientras el teléfono no haya leído la cuenta completa tras restaurar, la fila de lo que no tiene dice «Falta revisar si tu cuenta lo tiene: conéctate y toca «Guardar todo ahora».», sin acción; si la pantalla muestra el formulario para entrar (sin cuenta o con la contraseña vencida), dice «… escribe tu correo y contraseña y toca «Entrar con mi cuenta».». Si arriba está la pregunta «Esta cuenta es otra», dice «Falta revisar si tu cuenta lo tiene: primero contesta «Esta cuenta es otra», arriba.», porque «Guardar todo ahora» espera esa respuesta. Las dos dejan «Deshacer» hasta salir de Cuenta ([P-18](11-galeria.md), #262). Un pedido que ya no existe muestra un aviso y «Volver».

**F-17 Guardar como ramo nuevo.** Está en «⋮» de la tarjeta lista para enviar y lleva la receta ajustada al Catálogo. Cuesta 3 toques: «⋮», «Guardar como ramo nuevo», que abre una hoja con el nombre ya escrito, y «Guardar» (P-51).

**F-18 Turnos, días sin envío y zonas.** P-11, [#95](https://github.com/IgnacioBarEsp/maca-cotizador/issues/95), B′ con las rondas 2 y 2b. Reglas tiene dos filas nuevas: «Días y horas de envío» y «Zonas de envío». La semana va primero y cada día nombra sus turnos o dice «Sin envío». Un día se cambia solo en su hoja: un interruptor por turno, «Agregar turno» y «Copiar a otros días», que deja los días elegidos iguales al de origen y nombra antes del toque lo que cada uno deja de tener. La hoja del turno cambia nombre y horas. Si hay pedidos apartados, las horas nuevas crean un turno nuevo y esos pedidos conservan las que se les prometieron; si una fila anterior de ese turno ya tenía esas horas, vuelve ella en lugar de crear otra. «Apagar turno» siempre se puede; «Quitar turno» solo aparece si ningún pedido lo usa. Las fechas sin envío y las zonas se quitan con «Deshacer» en su línea. Si el otro teléfono cambió el mismo turno o la misma zona, queda una pregunta bajo su fila: «Conservar la otra» o «Usar la mía». Cuesta 6 toques en el caso usual y 16 en el largo, contados en el código.

**F-19 Ver resultados de la temporada.** [#66](https://github.com/IgnacioBarEsp/maca-cotizador/issues/66), ronda 2 (variante C2, programada en `SeasonResultsScreen`). La entrada es una fila de Pedidos bajo el día, «Resultados de San Valentín ›» hasta abril y «Resultados de Día de las Madres ›» desde mayo (la última temporada que empezó). La pantalla lee de arriba abajo: la temporada (fila con ▾ y sus fechas de entrega), «$41,850 · 22 pedidos» con «Además, $X en N por apartar» como primera fila de estado, «¿Cómo van los pedidos?» con una fila por estado y «¿Cuántas cotizaciones se aceptaron?» con «19 de 31 enviadas» (el porcentaje solo desde 10 enviadas). «Vendido» cuenta desde Apartados; la temporada se mide por la fecha de entrega. La temporada se cambia en una hoja corta: San Valentín, Día de las Madres u Otra con sus dos fechas y «Listo». Con 0 pedidos dice «Sin pedidos en estas fechas» y ofrece «Cotizar un ramo». Cuesta 2 toques (Pedidos y la fila) y 6 en el caso largo con «Otra» y sus fechas. No hay tiempo de cotizar: D-052 canceló el cronometraje. Cada fila de estado abre, dentro de Resultados, la lista de sus pedidos en la temporada, y cada pedido abre su ficha; la fila de cotizaciones todavía no lleva a ningún lado. En código el grupo «En preparación» se llama «Armando», la palabra de la casa. Ajustes ya no tiene entrada ([prototipo](propuestas/prototipo-resultados-66.html), [ronda 1](propuestas/resultados-66-ronda1.md), [capturas reales](propuestas/resultados-66-real-normal.png)).

## Acciones que borran o mueven dinero

Una acción entra aquí si su etiqueta empieza con uno de los verbos de `GUARDED_VERBS`, en `product/app/src/flows/contract.ts`: Borrar, Quitar, Eliminar, Anular, Descartar, Restaurar, Salir sin guardar, Cancelar pedido, Cancelar cotización, Liquidar, Pagó todo, Guardar pago, Guardar venta, Confirmar pedido, Olvidé mi clave y Canjear. Una acción con otro verbo se agrega a esa lista en el mismo change.

El registro declara 57. Cada una tiene una vuelta atrás:

| Vuelta atrás | Cuántas | Ejemplos |
|---|---|---|
| Confirmar en su lugar | 27 | «Anular pago», «Cancelar pedido», «Borrar ramo», «Descartar» al salir de una ficha, «Descartar captura», «Borrar mi cuenta» y «Quitar acceso» (P-21, P-22), «Borrar de este teléfono y entrar» (P-40); y las dos muestras destructivas de la vitrina del sistema base, que abren `ConfirmSheet` (P-45) |
| «Deshacer» | 15 | «Quitar» una foto de referencia (P-26), quitar un precio, «Descartar cambios» de Precios, «Quitar fecha», «Quitar aviso», «Borrar …» y «Quitar la copia de …» de Cuenta, «Quitar turno», «Quitar zona» y «Quitar» de una fecha sin envío (F-18), y «Canjear d'tallito sorpresa» del Club Florece (P-28) |
| Sin guardar hasta otra acción | 7 | «Liquidar restante», los «Quitar» de la ficha del ramo y la × «Borrar búsqueda» del buscador del sistema base (P-45) |
| Inversa a la vista | 8 | − y +, también el selector − y + del sistema base (P-45), cuyo − en la receta del editor quita la flor con «Deshacer» en el aviso (P-50); «Deshacer la carga»; «Quitar la clave» de «Máxima seguridad» (P-30), que se vuelve a activar; «Guardar pago», que se anula; «Guardar venta», que se anula en el detalle; y «Apartar con $X» y «Apartar sin anticipo» de Apartar (P-52), que se anulan o se cancelan en el detalle |
| **Sin vuelta atrás** | 0 | — |

De las cuatro que quedaban sin vuelta atrás para [#141](https://github.com/IgnacioBarEsp/maca-cotizador/issues/141), tres tienen «Deshacer» desde P-07 ([#256](https://github.com/IgnacioBarEsp/maca-cotizador/issues/256)): «Quitar fecha», «Quitar aviso» y «Descartar cambios» de Precios. La cuarta, «Restaurar fechas de México», ya no existe: cada fecha de México se apaga con su interruptor. «Borrar …» de Tu cuenta es nueva en P-07 y nace con «Deshacer».

## Auditoría histórica del 9 de diciembre

Fuente: el recorrido de la fase A de alma v2 (#127), hecho en la mañana del 9 de diciembre. Repetido esa noche, dio los mismos toques.

| Flujo | Toques | Pantallas | Callejón | Dos caminos | Acción lejos de su dato | Sin vuelta atrás |
|---|---|---|---|---|---|---|
| F-01 y F-05 | 10 · 11 | 4 | — | «Compartir» y «Ya la envié» llevan las dos a «enviada» | En la tarjeta, la acción principal es «Compartir» y no el siguiente paso; el Atrás de la tarjeta cambia de destino al enviar | — |
| F-02 | 10 | 1 | — | — | Los precios de la florista viven dentro de «Precios de temporada · No»; para quitar una flor hay que bajar al final | — |
| F-06 | 6 | 2 | — | — | La fecha llega con el día de hoy y se confirma en dos toques | — |
| F-06b | 7 + 4 | 4 | La venta queda abierta y en la agenda | Usa el asistente de Apartar | — | — |
| F-07 | 3 · 6 | 1 | — | — | La hoja se cierra al guardar y muestra el saldo actualizado en el detalle | — |
| F-08 y F-09 | 2 · 5 y 4 · 8 | 2 | — | — | El pie conserva su posición y la entrega con saldo pide una decisión en la hoja | — |
| F-09b | 3 · 5 | 2 | — | — | — | — |
| F-10 | 4 · 15 | 2 | Una ficha a medias se queda como duplicada | — | — | — |
| F-11 | 8 · 21 | 4 | — | — | Cargar el Excel son tres pasos para una decisión, y el resultado no se ve | — |
| F-12 y F-14 | 3 · 5 | 3 | — | Fechas especiales rompe la familia de Ajustes | — | «Quitar fecha», «Restaurar fechas de México» y «Descartar cambios» |
| F-13, F-13b, F-15, F-16, F-17 | 1 a 5 | 1 a 3 | — | — | — | «Quitar aviso» |

Además, en toda la cadena de la cotización al pedido, el mismo ramo cambia de dibujo de una pantalla a otra y los nombres no coinciden.

### Los 5 flujos que más cuestan

Orden: primero los que dejan a la florista perdida o con un dato mal, y luego por toques.

1. **F-08 y F-09, el detalle del pedido.** P-01 lleva la hora, quién recoge y el estado arriba y fija la acción siguiente. Lo cruzan F-06, F-06b, F-07, F-09 y F-09b.
2. **F-07, cobrar.** P-01 cierra la hoja tras guardar y deja el nuevo saldo junto a la ficha.
3. **F-06b, venta en tienda.** La auditoría midió 7 toques más 4 para cerrar. P-02 cierra la venta en 3 toques con efectivo desde Pedidos.
4. **F-06, apartar.** La auditoría encontró que se podía confirmar con el día de hoy precargado. P-02 conserva 6 toques para el caso usual y exige escribir la fecha.
5. **F-02, el precio.** Los precios de la florista se esconden en una fila con otro nombre, y quitar una flor obliga a bajar hasta el final. P-03 deja los precios de la regla a la vista bajo el precio final y «Quitar» en cada línea, con 6 toques en el caso usual y 15 en el largo.

Los siguientes por toques eran F-11 (21) y F-10 (15). P-04 (#245) lleva F-11 a 3 · 9: la carga es una pantalla con una decisión y el resultado se ve marcado en el catálogo. P-05 (#250) lleva F-10 a 4 · 13 y ya no deja una ficha a medias: buscar encuentra o crea, y la ficha nace solo con «Guardar clienta». P-06 (#253) lleva F-01 a 9 y F-05 a 3 · 10: el botón de la tarjeta es siempre el siguiente paso y nada afirma un envío que el teléfono no puede confirmar. P-07 (#256) lleva F-14 a 4 toques y da «Deshacer» a tres de las cuatro acciones de F-12, F-14 y F-16 que no tenían vuelta atrás; la cuarta, «Restaurar fechas de México», desaparece.

**Por dónde empezar el rediseño:** por el detalle del pedido (1 y 2). Tres de los cinco flujos pasan por esa pantalla, y la venta completa la cruza tres veces. Ya tiene su prueba en frío fallida en #204 (E-037). Se rediseña por delegación, con su número en la [galería](11-galeria.md) para que Ignacio lo cambie cuando quiera (#127, #141, #227).
