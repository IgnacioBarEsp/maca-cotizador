# Manual de MACA para floristas (borrador v2)

Borrador para el issue #68. Está escrito según `main` d560836 del 14 dic 2026 (app versión 0.6.0). Antes se escribió contra `1bd5eb6` (0.5.0, 12 dic) y el v1 contra `715a1b0` (11 dic).

- Los nombres de botones y pantallas están copiados del código.
- Todos los nombres de clientas, ramos, folios y precios son inventados.
- **[VERIFICAR]** marca lo que no se pudo confirmar en el código. Hay que revisarlo en el teléfono o decidirlo con MACA. La lista completa está al final, en «Notas para quien revise».
- Las fotos de pantalla son de la app en Edge, a 360 px, con datos ficticios (13 de diciembre de 2026). Las de Ajustes (13) y Cuenta (16) son de la 0.5.0 y hay que tomarlas otra vez; donde falta foto dice **[CAPTURA]**.

---

## Índice

0. Antes de empezar
   - 0.1 Las cinco pestañas
   - 0.2 Entrar a MACA
   - 0.3 Palabras que vas a ver
1. Cotizar
   - 1.1 Empezar una cotización desde un ramo
   - 1.2 Ajustar la receta
   - 1.3 Elegir el precio
   - 1.4 Elegir para quién es
   - 1.5 Revisar la tarjeta y enviarla
   - 1.6 «No la mandé» y «Ya la mandé»
   - 1.7 Dar seguimiento a tus cotizaciones
   - 1.8 La clienta contestó
   - 1.9 Cotizaciones vencidas y otra versión
   - 1.10 Cancelar una cotización o descartar un borrador
   - 1.11 Guardar la cotización como ramo nuevo
   - 1.12 Pasar a «Apartar el pedido»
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
   - 2.12 Resultados de la temporada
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
   - 5.2 Fechas especiales
   - 5.3 Reglas de tus cotizaciones
   - 5.4 Preferencias
   - 5.5 Cuenta
   - 5.6 Guardado y avisos
   - 5.7 Ayuda
6. Si algo sale mal

---

## 0. Antes de empezar

### 0.1 Las cinco pestañas

Abajo de la pantalla hay cinco pestañas:

| Pestaña | Para qué sirve |
|---|---|
| **Cotizar** | Hacer una cotización, mandarla a la clienta y ver cuáles faltan por contestar. |
| **Pedidos** | Ver lo que hay que entregar, cobrar y marcar entregado. |
| **Clientes** | Buscar a una clienta, ver su historial y llamarle o escribirle. |
| **Catálogo** | Tus flores, insumos y ramos con sus precios. |
| **Ajustes** | Tus precios, reglas, preferencias, tu cuenta y tus fechas especiales. |

![barra de pestañas](img/01-barra.png)

Para regresar, toca la flecha **‹** de arriba. Junto a ella dice a dónde regresas, por ejemplo **‹ Catálogo**.

Mientras carga la foto de un ramo, en su lugar ves un recuadro liso. Si tarda más de un segundo, el recuadro parpadea suave. Si encendiste **«Reducir movimiento»** (5.4), no parpadea.

### 0.2 Entrar a MACA

Cada persona del taller entra con su propia cuenta.

**La primera vez (pedir acceso):**
1. Abre la pestaña **Ajustes** y toca **«Cuenta»**.
2. Toca **«Crear cuenta»**.
3. Escribe **«Tu nombre»** (por ejemplo, Dora Ficticia), **«Correo»**, **«Contraseña»** (al menos 6 letras o números) y **«Repite la contraseña»**.
4. Toca **«Crear cuenta y pedir acceso»**.
5. Tu solicitud queda pendiente hasta que una administradora la aprueba y elige qué puedes cambiar (ver 5.5).

**Entrar después:**
1. En **Ajustes** › **«Cuenta»**, toca **«Iniciar sesión»**.
2. Escribe **«Correo de tu cuenta»** y **«Contraseña»**.
3. Toca **«Entrar con mi cuenta»**.
4. Al entrar ves lo que el taller tiene guardado.

**Bloqueo del dispositivo:**
- **En el teléfono:** MACA usa el bloqueo de tu teléfono. Si ves **«MACA se bloqueó»**, toca **«Desbloquear»** y pon tu huella o tu PIN.
- **En el navegador (computadora):** la primera vez creas una clave de al menos 10 letras o números en **«Tu clave secreta»** y tocas **«Crear clave y entrar»**. Después entras con **«Abrir»**. Si pasan cinco minutos sin usarla, se bloquea sola y no se pierde nada.

> **Cuidado con «Olvidé mi clave» en el navegador.** Borra lo guardado en ese navegador, incluidos los cambios que aún no se enviaron. Lo demás vuelve cuando entras con **«Iniciar sesión»**.

### 0.3 Palabras que vas a ver

- **Insumo:** cualquier cosa que lleva un ramo: flores, follaje, papel, listón, regalos.
- **Receta:** lo que lleva un ramo y cuánto de cada cosa.
- **Te cuesta:** lo que pagas tú por las flores e insumos de un ramo.
- **Precio de temporada:** el precio de una flor en fechas caras, como San Valentín.
- **Tarjeta (de la cotización):** la imagen con el ramo, el total y la vigencia que le mandas a la clienta.
- **Vigencia:** hasta qué día vale el precio de una cotización. En la tarjeta dice «Válida hasta el …».
- **Por responder:** una cotización que ya mandaste y la clienta no ha contestado.
- **Folio:** el número de cada pedido. Sirve para buscarlo y para confirmarlo con la clienta.
- **Anticipo:** lo que la clienta paga para apartar su pedido.
- **Tu socia:** la otra florista que usa la misma cuenta. Lo que guardas, ella también lo ve.

---

## 1. Cotizar

Así se ve el camino completo, con un ejemplo inventado: Lucía Pérez pide el «Ramo Primavera».

1. Eliges el ramo (1.1).
2. Si hace falta, cambias flores o el precio (1.2 y 1.3).
3. Eliges a Lucía en **«Para»** (1.4).
4. Revisas la tarjeta y tocas **«Enviar»** (1.5).
5. Cuando Lucía contesta, tocas **«Ya aceptó»** (1.8).
6. Tocas **«Apartar el pedido»** (1.12).

### 1.1 Empezar una cotización desde un ramo

1. Toca la pestaña **Cotizar**. Arriba dice **«¿Qué cotizamos hoy?»**.
2. Toca **«Desde un ramo»**. Debajo dice cuántos ramos tienes, por ejemplo «12 ramos en tu catálogo».
3. Busca el ramo en **«Busca un ramo»** o toca su foto.
4. Se abre **«Ajustar la cotización»** con la receta y el precio del ramo.

![Cotizar con «Desde un ramo» y dos pendientes de ejemplo](img/02-cotizar.png)

**También puedes empezar desde:**
- la ficha de la clienta, con **«Cotizar»** (3.4). Así la clienta ya queda elegida;
- la ficha del ramo, con **«Cotizar este ramo»** (4.7).

**Lo que todavía no se puede:** **«Por presupuesto»** y **«Ramo especial»** dicen **«Muy pronto»**. Por ahora toda cotización empieza desde un ramo de tu catálogo.

**Si no ves ramos:**
- «Aún no hay ramos» → todavía no tienes ramos ofrecidos. Toca **«Agregar mis ramos»** para ir a Catálogo, o crea uno (4.5).
- Un ramo apagado (4.6) no sale en la lista.
- «No pude calcular este ramo. Revisa que tenga todas sus flores e insumos.» → al ramo le falta un precio. Revísalo en Catálogo.

### 1.2 Ajustar la receta

Lo que cambies aquí es **solo para esta cotización**. El ramo de tu catálogo no cambia (si quieres guardarlo como ramo nuevo, ve a 1.11).

Ejemplo: Lucía quiere 18 rosas en lugar de 12.

1. En **«Receta»**, busca la línea de la flor.
2. Toca **+** o **−** para cambiar la cantidad. También puedes tocar el número y escribirlo.
3. El precio y **«ganas»** se actualizan solos.

**Cambiar una flor por otra:**
1. Toca **«Cambiar»** en su línea.
2. Busca en **«Buscar flor o insumo»**. Primero salen las opciones de cambio que pusiste en el ramo.
3. Toca la nueva.

**Quitar una flor:**
1. Toca **«Quitar»** en su línea.
2. En su lugar sale «Quitaste Rosa roja.» con **«Deshacer»**. Tienes unos segundos para tocarlo.

**Agregar una flor o insumo:**
1. Toca **«Agregar flor o insumo»**, al final de la receta.
2. Busca y toca lo que quieres. Entra con cantidad 1.

**Otras cosas de esta pantalla:**
- Si la receta es larga, toca **«Ver las 6 flores e insumos»** para verla completa y **«Ver menos»** para doblarla.
- Si el ramo tiene tamaños, toca **«Tamaño»** y elige **«Original»** u otro, por ejemplo «Grande».
- Para cambiar el nombre que verá la clienta, toca el nombre de arriba (tiene un lápiz). Se llama **«Nombre del ramo en la tarjeta»**.

**El borrador se guarda solo** mientras trabajas.

**Si algo falla:**
- «Escribe una cantidad mayor que cero (hasta 7 decimales) en cada línea.» → una cantidad quedó vacía o en cero.
- «Escribe un nombre de hasta 120 caracteres.» → el nombre del ramo quedó vacío o muy largo.

![Ajustar la cotización con la receta abierta](img/03-ajustar.png)

### 1.3 Elegir el precio

Arriba de la receta está el precio grande: **«Tu precio final, lo que vas a cobrar»**. Debajo dice **«ganas $X»**.

1. Debajo del precio están **«Precios de tu regla · te cuesta $X»**: uno por cada precio de Ajustes (5.1), por ejemplo «al 100 %» y «al 80 %».
2. Toca el que quieres. Queda con una palomita y el precio final cambia.
3. Si quieres otro precio, toca el precio grande y escríbelo. Debajo de los precios sale dónde quedó, por ejemplo «Tu costo ×2.10 · Entre al 80 % y al 100 %».

**El motivo del precio:**
- Si el precio final no es tu precio principal, sale la fila **«Motivo»**. Puedes elegir **«Sin motivo»**, **«Cliente recurrente»**, **«Ramo sencillo»**, **«Flor de temporada barata»** u **«Otro»** (y escribirlo en «Motivo del precio»).
- Si el precio queda **abajo de tu precio más bajo**, el motivo es obligatorio: la fila dice **«Elegir»**.

**Precios de temporada:** enciende **«Precios de temporada»** para usar el precio caro de las flores que lo tienen (4.2).

**Promociones:** si en Ajustes tienes una promoción (por ejemplo «Promoción de San Valentín», ver 5.2), sale entre tus precios. Si la eliges, la tarjeta muestra el nombre de la promoción y el precio de antes tachado.

**Avisos de precios:**
- «Con este precio no cubres lo que te cuesta ($X).» → estás vendiendo abajo de tu costo.
- «El precio al 100 % cambió a $X.» → cambiaste tus precios en Ajustes después de empezar esta cotización. Toca **«Usar $X»** si quieres el precio nuevo.
- «Este borrador usa precios anteriores de «Precios y descuentos».» o «Hay un precio para revisar en tu cotización.» → algo cambió en tu catálogo o en tus precios. Toca **«Usar los precios de hoy»** para ponerla al día, o déjala así.

**Si algo falla:**
- «Escribe el precio antes de continuar.» → el precio quedó vacío.
- «Elige un motivo para continuar.» → falta el motivo.

### 1.4 Elegir para quién es

1. Toca la fila **«Para»**. Dice **«Sin asignar»** si no hay clienta.
2. Busca en **«Nombre o teléfono»** y toca su nombre.
3. Si no está, toca la fila **«+ «Lucía Pérez»»** con lo que escribiste. Se crea su ficha con ese nombre. Su teléfono lo agregas después en Clientes (3.3).

Si tocas **«Ver tarjeta»** sin clienta, la app abre «Para» primero y, al elegirla, sigue sola a la tarjeta.

**Venta en tienda desde aquí:** dentro de «Para» está **«Venta en tienda»**. Sirve si la clienta está en el mostrador y se lleva este ramo ya pagado. Sigue como en 2.3.

### 1.5 Revisar la tarjeta y enviarla

1. En **«Ajustar la cotización»**, toca **«Ver tarjeta»** (abajo a la derecha).
2. Se abre **«Lista para enviar»**, con «Para Lucía Pérez» debajo.
3. Revisa la tarjeta. Es lo que recibe la clienta: el ramo, la foto, el **«Total»**, **«Válida hasta el …»** y **«Anticipo para reservar: $…»**.
4. Toca **«Enviar»**. Espera a que se active: primero prepara la imagen.
5. Elige WhatsApp u otra app y manda el mensaje.
6. Al volver a MACA, el título dice **«Por responder»** y abajo sale **«Quedó por responder.»** con **«No la mandé»** (ver 1.6).

![tarjeta «Lista para enviar» de ejemplo](img/04-lista.png)

**Qué recibe la clienta:** la imagen de la tarjeta y un texto que empieza «¡Hola! Te compartimos tu cotización de …», con el ramo, el total, la vigencia y el anticipo. [VERIFICAR en el teléfono si WhatsApp recibe la imagen y el texto, o solo la imagen.]

**MACA no sabe si de verdad la mandaste.** El teléfono no le avisa. Por eso, al volver, siempre la deja en «Por responder». Si cerraste WhatsApp sin mandarla, toca **«No la mandé»** (1.6). [VERIFICAR en el Galaxy S21 que al volver de WhatsApp diga «Por responder».]

**La vigencia** cuenta desde el día en que tocas «Enviar». Cuántos días dura y de cuánto es el anticipo se cambia en Ajustes (5.3).

**Para cambiar algo antes de enviar:** toca **«‹ Ajustar la cotización»** arriba.

**En el navegador (computadora):**
- Si cierras la ventana de compartir sin elegir, sale «No se envió. Sigue lista.».
- Si el navegador no puede compartir, MACA guarda la imagen y copia el texto. Sale «Guardamos la imagen. El texto quedó copiado; pégalo en el chat». Abre el chat, adjunta la imagen y pega el texto.

**Si algo falla:**
- «No pude preparar la imagen.» → el botón cambia a **«Enviar texto»**. Manda solo el texto.
- «No pudimos compartir la imagen. Intenta de nuevo.» → vuelve a tocar «Enviar».
- «Esta cotización cambió mientras la enviabas. Revísala y envíala otra vez.» → tu socia la cambió al mismo tiempo. Revísala y envíala otra vez.

### 1.6 «No la mandé» y «Ya la mandé»

**Si tocaste «Enviar» pero no la mandaste** (cerraste WhatsApp, te equivocaste de chat):
1. Toca **«No la mandé»**. Está justo abajo del botón al volver, o en la lista de abajo si abres la cotización después.
2. Sale «Quedó lista para enviar.» y el título regresa a **«Lista para enviar»**.
3. Cuando quieras, toca **«Enviar»** otra vez.

Puedes tocar «No la mandé» mientras la clienta no haya contestado, aunque ya esté vencida. Si estaba vencida, sale «Quedó lista para enviar, con vigencia nueva.».

**Si tus precios cambiaron:** después de «No la mandé» el título dice **«Por revisar»** y el botón dice **«Ajustar la cotización»**. Tócalo, revisa el aviso de precios (1.3) y vuelve a «Ver tarjeta».

**Si la mandaste por otro lado** (en persona, por Instagram, desde otro teléfono):
1. En «Lista para enviar», toca **«Ya la mandé»**.
2. Queda en «Por responder», sin abrir WhatsApp. Suena y vibra (si los tienes encendidos en 5.4).

**Si tocaste «No la mandé» por error:** toca **«Ya la mandé»**. Esta vez pregunta **«¿Sí la mandaste? Quedará como estaba.»**:
- **«Sí, la mandé»** la deja igual que antes, con la misma fecha y la misma vigencia que tiene la clienta;
- **«No, volver»** no cambia nada.

Si tocas dos veces seguidas un botón que cambia de nombre, el segundo toque no cuenta.

### 1.7 Dar seguimiento a tus cotizaciones

**En Cotizar, «Pendientes»:**
- Salen hasta tres cotizaciones sin cerrar, y junto al título cuántas son.
- Primero las **«Por responder»**, luego las **«Vencida»** y al final los **«Borrador»**.
- Cada fila dice el ramo, el precio, la clienta, en qué va y la fecha.
- Toca una para abrirla.

**Ver todas:**
1. En Cotizar, toca **«Ver todas»**.
2. Se abre **«Todas las cotizaciones»**.
3. Para ver solo un tipo, toca el título y elige:
   - **«Todas las cotizaciones»**;
   - **«Por responder»**;
   - **«Aceptadas»**;
   - **«Rechazadas»**;
   - **«Vencidas»**;
   - **«Canceladas»**;
   - **«Borradores»**.
4. Para buscar, escribe en **«Clienta o ramo»**. Busca en todas, sin importar el filtro.
5. Toca una fila para abrirla.

Si la hizo tu socia, la fila dice **«La hizo tu socia»**.

**Qué se abre:**
- un borrador abre **«Ajustar la cotización»** (1.2);
- las demás abren su tarjeta, con el título que dice en qué va.

**En «Por responder»**, el botón es **«Ya aceptó»** (1.8). Abajo tienes:
- **«No le interesó»** (1.8);
- **«Enviar otra vez»**: la vuelve a mandar igual, por ejemplo si la clienta la perdió;
- **«Hacer otra versión»** (1.9);
- **«No la mandé»** (1.6);
- **«Cancelar cotización»**, en rojo (1.10).

Debajo del título dice desde cuándo espera, por ejemplo «Lucía Pérez · desde hoy».

![«Todas las cotizaciones» con el filtro abierto](img/05-filtro.png)

### 1.8 La clienta contestó

**Si aceptó:**
1. Abre su cotización (1.7).
2. Toca **«Ya aceptó»**.
3. El título dice **«Aceptada»** y abajo sale «Marcaste que ya aceptó.» con **«Deshacer»**.
4. El botón cambia a **«Apartar el pedido»** (1.12).

**Si no le interesó:**
1. Toca **«No le interesó»**.
2. El título dice **«Rechazada»** y sale «Marcaste que no le interesó.» con **«Deshacer»**.

**Cuándo se guarda la respuesta:** al salir de la tarjeta, al tocar «Apartar el pedido» o al cambiar de app. Mientras sigas en la tarjeta, **«Deshacer»** la quita. **Después de salir ya no se puede deshacer.**

Si tu socia cambió la cotización al mismo tiempo, vale lo de ella y sale «Tu socia cambió esta cotización. Revísala.».

Una cotización aceptada o rechazada solo ofrece **«Hacer otra versión»** abajo.

### 1.9 Cotizaciones vencidas y otra versión

**Vencida:** cuando pasa la fecha de «Válida hasta el …» y la clienta no contestó, el título dice **«Vencida»** y debajo, desde qué día espera, por ejemplo «Lucía Pérez · del 6 de diciembre».

En una vencida:
- el botón es **«Hacer otra versión»**;
- si la clienta aceptó tarde, toca **«Ya aceptó»** abajo;
- también están **«No le interesó»**, **«No la mandé»** y **«Cancelar cotización»**;
- ya no se puede «Enviar otra vez».

**Hacer otra versión:**
1. Toca **«Hacer otra versión»**.
2. Se abre **«Ajustar la cotización»** con una cotización nueva: misma receta, misma clienta y mismo precio final, con los precios de hoy de tus flores.
3. Revisa los avisos de precios (1.3), ajusta lo que quieras y sigue como en 1.5.

La cotización de antes no cambia: sigue en su lista, por ejemplo en «Vencidas».

### 1.10 Cancelar una cotización o descartar un borrador

**Cancelar una cotización que ya mandaste:**
1. Abre la cotización.
2. Toca **«Cancelar cotización»** (en rojo, hasta abajo).
3. Pregunta **«¿Cancelar esta cotización? Ya no podrás enviarla.»**.
4. Toca **«Sí, cancelar cotización»**. Si te arrepientes, toca **«No, volver»**.

> **Esto no se puede deshacer.** La cotización pasa a «Canceladas». Si la necesitas otra vez, usa **«Hacer otra versión»**.

**Descartar un borrador:**
1. En **«Ajustar la cotización»**, toca **‹** arriba.
2. Si cambiaste algo, pregunta **«¿Descartar este borrador?»**:
   - **«Descartar»** (en rojo): lo tira. Si ya se había guardado, queda en «Canceladas»;
   - **«Guardar borrador»**: sale y lo deja en «Pendientes»;
   - **«Seguir editando»**: te quedas.
3. Si no cambiaste nada, sale sin preguntar.

Si la app no pudo guardar, sale **«Salir sin guardar los últimos cambios»**. Tócalo solo si de verdad no los necesitas.

### 1.11 Guardar la cotización como ramo nuevo

Sirve si ajustaste un ramo (por ejemplo, con más rosas) y lo quieres en tu catálogo.

1. En **«Lista para enviar»**, toca **«Guardar como ramo nuevo»**.
2. Revisa el **«Nombre del ramo nuevo»**. Viene con el nombre de la cotización.
3. Toca **«Guardar»**. Si te arrepientes, toca **«Cancelar»**.

Sale «El ramo nuevo ya está en tu catálogo.».

### 1.12 Pasar a «Apartar el pedido»

1. En la cotización **«Aceptada»**, toca **«Apartar el pedido»**.
2. Sigue los pasos de 2.2.

Para regresar a la tarjeta sin apartar, toca **«‹ Cotización»**.

Cuando el pedido ya está apartado, el botón de la cotización dice **«Ver pedido»** con el folio, por ejemplo «Ver pedido AB-0012». Tócalo para abrir el pedido.

**Si no ves «Apartar el pedido»:**
- «Pedidos está en pausa un momento; tus cotizaciones siguen funcionando» → ver 2.1, «Si no ves nada».
- «Revisa el aviso de este pedido. Si necesitas otro, haz una nueva versión de la cotización.» → hubo un problema con el pedido de esta cotización. Revisa «Pedidos por revisar» (2.10).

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

![Pedidos en «Hoy» con dos pedidos de ejemplo](img/06-hoy.png)

**Si no ves nada:**
- «Hoy no hay entregas.» quiere decir que no hay pedidos para hoy. Revisa «Mañana» o «Próximos días».
- Una venta en tienda ya entregada no sale en Hoy. Búscala con su folio.
- Si dice **«Pedidos está en pausa un momento; tus cotizaciones siguen funcionando»**, tu teléfono todavía no termina de recibir lo de tu cuenta. Mientras tanto no puedes apartar pedidos, anotar pagos ni registrar ventas, pero sí cotizar. Pasa sobre todo justo después de entrar con tu cuenta. Para que se quite:
  1. Revisa que tengas internet.
  2. Deja MACA abierta un momento. Se pone al día sola cada pocos segundos, al abrirla y cuando regresa el internet.
  3. Si no se quita, ve a Ajustes › **«Guardado y avisos»** y toca **«Guardar todo ahora»** (5.6).
  4. Si sigue igual, avisa a Ignacio: puede ser un problema del servidor de la cuenta.

### 2.2 Apartar un pedido desde una cotización aceptada

Ejemplo: Lucía Pérez aceptó el «Ramo Primavera» de $650.

1. En la tarjeta de la cotización aceptada, toca **«Apartar el pedido»** (1.12).
2. Se abre **«Apartar el pedido»**.
3. En **«Fecha de entrega · obligatoria»**, escribe la fecha así: **8 de diciembre**. También sirve «8 dic» u «8/12».
4. Si ya acordaron una hora, toca **«Hora»** y escríbela en 24 horas, por ejemplo **15:30**.
5. En **«Entrega»**, elige **«Recoger en tienda»** o **«A domicilio»**.
   - **A domicilio**, además:
     - elige el **«Turno»**;
     - en **«Dirección»**, escribe el **«Domicilio de entrega»** y **«Cómo llegar»**;
     - si aparecen zonas, elige la tuya: el **«Costo del envío»** se llena solo, y lo puedes cambiar;
     - escribe el **«Teléfono de quien recibe»**. Después lo ves en el detalle del pedido, con «Llamar» y «Escribir» (2.4).
6. Si recibe otra persona, toca **«Recibe»** y escribe el **«Nombre de quien recibe»**. Si recoge otra persona en tienda, enciende **«Recoge otra persona»**.
7. Si lleva mensaje, toca **«Tarjeta»**, enciende **«Incluir tarjeta»** y escribe el **«Mensaje de la tarjeta»**.
8. En **«Anticipo»**, escribe el **«Importe recibido»** y la forma de pago:
   - **«Efectivo»**;
   - **«Transferencia»**;
   - **«Depósito»**;
   - **«Tarjeta»**.

   Atajos:
   - **«Usar anticipo de $325»** pone el anticipo de tus reglas (5.3);
   - **«Pagó todo»** pone el total.
9. Toca **«Confirmar pedido»**.

Se abre el detalle del pedido con el aviso **«Pedido apartado.»**.

**Sin anticipo:**
- Si la clienta no dejó anticipo, puedes confirmar igual. El pedido queda en **«Falta anticipo»**.
- Si quieres confirmarlo sin anticipo a propósito, toca **«Continuar sin anticipo»** y escribe **«¿Por qué confirmas sin anticipo?»**. Así queda **«Confirmado»**.

**Si algo falla:**
- «Escribe la fecha como 8 de diciembre.» → revisa cómo escribiste la fecha.
- «Elige una fecha de entrega de hoy en adelante.» → la fecha ya pasó.
- «Confirmar pedido» no se activa → falta la fecha. A domicilio, revisa también la dirección y el turno.
- «No hay turnos de envío para esta fecha.» → ese día no hay envíos. Con los turnos que trae la app hay envíos de lunes a sábado, y los domingos no. Cambia el día o elige «Recoger en tienda». Los turnos todavía no se pueden cambiar desde la app.
- Si en «Dirección» no ves zonas, escribe el **«Costo del envío»** a mano. La app todavía no trae zonas ni deja agregarlas.
- Si te sales sin confirmar, la app pregunta **«¿Salir sin guardar este pedido?»**. Toca **«Seguir aquí»** para no perderlo, o **«Descartar el pedido»** si no lo quieres.

![Apartar el pedido con la fecha escrita](img/07-apartar.png)

### 2.3 Registrar una venta en tienda

Para cuando alguien compra un ramo en el mostrador, lo paga y se lo lleva.

1. En **Pedidos**, toca **«Venta en tienda»** (abajo).
2. Elige el ramo.
3. Revisa el **«Total»** y la **«Forma de pago»**. Viene en Efectivo; tócala para cambiarla.
4. Si quieres, toca **«Agregar nombre o nota de pago»**.
5. Toca **«Registrar venta pagada y entregada»**.

Sale **«Venta registrada. Pagada y entregada.»**. La venta queda pagada y entregada, con fecha de hoy.

También puedes empezar una venta en tienda desde una cotización, en **«Para»** (1.4).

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
   - **«Falta cobrar»** con lo que falta, **«Liquidado»** o **«Pagado de más»**;
   - «Pagado $325 de $650».
6. **«Datos del envío»** o **«Datos de recolección»**. Tócalo para abrirlo. Trae:
   - el domicilio y cómo llegar;
   - en un envío, el **«Teléfono de quien recibe»**, con **«Llamar»** y **«Escribir»** debajo;
   - en un envío con costo, **«Costo de envío · $80»**;
   - la tarjeta, por ejemplo «Tarjeta · Feliz cumpleaños»;
   - **«Ver en agenda»**, que te lleva a Pedidos.
7. **«Historial del pedido»**: cada cambio y cada pago, y quién lo hizo (tú o tu socia).
8. **«Receta del ramo»**.
9. Al final:
   - **«Comprobante del pedido»**;
   - **«Volver a un estado anterior»**;
   - **«Cancelar pedido»**, en rojo.

Abajo siempre hay un botón con **lo que sigue**. Cambia según el paso (ver 2.6).

**Llamar o escribir a quien recibe:**
- **«Llamar»** marca el número.
- **«Escribir»** abre WhatsApp con ese número.
- Si al número le faltan dígitos, sale el número pero sin «Llamar» ni «Escribir». Corrígelo con la clienta.

![detalle de un pedido a domicilio con «Datos del envío» abierto](img/08-envio.png)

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
4. Toca **«Compartir»** y elige WhatsApp u otra app. Mientras se prepara, el botón dice «Preparando…».

**Si algo falla:**
- «No pudimos preparar la imagen. Puedes compartir el texto.» → el botón cambia a **«Compartir texto»**. Tócalo para mandar solo el texto.
- En el navegador, «El texto quedó copiado; pégalo en el chat» → abre el chat y pega. En el teléfono la app ya no copia el texto.

![comprobante de ejemplo](img/09-comprobante.png)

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

A veces un pedido no se puede guardar en la cuenta. Por ejemplo, si tu socia borró, canceló o cambió la cotización al mismo tiempo, o tocó «No la mandé» en su teléfono. **El pedido no se pierde:** queda completo en tu teléfono. Entonces aparece arriba en Pedidos:

- **«Pedidos por revisar»:** cada pedido con su folio, por qué no se guardó, la fecha, la dirección, quién recibe, la tarjeta, el **«Total capturado»** y su anticipo. Puedes:
  - **«Recuperar en una cotización»**: abre una cotización con ese ramo para empezar otra vez;
  - **«Descartar captura»**: pregunta «¿Descartar la captura de este pedido?». Si tenía anticipo por revisar, pregunta «¿Descartar este pedido y su anticipo de $325?». Toca **«Sí, descartar»** para tirarlo o **«Conservar»** para dejarlo.
- **«Pagos por revisar»:**
  1. Toca **«Revisar pago»**.
  2. Elige el pedido.
  3. Enciende **«Ya revisé que este pago sigue sin anotarse»**.
  4. Toca **«Anotar en el pedido elegido»**.

  Si el pago era el anticipo de un pedido por revisar, dice «Es el anticipo de AB-0012 · Ramo Primavera. Recupera ese pedido y anótalo en el nuevo.».

**Antes de anotar un pago otra vez, revisa que no esté ya en el pedido**, para no cobrarlo dos veces.

### 2.11 Avisos de pedidos en el teléfono

- Se encienden en Ajustes › Preferencias › **«Avisos de pedidos»** (5.4). Solo funcionan en la app del teléfono y con tu cuenta.
- El aviso dice **«Pedidos de MACA»** y cuántos pedidos hay en el próximo turno.
- Llega 30 minutos antes del turno. Si no hay turno, llega a las 8:30.
- Al tocarlo se abre Pedidos.
- No avisa de pedidos en «Falta anticipo».

**Si no te llegan:** revisa que el teléfono deje a MACA mandar avisos. La app dice: «Permite los avisos de MACA en los ajustes del teléfono para recibirlos.»

### 2.12 Resultados de la temporada

Sirve para ver cómo te fue en una temporada fuerte: cuánto vendiste, cómo van los pedidos y cuántas cotizaciones te aceptaron.

1. En **Pedidos**, debajo del día, toca **«Resultados de Día de las Madres»**. De febrero a abril dice **«Resultados de San Valentín»**.
2. Arriba ves la temporada y sus fechas, por ejemplo «Entregas del 1 al 10 de mayo». Para ver otra, toca el nombre y elige en **«Temporada»**:
   - **«San Valentín»** (entregas del 1 al 16 de febrero);
   - **«Día de las Madres»** (entregas del 1 al 10 de mayo);
   - **«Otra»** («Tú eliges las fechas»): escribe **«Entregas desde»** y **«Hasta»**, por ejemplo «20 de febrero» y «3 de marzo», y toca **«Listo»**.
   Para cerrar sin cambiar, toca **«Cancelar»**.
3. La pantalla contesta tres preguntas:
   - **«¿Cuánto vendí?»**: el total y cuántos pedidos, por ejemplo «$12,400 · 9 pedidos». Si hay pedidos que aún esperan anticipo, debajo dice cuánto falta, por ejemplo «$1,800 por apartar».
   - **«¿Cómo van los pedidos?»**: cuántos hay en **«Por apartar»**, **«Apartados»**, **«Armando»**, **«Entregados»** y **«Cancelados»**. Toca una fila para ver esos pedidos.
   - **«¿Cuántas cotizaciones se aceptaron?»**: por ejemplo «7 de 10 enviadas · 70 %».
4. Para volver, toca **«‹ Pedidos»**.

**Cómo cuenta:**
- «Los pedidos cuentan por su fecha de entrega.» Un pedido de San Valentín que apartaste en enero cuenta en San Valentín.
- Lo vendido no incluye los cancelados ni los que siguen en «Por apartar».
- Las cotizaciones cuentan por el día en que las enviaste.
- Si no hay pedidos en esas fechas, dice «Sin pedidos en …» y ofrece **«Cotizar un ramo»**.

[CAPTURA: Resultados de la temporada con datos ficticios.]

---

## 3. Clientes

### 3.1 Buscar a una clienta

1. Toca la pestaña **Clientes**.
2. Escribe su nombre o su teléfono en **«Nombre o teléfono»**.
3. Toca su nombre para abrir su ficha.

Junto a cada nombre sale cuántos pedidos o cotizaciones tiene, o **«Nueva»**.

![lista de Clientes con tres clientas de ejemplo](img/10-clientes.png)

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
- **«Cotizar»**: abre **«Desde un ramo»** y la cotización ya sale para ella (ver 1.1).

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
- **Cada ramo** muestra su foto, su precio y lo que lleva, por ejemplo «rosa roja ×24 · follaje». Mientras la foto carga, ves un recuadro liso en su lugar (0.1).
- **Cada insumo** muestra su precio, por ejemplo «$25.00 el tallo».
- Al final de la lista están:
  - **«Cargar desde Excel»** (ver 4.4);
  - **«Mostrar lo que no está disponible»**: enciéndelo para ver lo que apagaste.

![Catálogo en Ramos](img/11-ramos.png)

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
   - **«Tipo»**: flor, surtido, follaje, insumo o «Regalo o adicional».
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

**Si te sales con cambios sin guardar**, con **‹ Catálogo** o tocando otra pestaña de abajo (por ejemplo **Pedidos**), la app pregunta **«¿Salir sin guardar los cambios?»**:
- **«Seguir editando»**: te quedas en la ficha y no pierdes nada;
- **«Descartar cambios»** (en rojo): tira lo que escribiste y te lleva a donde ibas.

### 4.4 Cargar tu lista desde Excel

Sirve para meter muchos insumos de una vez. Puedes elegir un archivo de Excel (**.xlsx**), un CSV o pegar las celdas.

**Prepara tu hoja:**
1. Pon la lista de insumos en la **primera hoja** del libro. MACA solo lee esa.
2. Arriba de cada columna escribe qué dato es. No tienen que llamarse igual que en MACA: la app entiende nombres comunes («producto», «categoría», «costo», «piezas por paquete», «notas»…). Si hay títulos o fechas arriba, no pasa nada: busca los encabezados en las primeras 10 filas.
3. Hacen falta cuatro datos: nombre, tipo, unidad y precio del paquete.
   - `tipo`: flor, surtido, follaje, insumo o adicional.
   - `unidad`: tallo, pieza, varita, manojo, pliego, cuadro, metro o paquete.
4. Pueden venir además: unidades por paquete, si aplica el factor (sí o no), sinónimos, precio de temporada y nota.
5. Máximo 1000 filas por importación y 2 MB por carga (un Excel .xlsx puede tener hasta 5000 filas, pero solo entran 1000 por vez; las demás salen con «pasa del máximo de 1000 filas por importación»: divídelo en tandas).
6. Si tu Excel tiene contraseña o es antiguo (.xls), o está guardado como «Libro binario» (.xlsb), guárdalo de nuevo como **«Libro de Excel»** (.xlsx) sin contraseña.

**Carga:**
1. En Catálogo, toca **«Cargar desde Excel»**.
2. Toca **«Elegir archivo»** y elige tu archivo: Excel (.xlsx) o CSV.
3. Revisa la pantalla:
   - cuántas cosas entran («11 flores e insumos»);
   - **«Usé:»**: cada columna de tu hoja y el dato que llenó, por ejemplo «Producto → nombre»;
   - **«Dejé fuera:»**: las columnas que no usó y por qué («no sé qué dato es», «no tiene encabezado», «ya usé …»);
   - **«Por corregir»**: las filas con problema y por qué;
   - **«Así se van a cargar»**: cada fila con su precio.
4. Toca el botón de abajo, por ejemplo **«Cargar 11 flores e insumos»**.

**Si te sales antes de cargar** (con **‹ Catálogo** o tocando otra pestaña) y la lista ya está lista, la app pregunta **«¿Salir sin cargar la lista?»**:
- **«Seguir con la carga»**: te quedas;
- **«Descartar la carga»** (en rojo): sales sin cargar nada.

Si la carga falló o no hay nada que cargar, sale sin preguntar.

**Después de cargar:**
- Catálogo abre en Insumos, con lo nuevo primero y marcado **«Nuevo»**.
- Si te equivocaste de archivo, toca **«Deshacer»**. Quita lo de esa carga que no hayas cambiado ni usado en un ramo.
- Cada fila que quedó fuera trae **«Agregar»**. Ábrela, completa lo que falta y guarda.
- «Nuevo» y «Deshacer» duran hasta que sales de Catálogo o cargas otra vez.

**Sin archivo:** puedes tocar **«Pegar celdas»**:
1. Copia las celdas de tu hoja con sus títulos.
2. Pégalas en **«Tu lista»**.
3. Toca **«Revisar la lista»**.

**Si algo falla:**
- «Corrige el archivo en Excel» → ninguna fila sirve. Lee el motivo de cada fila, corrige y vuelve a cargar.
- «No encontré una fila de encabezados en las primeras 10 filas…» → pon arriba de cada columna qué dato es, por ejemplo nombre, tipo, unidad y precio.
- «No encontré la columna de …» → falta uno de los cuatro datos obligatorios, o su título no se reconoce. La app te deja decirle cuál columna es o elegir un valor para toda la lista; si prefieres, cámbiale el título en tu hoja y vuelve a cargar.
- «Fila 7: falta el precio.» → esa fila no entra. Corrígela en tu hoja, o usa «Agregar» después de cargar.
- «Ese Excel tiene contraseña o es antiguo. Guárdalo de nuevo sin contraseña.» → quítale la contraseña y guárdalo como «Libro de Excel».
- «Ese Excel está guardado en otro formato. Guárdalo como «Libro de Excel» y elígelo otra vez.» → guárdalo como .xlsx.
- «Ese archivo no se puede abrir como Excel. Elige un libro de Excel o un CSV.» → elige otro archivo.
- «No pude abrir el archivo. Guárdalo de nuevo en Excel o pega tus celdas.» → el archivo está dañado; guárdalo de nuevo o pega las celdas.
- «Pon la lista de insumos en la primera hoja del archivo.» → la primera hoja está vacía; mueve ahí tu lista.
- «El archivo tiene más de 5000 filas. Divídelo en tandas.» o «El archivo es demasiado grande. Divídelo en tandas.» → parte la hoja en dos.
- «El archivo pasa de 2 MB. Divídelo en tandas.» → parte la hoja en dos.
- «No pude leer el archivo. Elígelo otra vez o pega tus celdas.» → vuelve a elegir el archivo o pega las celdas.

![pantalla «Cargar desde Excel» con una fila por corregir](img/12-excel.png)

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

Si sales del ramo con cambios sin guardar, con **‹ Catálogo** o tocando otra pestaña, la app pregunta **«¿Salir sin guardar los cambios?»**, igual que en 4.3.

### 4.7 Cotizar desde la ficha del ramo

Junto al nombre del ramo:
- **«Cotizar este ramo»** abre **«Ajustar la cotización»** con ese ramo (sigue en 1.2);
- si cambiaste algo sin guardar, el botón dice **«Guardar y cotizar»**: guarda y luego abre la cotización.

Si el ramo está apagado, el botón no aparece.

---

## 5. Ajustes

Toca la pestaña **Ajustes**. Arriba dice **«Ajustes»** y, al lado, **«Taller MACA»**. Debajo hay una fila por tema. Cada fila dice cómo está hoy:

| Fila | Qué dice debajo (ejemplo inventado) | Apartado |
|---|---|---|
| **«Precios y descuentos»** | «Te cuesta $200, lo vendes en $500» y «× 2.50 sobre tu costo» | 5.1 |
| **«Reglas de tus cotizaciones»** | «Vigencia 5 días · anticipo 40 %» | 5.3 |
| **«Preferencias»** | «Vibración, avisos y fechas especiales» | 5.4 y 5.2 |
| **«Cuenta»** | Quién entró, por ejemplo «Ana Ficticia · Administradora», o «Sin cuenta». Si alguien pidió entrar, «1 por aprobar». | 5.5 |
| **«Guardado y avisos»** | Cómo va el guardado, por ejemplo «Todo guardado · 10:42» o «1 aviso por revisar» | 5.6 |
| **«Ayuda»** | — | 5.7 |

Las **«Fechas especiales»** ahora están dentro de **«Preferencias»** (5.2).

![Ajustes (foto de la versión 0.5.0; falta la fila «Guardado y avisos»)](img/13-ajustes.png)

[CAPTURA nueva: Ajustes con las seis filas de la versión 0.6.0.]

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

> Antes de cambiar precios tienes que haber entrado con tu cuenta. Si no, sale «Para cambiar precios, entra con tu cuenta en «Cuenta».».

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
2. En su lugar sale «Quitaste al 80 %.» con **«Deshacer»**, por si te equivocaste.
3. Toca **«Guardar precios»**.

**Guardar o descartar:**
- **«Guardar precios»** guarda todo. Sale «Guardé tus precios en este teléfono.».
- **«Descartar cambios»** tira lo que cambiaste. En su lugar sale, por ejemplo, «Descartaste 2 cambios.» con **«Deshacer»**. «Deshacer» te devuelve los cambios mientras sigas en Precios y no empieces otro cambio.

**Si algo falla:**
- «Revisa el precio de …» → a un precio le falta el nombre o el factor no es válido.
- El botón dice «Ya tienes «Al 80 %»» → ese descuento ya existe.
- El botón dice «Ya tienes 10 precios» → quita uno antes de agregar otro.

> El nombre de cada descuento dice qué porcentaje real es de tu precio completo. Por eso los precios que trae la app se llaman «Al 69 %» y «Al 67 %» (decisión D-012).

![Precios y descuentos con tres precios de ejemplo](img/14-precios.png)

### 5.2 Fechas especiales

Sirven para que MACA te avise **una semana antes** de una fecha en que se venden muchas flores, y te prepare una promoción.

> **Solo funcionan en la app del teléfono.** En el navegador, el interruptor dice «Solo en la app del teléfono».

**Lo que ya viene:** siete fechas de México: San Valentín, Día de la Mujer, Día de las Flores Amarillas, Día de las Madres, Graduaciones, Día de Muertos y Navidad. Vienen **apagadas**.

**Encender los avisos:**
1. En Ajustes, toca **«Preferencias»** y baja hasta **«Fechas especiales»**.
2. Enciende su interruptor. Debajo dice, por ejemplo, «7 con aviso · próxima: Navidad».
3. Salen las tres fechas más cercanas. Para ver todas, toca **«Ver tus 7 fechas»**.
4. Cada fecha tiene su propio interruptor. Apágalo para no recibir ese aviso. La fecha dice entonces «· sin aviso».

Si apagas el interruptor general, no llega ningún aviso, y debajo dice «Sin avisos».

**Agregar una fecha tuya** (por ejemplo, el aniversario de la florería):
1. Toca **«Agregar fecha»**.
2. Se abre **«Fecha nueva»**. Escribe el **«Nombre»**.
3. Escribe el **«Día»** así: **15 de mayo**. También sirve «15 may» o «15/5».
4. Toca **«Guardar fecha»**. Si te arrepientes, toca **«Cancelar»**.

Puedes tener hasta 30 fechas tuyas. Si ya tienes 30, sale «Ya tienes 30 fechas tuyas. Quita una para agregar otra.».

**Cambiar una fecha:**
1. Toca su nombre. Se abre **«Cambiar fecha»**.
2. Cambia el nombre o el día y toca **«Guardar fecha»**.

Si cambiaste una fecha de México, sale **«Volver al 14 de febrero»** (o «Volver a San Valentín, 14 de febrero»). Tócalo para regresarla a como venía, y luego **«Guardar fecha»**.

**Quitar una fecha tuya:**
1. Toca su nombre.
2. Toca **«Quitar fecha»**.
3. En su lugar sale «Quitaste Aniversario.» con **«Deshacer»**. Dura hasta que sales de Ajustes.

Las fechas de México **no se quitan**: solo se apagan con su interruptor.

**Cuando llega el aviso:**
- Llega a las 9 de la mañana, siete días antes. Dice «Se acerca San Valentín» y «Falta una semana. Prepara una promoción en Precios y descuentos.».
- Al tocarlo se abre **«Precios y descuentos»** con un precio nuevo marcado, por ejemplo **«Promoción de San Valentín»**.
- Ajusta su regla (5.1) y toca **«Guardar precios»**. **Si no lo tocas, no se guarda.**
- Después, al cotizar, eliges ese precio en «Precios de tu regla» (1.3).

**Si algo falla:**
- «Permite los avisos de MACA en los ajustes del teléfono para recibirlos.» → da el permiso en los ajustes del teléfono.
- «Escribe un nombre para la fecha.» o «Escribe el día y el mes, como 15 de mayo.» → falta un dato o no se entendió.
- «Febrero no tiene día 30.» → ese día no existe.
- «No pude guardar el cambio. Vuelve a intentarlo.» → vuelve a intentarlo.
- «No pude leer todas tus fechas guardadas. Revísalas: lo que cambies se guarda de nuevo.» → revisa tu lista; lo que cambies se guarda bien.
- Si el aviso abre Precios y dice «Entra con tu cuenta en «Cuenta» para preparar Promoción de San Valentín.», entra con tu cuenta (5.5).
- «Ya tienes 10 precios. Quita o ajusta uno para preparar Promoción de San Valentín.» → quita un precio que ya no uses (5.1).

![Fechas especiales encendidas con tres fechas](img/15-fechas.png)

### 5.3 Reglas de tus cotizaciones

Aquí decides cuántos días vale una cotización y de cuánto es el anticipo.

1. En Ajustes, toca **«Reglas de tus cotizaciones»**.
2. En **«Días de vigencia»**, escribe de 1 a 60 días. Ejemplo inventado: 5.
3. En **«Anticipo para reservar (%)»**, escribe de 0 a 100. Ejemplo inventado: 40.
4. Toca **«Guardar reglas»**. Solo se activa si cambiaste algo.

Sale «Guardé la vigencia y el anticipo de tus cotizaciones.».

**A qué le afecta:**
- A las cotizaciones que **envíes desde ahora**: la tarjeta dice «Válida hasta el …» y «Anticipo para reservar: $…» con las reglas nuevas.
- Las que ya mandaste conservan lo que dice su tarjeta.
- El atajo **«Usar anticipo de $…»** al apartar un pedido (2.2) usa este porcentaje.

**Sin cuenta:** si no has entrado con tu cuenta, solo ves tus reglas y el aviso «Entra con tu cuenta en «Cuenta» para cambiar estas reglas.».

**Si algo falla:**
- «Escribe de 1 a 60 días.» o «Escribe de 0 a 100.» → el número está fuera de rango.

### 5.4 Preferencias

Son cuatro interruptores. Cada cambio se guarda solo, en este teléfono. Debajo de ellos están las **«Fechas especiales»** (5.2).

| Interruptor | Qué hace |
|---|---|
| **«Vibración»** | «Respuesta suave al tocar botones». |
| **«Sonidos»** | «Ramos, envíos, pagos y entregas». Por ejemplo, suena al tocar «Ya la mandé» (1.6). Solo en la app del teléfono. |
| **«Avisos de pedidos»** | «Antes del próximo turno» (ver 2.11). Solo en la app del teléfono y con tu cuenta. Si no has entrado, dice «Entra con tu cuenta para recibirlos». |
| **«Reducir movimiento»** | Apagado sigue al teléfono («Igual que el teléfono»). Encendido pone «Menos animaciones en toda la app»; por ejemplo, el recuadro de las fotos que cargan no parpadea. |

**Si algo falla:**
- «No se guardó la preferencia. Inténtalo otra vez.» → vuelve a tocar el interruptor.
- «Permite los avisos de MACA en los ajustes del teléfono para recibirlos.» → da el permiso en los ajustes del teléfono.
- «No pude actualizar los avisos. Revisa tus pedidos en la agenda.» → revisa Pedidos a mano mientras tanto.

### 5.5 Cuenta

Aquí entras o creas tu cuenta, cambias tu contraseña, cierras sesión, cambias de cuenta, borras tu cuenta y, si eres administradora, apruebas quién entra al taller. Lo de guardar está aparte, en **«Guardado y avisos»** (5.6).

**Qué dice la fila en Ajustes:** quién entró, con su rol, por ejemplo «Ana Ficticia · Administradora». Si no has entrado, dice «Sin cuenta». Si alguien pidió entrar, al lado sale «1 por aprobar» (solo llega este aviso dentro de la app; no llega correo).

**Entrar o crear cuenta:** arriba hay dos opciones, **«Iniciar sesión»** y **«Crear cuenta»**.
- Si ya tienes acceso, escribe tu correo y contraseña y toca **«Entrar con mi cuenta»**.
- Si eres nueva, elige **«Crear cuenta»**, llena los cuatro campos y toca **«Crear cuenta y pedir acceso»** (ver 0.2). Espera a que una administradora te apruebe.

> **Cuidado antes de entrar.** Si trabajaste sin cuenta, lo guardado solo en este teléfono se reemplaza con lo del taller cuando entras. La pantalla lo avisa debajo de los campos.

**Ya con la sesión abierta,** arriba ves tu nombre, qué puedes hacer («Administradora: cambia todo y aprueba personas.» o «Colaboradora: cotiza y registra clientas.») y qué no, y «Lo que guardes aquí también lo ve el resto del equipo.»

**Qué puede hacer cada rol:**
- **Colaboradora** (por ejemplo, Dora Ficticia): cotiza y registra clientas. Puede además cambiar **«Catálogo, precios y reglas»** y **«Pedidos y pagos»** si una administradora se lo permite. Sin permiso, esas cosas las cambia una administradora.
- **Administradora** (por ejemplo, Ana Ficticia): cambia todo y administra **«Personas»**.

**Cambiar tu contraseña:**
1. Toca **«Cambiar contraseña»**.
2. Escribe **«Contraseña actual»**, **«Contraseña nueva»** (al menos 6 letras o números) y **«Repite la contraseña nueva»**. Con **«Mostrar»** ves lo que escribiste.
3. Toca **«Cambiar contraseña»**. Mientras tanto dice «Guardando…».
4. Sale «Contraseña cambiada.» y «Usa la nueva la próxima vez que entres con tu cuenta. Este teléfono sigue guardando como antes.» Toca **«Volver a Cuenta»**.

Si algo falla, la pantalla dice qué corregir, por ejemplo «No es igual a la contraseña nueva.» o «La contraseña nueva es igual a la actual.». Sin internet dice «Sin conexión. Vuelve a intentarlo cuando tengas internet.». Si dice «No pude cambiar tu contraseña. Tu contraseña anterior sigue igual.», sigue usando la anterior. Para salir sin cambiar nada, toca **«Cancelar»** o **«‹ Cuenta»**.

**Cerrar sesión, cambiar de cuenta y borrar tu cuenta** (están aparte, debajo de «Cambiar contraseña»):
- **Cerrar sesión:** toca **«Cerrar sesión»**. La app pregunta; confirma con **«Cerrar sesión»** o toca **«Seguir dentro»**. Si hay cambios sin enviar, la pregunta lo dice: se quedan en este teléfono hasta que vuelvas a entrar. Antes puedes subirlos con **«Guardar todo ahora»** (5.6).
- **Cambiar de cuenta:** toca **«Cambiar de cuenta»**, escribe el otro correo y contraseña y toca **«Entrar con mi cuenta»** (o **«Cancelar»**). Lo que no se había enviado de la cuenta anterior no se borra: la app te pregunta qué hacer con ello.
- **Borrar mi cuenta:** abajo, toca **«Borrar mi cuenta…»**, escribe **«Tu contraseña»** y toca **«Borrar mi cuenta»**. La app pregunta «¿Borrar tu cuenta? No se puede deshacer.»: **«Conservar»** o **«Borrar»**. Tu correo y contraseña dejan de servir y este teléfono borra lo tuyo; lo que guardaste en la cuenta del taller se queda.

**Aviso de privacidad:** hasta abajo puede salir **«Aviso de privacidad»**. Se abre en el navegador. Si dice «No pude abrir el aviso de privacidad. Revisa tu internet.», revisa tu conexión. [VERIFICAR con MACA: el enlace solo sale si la versión instalada trae la dirección del aviso.]

#### Personas (solo administradoras)

En **Ajustes** › **«Cuenta»** aparece **«Personas»**. Cuando alguien pide entrar, ves «1 persona espera tu aprobación» y, en Ajustes, el aviso **«1 por aprobar»** (dentro de la app; no llega correo).

1. **Quién espera:** nombre y correo de quien pidió acceso, por ejemplo Dora Ficticia (`dora.ficticia@ejemplo.test`), con el rol y los permisos que quedarían.
2. **«Correo sin confirmar: revisa que sea de alguien que conoces.»** sale junto a la solicitud si esa persona aún no confirma su correo. Es solo un aviso: **«Aprobar a …»** sigue disponible.
3. **Aprobar:** antes de tocar **«Aprobar a …»** (con su nombre) elige su rol y permisos con los interruptores: **«Administradora»** («Puede cambiar todo y aprobar personas»), **«Catálogo, precios y reglas»** y **«Pedidos y pagos»**. Sin ninguno queda como colaboradora que cotiza y registra clientas.
4. **«Rechazar»:** pregunta «¿Rechazar a …? Su solicitud se borra; puede volver a pedirla.» con **«Conservar»** y **«Rechazar»**.
5. **«Cambiar permisos»:** en la fila de cada persona activa. Ajusta los interruptores y toca **«Guardar permisos»** (o **«Cancelar»**).
6. **«Quitar acceso»:** abre una ventana que pregunta antes; **«Conservar»** va primero. Si confirmas, esa persona sale del taller y su teléfono borra lo suyo la próxima vez que se conecte; lo que ya guardó en la cuenta se queda. No sale esta opción en tu propia fila.

![Cuenta y Personas (foto de la versión 0.5.0; el estado de guardado ya no está aquí)](img/16-cuenta.png)

[CAPTURA nueva: Cuenta de la versión 0.6.0, con «Cambiar contraseña».]

### 5.6 Guardado y avisos

Aquí ves si lo que hiciste ya llegó a la cuenta del taller. Llegas desde Ajustes › **«Guardado y avisos»**, o tocando el estado de guardado de la barra de arriba.

Arriba dice cómo va y, debajo, «No hay nada pendiente.» o, por ejemplo, «3 cambios por enviar.».

| Lo que dice | Qué quiere decir | Qué hacer |
|---|---|---|
| «Todo guardado · 10:42» | Todo está en la cuenta; la hora es la última vez que se guardó. | Nada. |
| «Guardando 2 cambios…» | Está subiendo. | Espera. |
| «Sin conexión · 3 en espera» o «Sin respuesta · 3 en espera» | No hay internet, o el servidor no contesta. Lo tuyo está en el teléfono. | Espera a tener internet. Sube solo. |
| «Guardado solo aquí» | No has entrado con tu cuenta. | Entra en **«Cuenta»** (5.5). |
| «Escribe otra vez tu contraseña» | La cuenta pide tu contraseña de nuevo. | Toca **«Escribir mi contraseña en Cuenta»**. |
| «Entra otra vez con tu cuenta» | Este teléfono se desconectó de la cuenta. | Entra otra vez en **«Cuenta»**. |
| «Tu cuenta ya no tiene acceso» | Una administradora te quitó el acceso. | Habla con ella. |
| «Actualiza la app para seguir guardando» | Hay una versión nueva. | Instala la versión nueva (6). |
| «1 cambio con conflicto» | Tú y tu socia cambiaron lo mismo a la vez. | Revisa abajo. |
| «1 aviso por revisar» | Un cambio chocó o no se pudo guardar. | Revisa abajo. |

**Guardar todo ahora:** toca **«Guardar todo ahora»** para subir lo pendiente al instante.

**Avisos por revisar:** si un cambio chocó o no pudo guardarse, salen bajo **«Cambios que no se pudieron guardar»** o **«Cambios al mismo tiempo»**. Usa **«Revisar en Precios y descuentos»**, **«Abrir cotización»**, **«Quitar aviso»**, **«Borrar …»** o **«Entendido»**. Se aplican al salir de la pantalla y mientras sigas aquí puedes tocar **«Deshacer»**.

[CAPTURA: Guardado y avisos con un aviso por revisar.]

### 5.7 Ayuda

1. En Ajustes, toca **«Ayuda»**.
2. Arriba ves:
   - «Código de este teléfono: …», si ya entraste con tu cuenta;
   - dónde están tus datos, por ejemplo «Tus datos están en este teléfono, protegidos y cifrados.»;
   - la versión, por ejemplo «Versión 0.6.0 · Android».
3. Si algo no se guarda bien, toca **«Revisar que todo guarde bien»**. Mientras revisa dice «Revisando».
4. Al terminar dice, por ejemplo, «12 de 12 revisiones pasan.».

La revisión se hace en un espacio aparte: **no cambia tus datos**.

**Si algo falla:**
- Alguna revisión sale con **✗** → toma una foto de la pantalla y avisa a Ignacio por WhatsApp al 351 121 3162.
- «No pude revisar la app. Vuelve a intentarlo.» → vuelve a tocar el botón.

Cuando pidas ayuda, di la versión que sale aquí.

---

## 6. Si algo sale mal

| Lo que ves | Qué hacer |
|---|---|
| «No pude guardar este cambio. Vuelve a intentarlo.» | Espera un momento y vuelve a intentar. Si sigue, revisa tu internet. |
| «No pudimos completar este cambio. Intenta de nuevo.» (en una cotización) | Vuelve a tocar el botón. Si sigue, revisa tu internet. |
| «Por guardar en tu cuenta» con «Volver a intentar» | Está guardado en tu teléfono y falta subirlo a la cuenta. Toca «Volver a intentar» cuando tengas internet. |
| «Hay una versión nueva de MACA: actualiza la app para seguir guardando en tu cuenta.» | Instala la versión nueva. [VERIFICAR con MACA: la app solo da el aviso; hay que decidir desde dónde instalan la versión nueva.] |
| «Esto ya no existe: tu socia lo borró.» | Tu socia borró eso al mismo tiempo. Habla con ella antes de volver a crearlo. |
| «Tu socia cambió esta cotización. Revísala.» | Vale lo que hizo tu socia. Revisa la cotización antes de seguir. |
| «2 avisos por revisar» en el guardado | Ve a Ajustes › «Guardado y avisos» (5.6). |
| «El pedido ya no está disponible. Revisa tus avisos en Ajustes.» | Ese pedido ya no existe. Revisa los avisos en Ajustes. |
| Una pantalla se queda en blanco o la app se cierra | Cierra MACA y ábrela otra vez. Si sigue, avisa a Ignacio por WhatsApp al 351 121 3162, con una foto de la pantalla y la versión de Ayuda (5.7). |

---

### Notas para quien revise este borrador (no van en el manual)

**A. Qué cambió respecto al borrador v1 (715a1b0, 11 dic)**

1. **Encabezado:** ahora dice «según `main` 1bd5eb6 del 12 dic 2026». La lista de [VERIFICAR] pasó a esta nota D.
2. **Sección 1, Cotizar (nueva, P-06 #253):** 12 apartados escritos contra `HomeScreen.tsx`, `QuoteLists.tsx`, `QuoteFlow.tsx`, `QuoteShareScreen.tsx` y `quote/actions.ts`. Cubre empezar desde un ramo, ajustar receta y precio, «Para», «Ver tarjeta», «Enviar», «No la mandé», «Ya la mandé» con su pregunta, «Por revisar», «Pendientes», «Todas las cotizaciones» con filtros, «Ya aceptó» y «No le interesó» con «Deshacer», «Vencida», «Hacer otra versión», «Cancelar cotización», descartar el borrador, «Guardar como ramo nuevo» y «Apartar el pedido».
3. **Nombres que ya no existen:** «Ya la envié» ahora es «Ya la mandé»; «Convertir en pedido» ahora es «Apartar el pedido»; «Compartir» de la tarjeta ahora es «Enviar». Se cambiaron en 1, 2.2 y 3.4.
4. **Sección 5, Ajustes (P-07 #256):** se escribieron 5.2 a 5.6 completas. En el tablero, «Ajustes · Taller MACA» se corrigió: «Taller MACA» va al lado del título. Se agregó la tabla de filas. 5.1: «Descartar cambios» ya no es sin vuelta atrás; deja «Deshacer». «Quitar» precio describe el texto «Quitaste …». 5.2: «Restaurar fechas de México» ya no existe. Las fechas de México solo se apagan y «Volver al …» devuelve su día. «Quitar fecha» deja «Deshacer». 5.5: «Quitar aviso», «Borrar …» y «Entendido» se aplican al salir y tienen «Deshacer».
5. **#260 (detalle del pedido):** 2.4 suma el teléfono de quien recibe con «Llamar» y «Escribir», «Costo de envío · $…» y «Ver en agenda». 2.2 avisa que el teléfono se ve después en el detalle. La nota 4 del v1 queda resuelta.
6. **#264 (Catálogo):** 4.3 ya no dice que cambiar de pestaña pierde lo escrito. Ahora pregunta «¿Salir sin guardar los cambios?». 4.4 suma «¿Salir sin cargar la lista?», con «Descartar la carga» y «Seguir con la carga». 4.6 dice que el ramo también pregunta. La nota 7 del v1 queda resuelta.
7. **#269 (siluetas de carga):** 0.1 y 4.1 explican el recuadro de las fotos que cargan. 5.4 dice que «Reducir movimiento» lo deja quieto.
8. **Otros ajustes de P-06 en lo ya escrito:**
   - 2.7: el error de imagen ahora es «No pudimos preparar la imagen. Puedes compartir el texto.», con «Compartir texto». «El texto quedó copiado» solo sale en el navegador, porque el teléfono ya no copia (P-06).
   - 2.10: el pedido que la cuenta no tomó queda completo, con motivo, total y anticipo; se suman «Conservar» y la pregunta que nombra el anticipo.
   - 2.2: «Descartar el pedido» al salir, y el nombre exacto de los campos «Nombre de quien recibe» y «¿Por qué confirmas sin anticipo?».
   - 2.3: venta en tienda desde «Para».
   - 2.4: «Pagado de más».
   - 6: se suman dos mensajes de la cotización.
9. **Palabras (0.3):** se suman «Tarjeta (de la cotización)», «Vigencia» y «Por responder».

**B. Notas del v1 que siguen abiertas**

1. **«Cargar desde Excel» ya acepta .xlsx** (P-23, 14 dic). Resuelta. El botón ya no dice «CSV»: es «Elegir archivo» y debajo dice «Excel (.xlsx) o CSV» (`ImportScreen.tsx:468`).
2. **«Forma de calcular» / «Porcentajes corregidos»** ya no están en la pantalla, aunque el criterio CA-COT-11 todavía los menciona. No se volvió a revisar el criterio.
3. **Diferencias que siguen con `docs/residencia/ux/10-flujos.md`** (leído al 12 dic):
   - F-09 no describe el envío («Marcar en espera de envío» → «Salió a envío»).
   - F-09b dice que se pide «qué pasa con el anticipo»; la pantalla pregunta «¿Qué acordaste con el cliente?» (Crédito, Reembolso o Ninguno).
   - F-11: «Elegir archivo del catálogo completo» existe solo en web (`ImportScreen.tsx:436`).
   - F-13: la clave existe solo en web; en el teléfono se usa el bloqueo del teléfono.
   - Ya coinciden: F-06 (sin anticipo), F-12 («Quitar» y «Deshacer»), F-14 (fechas al final de Ajustes, «Agregar fecha») y F-08 (#260).
4. **Sin vuelta atrás, hoy:** borrar un insumo o un ramo, cancelar un pedido y «Cancelar cotización». También aceptar o rechazar una cotización después de salir de la tarjeta. El manual advierte en cada uno.
5. **Clientes:** no hay borrar ni unir fichas (134-C).
6. **Turnos y zonas de envío sin pantalla (hueco del producto).** Sigue igual que en el v1: `seed.ts:21` y `:32`, `OrderWizard.tsx:306` y `:331`.
7. **«Pedidos está en pausa»:** sin cambios respecto al v1 (`engine.ts:91` para el texto).

**C. Cosas nuevas que vale la pena mirar**

1. **Descartar un borrador guardado lo deja en «Canceladas»:** `discardDraft` hace la transición a `cancelada` (`quote/repository.ts:672-681`). Para la florista, un borrador que tiró aparece en «Canceladas». ¿Es lo esperado?
2. **«Por presupuesto» y «Ramo especial» siguen en «Muy pronto»:** `Root.tsx` no pasa `availableWays` a `HomeScreen`.
3. **Fechas especiales en web:** el interruptor está apagado y dice «Solo en la app del teléfono», pero «Agregar fecha» sí aparece (`SpecialDates.tsx`). En web se pueden agregar fechas que nunca avisan.
4. **Entrar con la cuenta reemplaza lo local:** el aviso de `DeviceScreen.tsx` lo dice. El manual lo pone como «Cuidado». Conviene confirmarlo con Ignacio antes de dar el manual.
5. **Textos que P-06 deja para #63:** «Quedó por responder.» y «Vencida · del 10 de diciembre» (E-057, aceptado). El manual los usa tal cual.

**D. Lista de [VERIFICAR] (4 marcas en el texto; el contacto de soporte se resolvió el 13 de diciembre)**

1. 1.5: si WhatsApp recibe la imagen y el texto, o solo la imagen. Es el Minor 2 aceptado en E-057 y no se ha medido en el teléfono.
2. 1.5: que al volver de WhatsApp, en el Galaxy S21, diga «Por responder». E-057 lo deja en SKIP para #254.
3. 6: la app solo avisa «Hay una versión nueva de MACA…» (`useSession.ts:544`); desde dónde se instala lo decide MACA con Ignacio (el APK sale como prerelease, ver manual técnico).
4. 5.5: el enlace «Aviso de privacidad» solo sale si la versión trae la dirección del aviso (`EXPO_PUBLIC_PRIVACY_URL`, `ui/passwordForm.ts:29`). Hay que decidir si se publica.

Resuelto el 14 dic: cada persona crea su propia cuenta y una administradora la aprueba (P-21), así que ya no hay que repartir correo y contraseña.

Resuelto: el soporte es Ignacio por WhatsApp al 351 121 3162, el mismo contacto de Ayuda (5.7 y 6).

**E. Capturas:** las 16 marcas tienen su foto en `img/`, tomadas de los recorridos de Edge con datos ficticios. Algunas vienen de la rama con turnos y «Por presupuesto» (#95, #48), que se publican antes del piloto. Con la 0.6.0 faltan 4: Ajustes con seis filas (cambia 13), Cuenta con «Cambiar contraseña» (cambia 16), Guardado y avisos (nueva) y Resultados de la temporada (nueva). Están marcadas **[CAPTURA]** en el texto.

**F. Comprobación de textos de botón contra el código** (grep en `product/app/src`, 12 dic). Se encontraron los 24 textos:

| Texto | Dónde está (primer resultado) |
|---|---|
| Ya la mandé | `quote/actions.ts:20` |
| No la mandé | `ui/QuoteShareScreen.tsx:413` |
| Apartar el pedido | `ui/QuoteShareScreen.tsx:408` |
| Ver tarjeta | `ui/QuoteFlow.tsx:436` |
| Hacer otra versión | `ui/QuoteShareScreen.tsx:403` |
| Enviar otra vez | `ui/QuoteShareScreen.tsx:509` |
| Guardar como ramo nuevo | `ui/QuoteShareScreen.tsx:461` |
| Sí, cancelar cotización | `quote/actions.ts:15` |
| Sí, la mandé | `quote/actions.ts:20` |
| Usar los precios de hoy | `ui/QuoteFlow.tsx:512` |
| Guardar fecha | `ui/SpecialDateSheet.tsx:91` |
| Guardar reglas | `ui/QuoteRulesScreen.tsx:61` |
| Guardar todo ahora | `ui/DeviceScreen.tsx:79` |
| Entrar con mi cuenta | `ui/DeviceScreen.tsx:75` |
| Quitar aviso | `ui/deviceNotices.ts:65` |
| Seguir con la carga | `ui/ImportScreen.tsx:413` |
| Descartar la carga | `ui/ImportScreen.tsx:404` |
| Llamar / Escribir | `ui/OrderDetail.tsx:159` y `:161` |
| Agregar flor o insumo | `ui/CatalogScreen.tsx:35` (también en `QuoteFlow.tsx`) |
| Usar esa ficha | `ui/ClientsScreen.tsx:239` |
| Seguir editando | `ui/RamoScreen.tsx:536` (también en `QuoteFlow.tsx` y `InsumoScreen.tsx`) |
| Cancelar cotización, Quitar fecha | Aparecen 3 y 2 veces, contando `flows/`. |

Además se confirmaron textos de mensajes:
- «Hay un precio para revisar en tu cotización.» (`ui/pricingPreview.ts:80`);
- «Volver al …» / «Volver a …, …» (`ui/SpecialDateSheet.tsx:86`);
- «… no tiene día N.» (`specialDates/dates.ts:106`);
- el aviso de iPhone (`ui/DeviceScreen.tsx:134`);
- «Por guardar en tu cuenta» (`ui/OrdersScreen.tsx:33`).

El «Quitaste …» de las fechas dura hasta salir de Ajustes (`ui/SpecialDates.tsx:23`).

**G. Qué cambió al alinear con la 0.6.0 (`main` d560836, 14 dic)**

1. **#311 (#174, B-R2):** la fila «Cuenta» dice quién entró («Nombre · Rol» o «Sin cuenta») y el guardado pasó a su propia fila y pantalla, «Guardado y avisos» (nuevo 5.6, `DeviceScreen.tsx` con `view='guardado'`, textos en `saveStatus.ts`). Se quitó el aviso «Hay N avisos por revisar en «Cuenta».» con «Abrir Cuenta», que ya no existe (`AjustesScreen.tsx:65`). 2.1 y la tabla de 6 apuntan a la nueva pantalla. 5.5 suma «Cambiar contraseña» (`ChangePasswordScreen.tsx`) y «Aviso de privacidad».
2. **P-21:** «Fechas especiales» ya no está al final de Ajustes; está dentro de «Preferencias» (`PreferencesScreen.tsx:59`). La fila dice «Vibración, avisos y fechas especiales» (`settingsRows.ts`).
3. **#322 (P-27 C2):** nuevo 2.12, «Resultados de la temporada» (`SeasonResultsScreen.tsx`, `seasonResults.ts`, `season-report.ts`).
4. **#310:** Ayuda pasa a 5.7 y dice «Versión 0.6.0».
5. **Pendiente de #326 (NUBE-232B, borrador sin fusionar):** si se fusiona, la contraseña pide al menos 8 y rechaza las comunes. Entonces hay que cambiar «al menos 6» en 0.2 y 5.5.
6. Sin cambio para la florista: #316 (ya estaba «Elegir archivo»), #324 y #327 (solo dominio, sin pantalla).

**H. Preguntas para que Ignacio cierre con Mayra y Stephanie esta semana (con la respuesta que sugiero)**

1. **¿Desde dónde instalan las versiones nuevas?** Sugerencia: para el piloto, Ignacio les manda por WhatsApp el enlace del APK de cada versión y ellas lo instalan; la app solo avisa «Hay una versión nueva…». Una tienda puede esperar a después del piloto.
2. **¿Se publica el aviso de privacidad?** Sugerencia: sí, antes de que entren más personas, porque la app guarda nombres y teléfonos de clientas. Ignacio publica el texto y la dirección va en la versión del piloto; así aparece el enlace en Cuenta.
3. **¿Quién hace las dos pruebas del Galaxy S21 (qué llega por WhatsApp y si vuelve en «Por responder»)?** Sugerencia: Mayra o Stephanie, el día del piloto, mandando una cotización de prueba al teléfono del taller y diciendo qué llegó. Con eso se quitan las dos marcas de 1.5.
4. **¿Las fechas de las temporadas les sirven?** La app usa San Valentín del 1 al 16 de febrero y Día de las Madres del 1 al 10 de mayo. Sugerencia: dejarlas así y usar «Otra» cuando quieran otro rango; cambiarlas solo si ellas cuentan su temporada distinto.
