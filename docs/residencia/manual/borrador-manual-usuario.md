# Manual de MACA para floristas (borrador)

Borrador para el issue #68. Está escrito según el código de `main` del 11 de diciembre de 2026 (commit `715a1b0`, app versión 0.5.0).

- Los nombres de botones y pantallas están copiados del código.
- Todos los nombres de clientas, ramos y precios son inventados.
- **[VERIFICAR]** marca lo que no se pudo confirmar en el código. Hay que revisarlo en el teléfono. Son dos:
  1. 6: cómo se avisa de una versión nueva y desde dónde se instala (lo deciden Ignacio y MACA).
  2. 6: a quién avisar si la app falla (lo deciden Ignacio y MACA).
- **[CAPTURA]** marca dónde va una foto de pantalla. Según #144: capturas reales de la v0.4.0 o posterior, con datos ficticios.
- **Cotizar** y la mayor parte de **Ajustes** quedan como **pendientes**, porque están cambiando. Solo se escribió su índice.

---

## Índice

0. Antes de empezar
   - 0.1 Las cinco pestañas
   - 0.2 Entrar a MACA
   - 0.3 Palabras que vas a ver
1. Cotizar **(pendiente)**
2. Pedidos
   - 2.1 Ver los pedidos del día
   - 2.2 Apartar un pedido desde una cotización aceptada
   - 2.3 Registrar una venta en tienda
   - 2.4 Leer el detalle de un pedido
   - 2.5 Cobrar un pago
   - 2.6 Armar y entregar
   - 2.7 Mandar el comprobante
   - 2.8 Cancelar un pedido
   - 2.9 Regresar un pedido a un paso anterior
   - 2.10 Pedidos y pagos por revisar
   - 2.11 Avisos de pedidos en el teléfono
3. Clientes
   - 3.1 Buscar a una clienta
   - 3.2 Agregar una clienta nueva
   - 3.3 Cambiar los datos de una clienta
   - 3.4 Escribir, llamar o cotizar desde su ficha
   - 3.5 Qué dicen las cifras de la ficha
4. Catálogo
   - 4.1 Qué hay en Catálogo
   - 4.2 Agregar una flor o insumo
   - 4.3 Cambiar, apagar o borrar una flor o insumo
   - 4.4 Cargar tu lista desde Excel
   - 4.5 Crear un ramo
   - 4.6 Cambiar, apagar o borrar un ramo
   - 4.7 Cotizar desde la ficha del ramo
5. Ajustes
   - 5.1 Precios y descuentos
   - 5.2 Fechas especiales **(pendiente)**
   - 5.3 Reglas de tus cotizaciones **(pendiente)**
   - 5.4 Preferencias **(pendiente)**
   - 5.5 Tu cuenta y este teléfono **(pendiente)**
   - 5.6 Ayuda **(pendiente)**
6. Si algo sale mal

---

## 0. Antes de empezar

### 0.1 Las cinco pestañas

Abajo de la pantalla hay cinco pestañas:

| Pestaña | Para qué sirve |
|---|---|
| **Cotizar** | Hacer una cotización y mandarla a la clienta. |
| **Pedidos** | Ver lo que hay que entregar, cobrar y marcar entregado. |
| **Clientes** | Buscar a una clienta, ver su historial y llamarle o escribirle. |
| **Catálogo** | Tus flores, insumos y ramos con sus precios. |
| **Ajustes** | Tus precios, fechas especiales, reglas y preferencias. |

[CAPTURA: barra de pestañas]

Para regresar, toca la flecha **‹** de arriba. Junto a ella dice a dónde regresas, por ejemplo **‹ Catálogo**.

### 0.2 Entrar a MACA

**En el teléfono:** MACA usa el mismo bloqueo de tu teléfono. Si ves **«MACA se bloqueó»**, toca **«Desbloquear»** y pon tu huella o tu PIN.

**En el navegador (computadora):** MACA usa una clave tuya.

1. La primera vez sale **«Bienvenida a MACA»**.
2. Escribe tu clave en **«Tu clave secreta»**. Debe tener al menos 10 letras o números, y llevar letras.
3. Escríbela igual en **«Escríbela otra vez»**.
4. Toca **«Crear clave y entrar»**.
5. Las siguientes veces sale **«Hola de nuevo»**. Escribe tu clave y toca **«Abrir»**.

Si pasan cinco minutos sin usarla, MACA se bloquea sola. Escribe tu clave otra vez: no se pierde nada.

> **Cuidado con «Olvidé mi clave».** Borra lo guardado en ese navegador, incluidos los cambios que aún no se enviaron. Lo demás vuelve cuando entras con tu cuenta. Antes de borrar, pregunta a tu socia si tiene todo al día.

### 0.3 Palabras que vas a ver

- **Insumo:** cualquier cosa que lleva un ramo: flores, follaje, papel, listón, regalos.
- **Receta:** lo que lleva un ramo y cuánto de cada cosa.
- **Te cuesta:** lo que pagas tú por las flores e insumos de un ramo.
- **Precio de temporada:** el precio de una flor en fechas caras, como San Valentín.
- **Folio:** el número de cada pedido. Sirve para buscarlo y para confirmarlo con la clienta.
- **Anticipo:** lo que la clienta paga para apartar su pedido.
- **Tu socia:** la otra florista que usa la misma cuenta. Lo que guardas, ella también lo ve.

---

## 1. Cotizar (pendiente)

> **Pendiente.** Esta parte está cambiando. Se escribe cuando la pantalla quede fija.

Lo que hay hoy, para no perderlo:

- La pantalla dice **«¿Qué cotizamos hoy?»**.
- La forma de empezar que funciona es **«Desde un ramo»**. «Por presupuesto» y «Ramo especial» dicen **«Muy pronto»**.
- En **«Pendientes»** están tus cotizaciones sin cerrar, y **«Ver todas»** abre todas.
- En **«Ajustar la cotización»** se ajusta la receta y se elige el precio. **«Ver tarjeta»** muestra lo que recibe la clienta.
- En la tarjeta están **«Compartir»**, **«Ya la envié»** y **«Guardar como ramo nuevo»**. Cuando la clienta acepta, **«Convertir en pedido»** lleva a 2.2.

Temas para cuando se escriba:
- cotizar desde un ramo;
- cambiar flores y elegir el precio;
- mandar la tarjeta;
- saber si la clienta aceptó;
- hacer otra versión.

---

## 2. Pedidos

### 2.1 Ver los pedidos del día

1. Toca la pestaña **Pedidos**. Abre en **«Hoy»**.
2. Para ver otro día, toca el título y elige:
   - **«Hoy»**;
   - **«Mañana»**;
   - **«Próximos días»** (después de mañana);
   - **«Cancelados»**.
3. Para buscar un pedido, escribe en **«Clienta o ramo»**. También puedes escribir el folio. Busca en todos los pedidos, aunque sean de otro día o estén cancelados.

Cada fila dice:
- a la izquierda, la hora, o «Sin hora»;
- el ramo y la clienta;
- «Recoge en tienda» o «Envío» con la zona;
- a la derecha, cuánto falta cobrar, o **«Liquidado»** o **«Cancelado»**.

Toca una fila para ver su detalle.

[CAPTURA: Pedidos en «Hoy» con dos pedidos de ejemplo]

**Si no ves nada:**
- «Hoy no hay entregas.» quiere decir que no hay pedidos para hoy. Revisa «Mañana» o «Próximos días».
- Una venta en tienda ya entregada no sale en Hoy. Búscala con su folio.
- Si dice **«Pedidos está en pausa un momento; tus cotizaciones siguen funcionando»**, tu teléfono todavía no termina de recibir lo de tu cuenta. Mientras tanto no puedes apartar pedidos, anotar pagos ni registrar ventas, pero sí cotizar. Pasa sobre todo justo después de entrar con tu cuenta. Para que se quite:
  1. Revisa que tengas internet.
  2. Deja MACA abierta un momento. Se pone al día sola cada pocos segundos, al abrirla y cuando regresa el internet.
  3. Si no se quita, ve a Ajustes › **«Tu cuenta y este teléfono»** y toca **«Guardar todo ahora»**.
  4. Si sigue igual, avisa a Ignacio: puede ser un problema del servidor de la cuenta.

### 2.2 Apartar un pedido desde una cotización aceptada

Ejemplo: Lucía Pérez aceptó el «Ramo Primavera» de $650.

1. En la tarjeta de la cotización aceptada, toca **«Convertir en pedido»**.
2. Se abre **«Apartar el pedido»**.
3. En **«Fecha de entrega · obligatoria»**, escribe la fecha así: **8 de diciembre**. También sirve «8 dic» u «8/12».
4. Si ya acordaron una hora, toca **«Hora»** y escríbela en 24 horas, por ejemplo **15:30**.
5. En **«Entrega»**, elige **«Recoger en tienda»** o **«A domicilio»**.
   - **A domicilio**, además:
     - elige el **«Turno»**;
     - en **«Dirección»**, escribe el **«Domicilio de entrega»** y **«Cómo llegar»**;
     - elige la zona: el **«Costo del envío»** se llena solo, y lo puedes cambiar;
     - escribe el **«Teléfono de quien recibe»**.
6. Si recibe otra persona, escribe su nombre en **«Recibe»**. Si recoge otra persona en tienda, enciende **«Recoge otra persona»**.
7. Si lleva mensaje, toca **«Tarjeta»**, enciende **«Incluir tarjeta»** y escribe el **«Mensaje de la tarjeta»**.
8. En **«Anticipo»**, escribe el **«Importe recibido»** y la forma de pago:
   - **«Efectivo»**;
   - **«Transferencia»**;
   - **«Depósito»**;
   - **«Tarjeta»**.

   Atajos:
   - **«Usar anticipo de $325»** pone el anticipo de tus reglas;
   - **«Pagó todo»** pone el total.
9. Toca **«Confirmar pedido»**.

Se abre el detalle del pedido con el aviso **«Pedido apartado.»**.

**Sin anticipo:**
- Si la clienta no dejó anticipo, puedes confirmar igual. El pedido queda en **«Falta anticipo»**.
- Si quieres confirmarlo sin anticipo a propósito, toca **«Continuar sin anticipo»** y escribe por qué. Así queda **«Confirmado»**.

**Si algo falla:**
- «Escribe la fecha como 8 de diciembre.» → revisa cómo escribiste la fecha.
- «Elige una fecha de entrega de hoy en adelante.» → la fecha ya pasó.
- «Confirmar pedido» no se activa → falta la fecha. A domicilio, revisa también la dirección y el turno.
- «No hay turnos de envío para esta fecha.» → ese día no hay envíos. Con los turnos que trae la app hay envíos de lunes a sábado, y los domingos no. Cambia el día o elige «Recoger en tienda». Los turnos todavía no se pueden cambiar desde la app.
- Si en «Dirección» no ves zonas, escribe el **«Costo del envío»** a mano. La app todavía no trae zonas ni deja agregarlas.
- Si te sales sin confirmar, la app pregunta **«¿Salir sin guardar este pedido?»**. Toca **«Seguir aquí»** para no perderlo.

[CAPTURA: Apartar el pedido con la fecha escrita]

### 2.3 Registrar una venta en tienda

Para cuando alguien compra un ramo en el mostrador, lo paga y se lo lleva.

1. En **Pedidos**, toca **«Venta en tienda»** (abajo).
2. Elige el ramo.
3. Revisa el **«Total»** y la **«Forma de pago»**. Viene en Efectivo; tócala para cambiarla.
4. Si quieres, toca **«Agregar nombre o nota de pago»**.
5. Toca **«Registrar venta pagada y entregada»**.

Sale **«Venta registrada. Pagada y entregada.»**. La venta queda pagada y entregada, con fecha de hoy.

**Si se cortó una venta:** si hoy empezaste una venta del mismo ramo y no se terminó, la app te la muestra con su folio. Elige:
- **«Continuar la venta anterior»**: termina esa venta;
- **«Venta nueva»**: empieza otra.

**Si algo falla:**
- «No pude calcular este ramo. Revisa sus flores e insumos.» → al ramo le falta un precio. Revísalo en Catálogo (4.5).

### 2.4 Leer el detalle de un pedido

De arriba abajo:

1. El ramo con su foto, la clienta y el **folio**.
2. Cuándo (Hoy, Mañana o la fecha), el turno y la hora.
3. Quién recoge o quién recibe.
4. Los pasos **«Armar» · «Listo» · «Entregar»**, y en qué paso va.
5. El saldo:
   - **«Falta cobrar»** con lo que falta, o **«Liquidado»**;
   - «Pagado $325 de $650».
6. **«Datos del envío»** o **«Datos de recolección»**: el domicilio, cómo llegar y la tarjeta.
7. **«Historial del pedido»**: cada cambio y cada pago, y quién lo hizo (tú o tu socia).
8. **«Receta del ramo»**.
9. Al final:
   - **«Comprobante del pedido»**;
   - **«Volver a un estado anterior»**;
   - **«Cancelar pedido»**, en rojo.

Abajo siempre hay un botón con **lo que sigue**. Cambia según el paso (ver 2.6).

[CAPTURA: detalle de un pedido para recoger]

### 2.5 Cobrar un pago

1. En el detalle, toca **«Anotar pago»**.
2. Escribe el **«Importe del pago»**, o toca **«Liquidar restante»** para poner lo que falta.
3. Elige la **«Forma de pago»**.
4. Si el pago fue otro día o quieres una nota, abre **«Fecha y nota del pago»**.
5. Toca **«Guardar pago»**.

La hoja se cierra, sale **«Pago anotado.»** y el saldo se actualiza.

**Si te equivocaste en un pago:**
1. Abre **«Historial de pagos»**.
2. En el pago equivocado, toca **«Anular pago»**.
3. Toca **«Confirmar anulación»**. Si te arrepientes, toca **«Conservar pago»**.

El pago no se borra: queda en el historial como anulado. Después anota el pago correcto.

**Si algo falla:**
- «Escribe la fecha en que recibiste el pago. No puede ser futura.» → la fecha del pago es de un día que no ha llegado.
- «El saldo cambió a $X. Revisa el importe antes de guardar.» → tu socia anotó un pago al mismo tiempo. Revisa el importe y toca **«Ya revisé el importe»**.

### 2.6 Armar y entregar

El botón de abajo te dice el siguiente paso.

**Para recoger en tienda:**
1. **«Empezar a armar»**.
2. **«Marcar listo para recoger»**.
3. **«Marcar entregado»**.

**A domicilio:**
1. **«Empezar a armar»**.
2. **«Marcar en espera de envío»**.
3. **«Salió a envío»**.
4. **«Marcar entregado»**.

Si el pedido está en «Falta anticipo», el botón dice **«Anotar anticipo»**. Después de anotarlo dice **«Confirmar pedido»**.

**Al tocar «Marcar entregado»** se abre **«Entrega del ramo»**:
1. Escribe **«Quién recibió el ramo»**. En un envío escribe también la **«Relación con la persona destinataria»** (por ejemplo, «hermana»).
2. Revisa la fecha y la hora. Vienen con la de ahora.
3. Toca **«Confirmar entrega»**.

**Si todavía falta cobrar**, la hoja muestra «Falta cobrar $325» y tienes tres caminos:
- **«Cobrar ahora»**: anota el pago y regresa a la entrega;
- **«Entregar con saldo pendiente»**: entrega y el saldo queda por cobrar;
- **«Volver»**: no entrega nada.

**Si algo falla:**
- «Escribe quién recibió el ramo.» → falta el nombre.
- «Revisa cuándo lo entregaste. Usa una fecha y hora que ya pasaron.» → la hora es de más tarde.

### 2.7 Mandar el comprobante

1. En el detalle, toca **«Comprobante del pedido»**. Si ya está entregado, toca **«Ver comprobante»** abajo.
2. Revisa lo que dice: folio, ramo, entrega, total, lo pagado y el saldo.
3. Si quieres, marca **«Incluir la foto de referencia»**. Solo sale si la cotización tenía foto para compartir.
4. Toca **«Compartir»** y elige WhatsApp u otra app.

**Si algo falla:**
- «No pude preparar la imagen.» → toca **«Compartir texto»** para mandar solo el texto.
- «El texto quedó copiado; pégalo en el chat» → abre el chat y pega.

[CAPTURA: comprobante de ejemplo]

### 2.8 Cancelar un pedido

1. En el detalle, baja y toca **«Cancelar pedido»** (en rojo).
2. En **«¿Qué acordaste con el cliente?»**, elige:
   - **«Crédito»**: se le queda a favor;
   - **«Reembolso»**: le devuelves el dinero. **La app no devuelve nada: la devolución la haces tú**;
   - **«Ninguno»**.
3. Si quieres, toca **«Añadir nota del acuerdo»**.
4. Toca **«Confirmar cancelación»**. Si te arrepientes, toca **«Conservar pedido»**.

> **Esto no se puede deshacer.** El pedido pasa a «Cancelados» y ya no regresa.

Un pedido entregado no se puede cancelar.

### 2.9 Regresar un pedido a un paso anterior

Por ejemplo, si marcaste «listo» por error.

1. En el detalle, toca **«Volver a un estado anterior»**.
2. Elige el paso al que quieres regresar.
3. Escribe el **«Motivo del cambio»**. Es obligatorio.
4. Toca **«Guardar cambio»**.

El cambio queda en el historial con tu nombre y el motivo.

### 2.10 Pedidos y pagos por revisar

A veces algo no se puede guardar en la cuenta, por ejemplo si tu socia borró la cotización al mismo tiempo. Entonces aparece arriba en Pedidos:

- **«Pedidos por revisar»:**
  - **«Recuperar en una cotización»** abre una cotización con ese ramo para empezar otra vez;
  - **«Descartar captura»** y luego **«Sí, descartar»** lo tira.
- **«Pagos por revisar»:**
  1. Toca **«Revisar pago»**.
  2. Elige el pedido.
  3. Enciende **«Ya revisé que este pago sigue sin anotarse»**.
  4. Toca **«Anotar en el pedido elegido»**.

**Antes de anotar un pago otra vez, revisa que no esté ya en el pedido**, para no cobrarlo dos veces.

### 2.11 Avisos de pedidos en el teléfono

- Se encienden en Ajustes › Preferencias › **«Avisos de pedidos»**. Solo funcionan en la app del teléfono y con tu cuenta.
- El aviso dice **«Pedidos de MACA»** y cuántos pedidos hay en el próximo turno.
- Llega 30 minutos antes del turno. Si no hay turno, llega a las 8:30.
- Al tocarlo se abre Pedidos.
- No avisa de pedidos en «Falta anticipo».

**Si no te llegan:** revisa que el teléfono deje a MACA mandar avisos. La app dice: «Permite los avisos de MACA en los ajustes del teléfono para recibirlos.»

---

## 3. Clientes

### 3.1 Buscar a una clienta

1. Toca la pestaña **Clientes**.
2. Escribe su nombre o su teléfono en **«Nombre o teléfono»**.
3. Toca su nombre para abrir su ficha.

Junto a cada nombre sale cuántos pedidos o cotizaciones tiene, o **«Nueva»**.

[CAPTURA: lista de Clientes con tres clientas de ejemplo]

### 3.2 Agregar una clienta nueva

1. Busca primero su nombre o su teléfono (3.1). Así no la agregas dos veces.
2. Si no aparece, toca la fila **«+ «Rosa Martínez»»** con lo que buscaste, o el **«+»** de arriba.
3. Se abre **«Clienta nueva»**. Revisa el **«Nombre»** y escribe el **«Teléfono»**. El teléfono es opcional.
4. Toca **«Guardar clienta»**.

**Hasta que toques «Guardar clienta» no se guarda nada.** Si tocas **«Cancelar»**, no queda ninguna ficha a medias.

**Avisos de la hoja:**
- **«Ya está»** con un nombre → ya hay una clienta con ese nombre. Tócala para abrir su ficha, o guarda la nueva si es otra persona.
- **«Ese teléfono es de»** → ese número ya es de otra ficha. El botón cambia a **«Usar esa ficha»**.
- **«Sin el «+», es el teléfono de»** → sobró un «+» al principio del número. Revisa.
- «Revisa el número o deja el campo vacío.» → al número le faltan dígitos. Un número de México lleva 10.

### 3.3 Cambiar los datos de una clienta

1. Abre su ficha.
2. Toca el dato que quieres cambiar: el nombre, el teléfono o **«Agregar nota»**. Los datos que se pueden cambiar tienen una rayita debajo.
3. Escribe y toca **listo** en el teclado. Se guarda solo.

Para cambiar cómo te contactó, toca la línea **«Te contacta por WhatsApp»** y elige:
- **«WhatsApp»**;
- **«Instagram»**;
- **«Facebook»**;
- **«En persona»**;
- **«Plataforma»**;
- **«Otro»**.

**Si algo falla:**
- «La ficha cambió mientras la editabas. Revisa los datos actuales.» → tu socia la cambió al mismo tiempo. Revisa y vuelve a escribir.
- «Ese teléfono ya está en la ficha de …» → toca **«Usar esa ficha»**.

> Hoy no hay forma de borrar una ficha ni de unir dos fichas de la misma persona. Llegará después.

### 3.4 Escribir, llamar o cotizar desde su ficha

En la ficha hay tres botones:
- **«Escribir»**: abre WhatsApp con su número;
- **«Llamar»**: marca su número;
- **«Cotizar»**: empieza una cotización para ella (ver Cotizar).

Si no tiene teléfono, o al número le faltan dígitos, «Escribir» y «Llamar» no funcionan.

Abajo de la ficha están sus cotizaciones y pedidos. Toca uno para abrirlo.

### 3.5 Qué dicen las cifras de la ficha

- **«Nueva»:** todavía no tiene dos pedidos entregados.
- **«Frecuente»:** tiene de 2 a 5 pedidos entregados.
- **«Clienta de casa»:** tiene 6 pedidos entregados o más. Lleva un moño dorado.
- **«3 de 4 cotizaciones se volvieron pedido»:** de las cotizaciones que le mandaste, cuántas terminaron en pedido.
- **«Cifras incompletas»:** hay algo que esta versión de la app no puede leer. Actualiza la app.

---

## 4. Catálogo

### 4.1 Qué hay en Catálogo

- Arriba hay dos pestañas: **«Ramos»** e **«Insumos»**. Cambia tocándolas o deslizando de lado.
- El buscador **«Ramo, flor o insumo»** busca por nombre y por los otros nombres de cada cosa.
- **Cada ramo** muestra su foto, su precio y lo que lleva, por ejemplo «rosa roja ×24 · follaje».
- **Cada insumo** muestra su precio, por ejemplo «$25.00 el tallo».
- Al final de la lista están:
  - **«Cargar desde Excel»** (ver 4.4);
  - **«Mostrar lo que no está disponible»**: enciéndelo para ver lo que apagaste.

[CAPTURA: Catálogo en Ramos]

**Avisos en las tarjetas:**
- «Falta precio» → ese insumo no tiene precio.
- «Revisa la receta» → el ramo lleva algo sin precio, o algo que ya no está.
- «No se ofrece» o «No disponible» → lo apagaste. No sale al cotizar.

### 4.2 Agregar una flor o insumo

Ejemplo: rosa roja a $25 el tallo.

1. En **Insumos**, toca **«+»**.
2. Escribe el nombre (**«Nueva flor o insumo»**).
3. Escribe el **precio** en pesos.
4. Si la compras por paquete, en **«Compra»** elige **«Por paquete»** y escribe **«Cuántos trae»**. La app calcula cuánto sale cada tallo.
5. Revisa:
   - **«Unidad en la receta»**: tallos, piezas, varitas…;
   - **«Tipo»**: flor, surtido, follaje, insumo o regalo.
6. Si tiene precio en temporadas caras, escríbelo en **«Precio de temporada»**.
7. **«Se cobra con ganancia»:** déjalo encendido para que a esa cosa se le sume tu ganancia. Apágalo para cosas que cobras a su precio, como un regalo.
8. Si quieres, en **«Más detalles»** escribe otros nombres en **«También le dicen»** y una **«Nota»**.
9. Toca **«Guardar insumo»**.

Sale «Se guardó «Rosa roja».». Si cambiaste un precio, la app te dice cuántos ramos cambiaron de precio.

**Si algo falla:**
- «Revisa lo que está marcado en rojo.» → falta el nombre o el precio.
- «Escribe el precio en pesos, por ejemplo 250 o 250.50.» → escribe solo números, sin «$».
- «Ojo: ya había otro con ese nombre. Revisa si es el mismo.» → quizá lo tienes dos veces.

### 4.3 Cambiar, apagar o borrar una flor o insumo

**Cambiar:** toca su tarjeta, toca el dato, cámbialo y toca **«Guardar insumo»**.

**Apagar** (por ejemplo, una flor que ya no consigues):
- En **«Más detalles»**, apaga **«Disponible para ramos nuevos»** y guarda.
- Ya no sale al armar ramos nuevos. Los ramos que ya la llevan no cambian.

**Borrar:**
1. Toca **«Borrar»**.
2. Toca **«Sí, borrar «Rosa roja»»**.

> **Borrar no se puede deshacer.** Si no estás segura, usa **«Dejar de ofrecer»**.

Si algún ramo lo lleva, la app no deja borrarlo: «No se puede borrar porque lo llevan estos ramos: …». Toca **«Dejar de ofrecer»** o cambia esos ramos primero.

**Si te sales con cambios sin guardar**, la app pregunta **«¿Salir sin guardar los cambios?»**. Toca **«Seguir editando»** para no perderlos.

**Ojo:** esa pregunta solo sale con **Atrás**. Si tocas otra pestaña de abajo (por ejemplo **Pedidos**) con la ficha abierta, **lo que escribiste se pierde sin avisar**. Toca **«Guardar insumo»** antes de cambiar de pestaña.

### 4.4 Cargar tu lista desde Excel

Sirve para meter muchos insumos de una vez.

**Prepara tu hoja:**
1. La primera fila lleva estos títulos, escritos así: `nombre`, `tipo`, `unidad`, `precio_paquete`, `unidades_por_paquete`, `aplica_factor`, `sinonimos`, `precio_temporada`, `nota`.
2. Los cuatro primeros son obligatorios.
   - `tipo`: flor, surtido, follaje, insumo o adicional.
   - `unidad`: tallo, pieza, varita, manojo, pliego, cuadro, metro o paquete.
   - `aplica_factor`: sí o no.
3. **Guárdala como CSV.** En Excel: Archivo › Guardar como › «CSV». La app **no lee archivos .xlsx**, aunque el botón diga «Excel».
4. Máximo 1000 filas y 2 MB por carga.

**Carga:**
1. En Catálogo, toca **«Cargar desde Excel»**.
2. Elige tu archivo.
3. Revisa la pantalla:
   - cuántas cosas entran («11 flores e insumos»);
   - **«Por corregir»**: las filas con problema y por qué;
   - **«Así se van a cargar»**: cada fila con su precio.
4. Toca el botón de abajo, por ejemplo **«Cargar 11 flores e insumos»**.

**Después de cargar:**
- Catálogo abre en Insumos, con lo nuevo primero y marcado **«Nuevo»**.
- Si te equivocaste de archivo, toca **«Deshacer»**. Quita lo de esa carga que no hayas cambiado ni usado en un ramo.
- Cada fila que quedó fuera trae **«Agregar»**. Ábrela, completa lo que falta y guarda.
- «Nuevo» y «Deshacer» duran hasta que sales de Catálogo o cargas otra vez.

**Sin archivo:** si cancelas el selector, puedes tocar **«Pegar celdas»**:
1. Copia las celdas de tu hoja con sus títulos.
2. Pégalas en **«Tu lista»**.
3. Toca **«Revisar la lista»**.

**Si algo falla:**
- «Corrige el archivo en Excel» → ninguna fila sirve. Lee el motivo de cada fila, corrige y vuelve a cargar.
- «Faltan columnas: …» → revisa los títulos de la primera fila.
- «Fila 7: falta el precio.» → esa fila no entra. Corrígela en tu hoja, o usa «Agregar» después de cargar.
- «El archivo pasa de 2 MB. Divídelo en tandas.» → parte la hoja en dos.
- «No pude leer el archivo. Elígelo otra vez o pega tus celdas.» → revisa que esté guardado como CSV.

[CAPTURA: pantalla «Cargar desde Excel» con una fila por corregir]

### 4.5 Crear un ramo

Ejemplo: «Ramo Primavera» con 12 rosas, follaje y papel.

1. En **Ramos**, toca **«+»**.
2. Escribe el **«Nombre del ramo»**.
3. Toca la foto para agregar una: **«Tomar foto»** o **«Elegir de tus fotos»**.
4. Toca **«Agregar flor o insumo»**, busca y elige. Repite con cada cosa.
5. Ajusta las cantidades con **−** y **+**.
6. Junto al nombre ves el precio del ramo y **«te cuesta»**.
7. Si lo vendes en varios tamaños, toca **«Agregar tamaño»**. Escribe el nombre, por ejemplo «Grande», y cuántas veces el ramo normal, por ejemplo 1.5.
8. Toca **«Guardar ramo»**.

**En cada flor de la receta**, **«Cambiar»** sirve para:
- cambiarla por otra flor;
- contarla por paquete o por tallo;
- agregarle una nota;
- poner **«Agregar opción de cambio»** (otra flor que sirve si no hay);
- **«Quitar»** la flor del ramo.

En **«Otras opciones»** ves:
- el precio en cada lista de precios, por ejemplo «al 100 %»;
- la **«Descripción para la cotización (opcional)»**.

**Si algo falla:**
- «Escribe el nombre del ramo.» o «Agrega al menos una flor o insumo.» → falta eso.
- «Ya no está en tu catálogo» en una flor → se borró. Tócala y cámbiala por otra.
- «Esta foto quedó solo aquí…» → tómala de nuevo o elige otra para que se guarde en tu cuenta.
- «Para tomar la foto, permite que MACA use la cámara en los ajustes del teléfono.» → da el permiso en los ajustes del teléfono.

### 4.6 Cambiar, apagar o borrar un ramo

- **Cambiar:** abre el ramo, cambia lo que necesites y toca **«Guardar ramo»**. El botón solo aparece cuando hay cambios.
- **Apagar:** en **«Otras opciones»**, apaga **«Se ofrece al cotizar»**. Ya no sale al cotizar.
- **Borrar:** en **«Otras opciones»**, toca **«Borrar este ramo»** y luego **«Sí, borrar «Ramo Primavera»»**. **No se puede deshacer.** Si dudas, usa **«Dejar de ofrecerlo»**.

### 4.7 Cotizar desde la ficha del ramo

Junto al nombre del ramo:
- **«Cotizar este ramo»** abre la cotización con ese ramo;
- si cambiaste algo sin guardar, el botón dice **«Guardar y cotizar»**: guarda y luego abre la cotización.

Si el ramo está apagado, el botón no aparece.

---

## 5. Ajustes

En Ajustes están tus precios y lo que cambia cómo funciona la app. Arriba dice **«Ajustes · Taller MACA»**.

### 5.1 Precios y descuentos

**Cómo calcula MACA tus precios:**
- Precio = lo que te cuesta × tu factor.
- Ejemplo inventado: un ramo te cuesta $200. Con factor × 2.50 lo vendes en $500 y ganas $300.
- Las cosas con **«Se cobra con ganancia»** apagado se suman a su precio, sin factor (ver 4.2).
- Puedes tener hasta 10 precios. **«Al 100 %»** es tu precio completo y no se puede quitar.
- **«Al 80 %»** es el 80 % de tu precio completo.

**Ver tus precios:**
1. Toca la pestaña **Ajustes**.
2. Toca **«Precios y descuentos»**.
3. Arriba sale un ramo de ejemplo y cuánto te cuesta.
4. Cada precio dice **«Vendes en $X · ganas $Y»** y su **«costo ×»**. Si sale **«pierdes»** en rojo, ese precio queda abajo de tu costo.

> Antes de cambiar precios tienes que haber entrado con tu cuenta. Si no, sale «Para cambiar precios, entra con tu cuenta en «Tu cuenta y este teléfono».».

**Cambiar un precio:**
1. Toca el precio.
2. Desliza la regla de abajo hasta el factor que quieres. «Vendes en» cambia mientras deslizas.
3. Para cambiarle el nombre, toca el nombre y escríbelo.
4. Toca **«Guardar precios»**.

**Agregar un descuento con «Calcular porcentaje»:**
1. Toca **«Calcular porcentaje»**.
2. Elige el porcentaje (viene en 80 %). Desliza la escala o toca el número y escríbelo, de 50 a 100.
3. Toca **«Agregar «Al 80 %» con × 2.00»**.
4. Regresas a la lista con el precio nuevo marcado.
5. Toca **«Guardar precios»**. **Si no lo tocas, no se guarda.**

**Agregar un precio a mano:** toca **«+»**, escribe el nombre y ajusta la regla.

**Quitar un precio:**
1. Toca el precio y luego **«Quitar»**. También puedes deslizarlo a la izquierda.
2. Si te equivocaste, toca **«Deshacer»**.
3. Toca **«Guardar precios»**.

**Guardar o descartar:**
- **«Guardar precios»** guarda todo. Sale «Guardé tus precios en este teléfono.».
- **«Descartar cambios»** borra todo lo que cambiaste. **No pregunta antes.**

**Si algo falla:**
- «Revisa el precio de …» → a un precio le falta el nombre o el factor no es válido.
- El botón dice «Ya tienes «Al 80 %»» → ese descuento ya existe.
- El botón dice «Ya tienes 10 precios» → quita uno antes de agregar otro.

> El nombre de cada descuento dice qué porcentaje real es de tu precio completo. Por eso los precios que trae la app se llaman «Al 69 %» y «Al 67 %» (decisión D-012).

[CAPTURA: Precios y descuentos con tres precios de ejemplo]

### 5.2 Fechas especiales (pendiente)

> **Pendiente.** Está cambiando.

Lo que hay hoy:
- Están en la pantalla principal de Ajustes, no dentro de Precios.
- Vienen apagadas.
- Hay siete fechas de México, y puedes agregar las tuyas con **«Agregar fecha»**.
- En el teléfono avisan una semana antes. Al tocar el aviso se abre Precios con una «Promoción» preparada, que hay que guardar.
- «Quitar fecha» y «Restaurar fechas de México» no preguntan antes.

### 5.3 Reglas de tus cotizaciones (pendiente)

Días de vigencia y porcentaje de anticipo, con **«Guardar reglas»**.

### 5.4 Preferencias (pendiente)

Interruptores **«Vibración»**, **«Sonidos»**, **«Avisos de pedidos»** y **«Reducir movimiento»**.

### 5.5 Tu cuenta y este teléfono (pendiente)

Entrar con tu cuenta, guardar todo ahora y revisar avisos de cambios que no se guardaron.

### 5.6 Ayuda (pendiente)

Versión de la app y **«Revisar que todo guarde bien»**.

---

## 6. Si algo sale mal

| Lo que ves | Qué hacer |
|---|---|
| «No pude guardar este cambio. Vuelve a intentarlo.» | Espera un momento y vuelve a intentar. Si sigue, revisa tu internet. |
| «Por guardar en tu cuenta» con «Volver a intentar» | Está guardado en tu teléfono y falta subirlo a la cuenta. Toca «Volver a intentar» cuando tengas internet. |
| «Hay una versión nueva de MACA: actualiza la app para seguir guardando en tu cuenta.» | Instala la versión nueva. [VERIFICAR cómo se les avisa y desde dónde instalan.] |
| «Esto ya no existe: tu socia lo borró.» | Tu socia borró eso al mismo tiempo. Habla con ella antes de volver a crearlo. |
| «Hay N avisos por revisar en «Tu cuenta y este teléfono».» | Ve a Ajustes y toca «Abrir Tu cuenta y este teléfono». |
| «El pedido ya no está disponible. Revisa tus avisos en Ajustes.» | Ese pedido ya no existe. Revisa los avisos en Ajustes. |
| Una pantalla se queda en blanco o la app se cierra | Cierra MACA y ábrela otra vez. Si sigue, avisa a Ignacio con una foto de la pantalla. [VERIFICAR el contacto de soporte.] |

---

### Notas para quien revise este borrador (no van en el manual)

1. **«Cargar desde Excel» no acepta .xlsx**, solo .csv, .tsv o .txt. El manual pide guardar como CSV. Puede confundir a las floristas: ¿cambiar el nombre del botón o aceptar .xlsx?
2. **«Forma de calcular» / «Porcentajes corregidos»** ya no están en la pantalla, aunque el criterio CA-COT-11 todavía los menciona.
3. **Diferencias con `docs/residencia/ux/10-flujos.md`:**
   - F-09 no describe el envío («Marcar en espera de envío» → «Salió a envío»).
   - F-09b pregunta «¿Qué acordaste con el cliente?» (Crédito, Reembolso o Ninguno), no por el anticipo.
   - F-06: «Confirmar pedido» no exige anticipo; sin él, el pedido queda en «Falta anticipo».
   - F-14: las fechas están en la pantalla principal de Ajustes, y el botón visible dice «Agregar fecha».
   - F-12: un precio se quita con «Quitar» y «Deshacer» lo devuelve.
   - F-11: «Elegir archivo del catálogo completo» existe solo en web.
   - F-13: la clave existe solo en web; en el teléfono se usa el bloqueo del teléfono.
4. **Detalle del pedido:** no muestra el teléfono de quien recibe ni el costo del envío, aunque se capturan al apartar.
5. **Sin vuelta atrás:** «Descartar cambios» de Precios, «Quitar fecha», «Restaurar fechas de México», borrar un insumo o un ramo, y cancelar un pedido. El manual advierte en cada uno.
6. **Clientes:** no hay borrar ni unir fichas (134-C). El manual lo dice.
7. **Ficha del insumo: cambiar de pestaña pierde lo escrito sin avisar (hueco del producto).** Se probó con los datos ficticios de `scripts/fixtures/catalog-tabs.tsx`: con la ficha de «Eucalipto» abierta y el nombre cambiado, **Atrás** muestra «¿Salir sin guardar los cambios?», pero tocar **Pedidos** cambia de pestaña sin ventana y, al volver a Catálogo, la ficha y el cambio ya no están. Por qué:
   - La barra de abajo sigue a la vista con la ficha abierta: `product/app/src/shell/Root.tsx:241-242` no cuenta las fichas de Catálogo.
   - Al cambiar de pestaña, Catálogo se desmonta: `Root.tsx:293`.
   - El aviso al cambiar de pestaña solo consulta `catalogGuard`: `Root.tsx:193-194`, y solo la ficha del ramo lo registra (`product/app/src/ui/RamoScreen.tsx:303-306`).
   - `CatalogScreen.tsx:383` abre `InsumoScreen` sin `onGuardChange`, y `InsumoScreen.tsx:120-121` no lo recibe. Su aviso (`InsumoScreen.tsx:331-334` y `:355`) solo corre con Atrás (`useBack`, `InsumoScreen.tsx:338`).
   - La carga desde Excel tampoco recibe esa protección (`CatalogScreen.tsx:385`). Eso no se probó.
8. **Turnos y zonas de envío sin pantalla (hueco del producto).** Ninguna pantalla los configura:
   - Los turnos salen solo de la precarga: `product/shared/src/domain/seed.ts:21` (Turno 1, Turno 1 lunes y Turno 2, de lunes a sábado; domingo sin turnos).
   - Las zonas vienen vacías: `seed.ts:32`.
   - La app solo los lee: `product/app/src/order/repository.ts:101-102`. Apartar los filtra por día en `product/app/src/ui/OrderWizard.tsx:145`, avisa en `OrderWizard.tsx:306` y solo muestra la lista de zonas si hay alguna (`OrderWizard.tsx:331`).
   - D-018 dice que turnos y zonas son «ajustes editables». Hoy no lo son. Solo cambiarían editando el registro `setting` del servidor; no confirmé si la cuenta de MACA tiene otros valores.
9. **«Pedidos está en pausa»:** sale cuando un teléfono vinculado no tiene guardado que la cuenta acepta pedidos (`product/shared/src/protocol/engine.ts:141-146`). Ese dato llega en cada descarga desde la cuenta (`engine.ts:366`; el servidor siempre lo manda en `product/server/src/sync.ts:119`). El modo local sin cuenta (código L0) nunca se pausa. La app descarga cada 12 segundos con la app abierta, al volver a ella y al regresar el internet (`product/app/src/shell/useSession.ts:41`, `:401-415`).
