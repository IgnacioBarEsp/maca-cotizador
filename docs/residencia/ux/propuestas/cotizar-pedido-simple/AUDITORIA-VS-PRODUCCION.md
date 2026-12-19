# Prototipo de la ronda 7 contra producción v1.17

Auditoría del 19 de diciembre de 2026 para [#596](https://github.com/IgnacioBarEsp/maca-cotizador/issues/596). Compara,
de cotizar a entregar, lo que hace hoy la florista en producción con lo que haría en el prototipo de la ronda 7
([`prototipo-r7.html`](prototipo-r7.html)). El camino que llevó al prototipo está en [BITACORA.md](BITACORA.md).

## TLDR

- **Veredicto:** la experiencia del prototipo es mejor, **8.0 contra 5.8 de 10**. Gana en lo que pidió #596 (menos
  repetición), en que el siguiente paso siempre funciona y en que la clienta se elige una vez. Producción gana en
  cobertura del negocio: reglas de compra, envío con turno, zona y costo, dos opciones por cotización e imprimir.
- **Recomendación:** llevar la D a código pantalla por pantalla, **sin perder nada de lo que producción ya cubre**. La lista
  de lo que se conserva está al final.
- **Error en producción, aparte del rediseño:** «Apartar pedido» del editor no aparta. Muestra «Esta función aún no está
  disponible». Se arregla antes, en su propio cambio.
- **Toques:** la ventaja es menor de lo que decían las rondas 1 a 6. Para el caso usual, con la clienta ligada a su ficha,
  producción pide **13 toques y 3 campos** y el prototipo **12 y 1**. Las rondas anteriores anotaban «hoy 15 y 2»: se
  corrige aquí. De apartado a entregado, cobrando el resto: **6 contra 4**.

## Qué se comparó y cómo

| | Producción | Prototipo |
|---|---|---|
| Versión | `dc5d5850`, publicada el 19 dic a las 03:44 con «Publicar taller (producción)». Entrada v1.17 con sesión: `ConnectedQuote117` | Ronda 7: la D con filtros B, calendario C y hora D por defecto |
| Fuente | El código, en solo lectura. No se entró con una cuenta real, para no tocar datos de las floristas | El HTML con datos inventados; recorrido automático en Edge |
| Toques | Contados en el código, con su archivo y línea ([anexo](auditoria-produccion-codigo.md)) | Medidos por el recorrido automático |
| Límites | No se midieron en producción los mínimos de 08 (48, contraste, 200 %) | Nadie lo ha usado en el S21 ni con datos reales |

Una primera lectura se hizo por error sobre la carpeta principal, que estaba en `6aa93ed3` (15 dic) y no es lo publicado. Se
descartó y se rehizo sobre `dc5d5850`.

## El flujo, tramo por tramo

| Tramo | Producción v1.17 | Prototipo (ronda 7) | Diferencia |
|---|---|---|---|
| **Empezar** | Cotizar: «Desde cero», «Por presupuesto», «Por responder», «Borradores», «Agenda de hoy» y el catálogo, todo en una página | «¿Cómo quieres cotizar hoy?» con tres tarjetas iguales (Desde cero, Desde un ramo, Por monto) y «Mis cotizaciones» abajo | Producción ahorra un toque: el ramo se toca desde el inicio. El prototipo separa las entradas y deja menos cosas en la portada |
| **Encontrar el ramo** | Buscar por nombre o flor, «Favoritos», una flor a la vez (corazón solo desde 671 px) | Buscar, ícono de filtro con su hoja (orden por nombre y precio, flores varias a la vez); Todos, Favoritos y Más vendidos a la vista; en «Por monto», rangos, «Otro monto» y ↓↑ por precio | El prototipo filtra más fino y da a cada entrada su razón de ser |
| **Ajustar la cotización** | Costo, chips de la regla, «Precio final · MXN» y la diferencia. Sin «Ganas» ni temporada. Descuento en pesos con motivo obligatorio, en una hoja. Admite dos opciones | Receta, un solo precio final, «Te cuesta» y «Ganas» juntos, márgenes como opciones, temporada y descuento (con su porqué) a la vista | El prototipo deja ver la ganancia; producción admite dos opciones y el prototipo no |
| **La clienta** | «Añadir cliente» en el editor, opcional. Al apartar, «Quién encarga» es **texto libre obligatorio**, no ligado a la ficha: el nombre se escribe dos veces | Se elige una vez, al apartar, en la hoja «¿Para quién es?» con buscador fijo y «Nuevo cliente» | El prototipo evita escribir dos veces y deja el pedido ligado a la ficha |
| **Mandar la tarjeta** | «Revisar mensaje» abre un diálogo: foto (5 opciones), «Cómo comprar», «Incluir folio», «Válida hasta», copiar, «Imprimir / PDF», «Descargar imagen». Luego «Compartir», «Ya la envié» y «Listo» | La tarjeta en vivo en la misma cotización, con foto, «Cómo comprar», «Válida hasta» e «Incluir folio»; en el ⋮, copiar el mensaje y descargar la tarjeta. «Compartir» y «Guardar y salir» | El prototipo quita dos toques y la pantalla aparte; producción tiene imprimir y PDF |
| **Cuando contesta** | Se reabre la cotización: «Ya aceptó» y luego «Continuar apartado». El botón «Apartar pedido» del editor **no funciona** | Se reabre desde «Mis cotizaciones» y se toca «Apartar pedido». Sin estados de respuesta | El prototipo quita un estado que nadie anota y el botón que no funciona |
| **Apartar: el día** | Selector de fecha del navegador, que viene en **mañana** | El mes en la pantalla, con un punto por día ocupado. Obligatorio: sin día, el botón tiembla y dice por qué | En el prototipo se ve qué días están llenos; en producción, «mañana» puede quedarse sin que nadie lo elija |
| **Apartar: la hora** | Selector de hora del navegador, que viene en **12:00** al recoger; con envío, solo turno | Cuadro con flechas de media hora, que acepta «4», «4:30» o «16:30»; avisa si ya hay entregas a esa hora | En el prototipo es más rápido de escribir y avisa de los choques |
| **Apartar: el anticipo** | Viene en **$0 y por transferencia**; «Usar 50 % · $X» lo llena. Sin anticipo pide un «Motivo de la excepción» escrito | «Pago inicial» ya en el 50 %; el botón dice cuánto aparta y el pie, cuánto faltará | El prototipo ya trae lo usual; producción hace cumplir la regla del anticipo y el prototipo no |
| **Apartar: envío** | Turno, destinatario, calle, zona, referencias, quién reparte, «Es sorpresa», costo de envío a mano y mensaje de la tarjeta | A domicilio con la dirección | **Producción cubre mucho más**; el prototipo no modela turno, zona, costo ni tarjeta |
| **El pedido** | Título con quien encarga, el estado en palabras, sin línea de avance. Pagos con «Anotar pago», anular con motivo y «Deshacer». Con saldo, el botón pasa a «Liquidar · $X» y no deja entregar | Título con la clienta, avance en el pie sobre el botón que lo mueve, «Pagado de $X» y «Resta», recibo de movimientos y comprobante. Al entregar con saldo, «Cobrar y entregar» o «Entregar con saldo pendiente» en una hoja | El prototipo muestra en qué va y cobra en el mismo paso |
| **Agenda** | Almanaque mensual, selector de fecha, Hoy · Mañana · Semana · Todos, filtro «Mostrar» (por cobrar, atrasados…) y búsqueda | «Lo que sigue» o por pestañas (preferencia en Más), fondo por estado, calendario como ícono, «Por cobrar» al pie | Empate: producción filtra más; el prototipo se lee de un vistazo |
| **Sensación** | Noche y «Usar texto grande». Ningún sonido conectado en los flujos | Noche, relieve de papel, tono por fase, vibración y celebración al entregar | El prototipo se siente de la casa; producción es muda |

## Lo que se repite

| Pantalla | Producción | Prototipo |
|---|---|---|
| Respuesta | El estado dos veces; ya aceptada, el precio dos veces | No existe |
| Apartar | El total dos veces; quien encarga dos veces; el 50 % en el botón y en el aviso | El total una vez; el botón dice el pago inicial y el pie, lo que faltará |
| Pedido | Quien encarga, el folio y el saldo, dos veces cada uno | La fecha en el sello y en la línea («22 dic» y «Martes 22 de diciembre»): se queda por decisión de Ignacio |
| Calendario | — | Ya no repite la fecha elegida arriba del mes |

## Toques

Se cuenta dentro de MACA: cada toque y cada campo escrito. Compartir por WhatsApp suma unos 3 toques del teléfono en los dos.

| Caso | Producción | Prototipo |
|---|---|---|
| Usual: clienta existente ligada a su ficha, ajustar 2 cosas, compartir, reabrir, recoge mañana, sin anticipo | **13 toques y 3 campos** (buscar clienta, quién encarga y el motivo sin anticipo) | **12 toques y 1 campo** (buscar clienta) |
| El mismo, sin ligar la clienta (solo su nombre escrito) | 11 toques y 2 campos | — (el prototipo siempre la liga) |
| El mismo, con el 50 % en efectivo | 14 toques, 2 campos y 1 lista (forma de pago) | 11 toques y 1 campo |
| De apartado a entregado, cobrando el resto en efectivo | **6** | **4** |
| Caso largo: clienta nueva, descuento, opciones de la tarjeta, envío y anticipo | 19 toques, 12 campos y 2 selectores (mínimo obligatorio: 16, 7 y 1) | No medido de punta a punta; Apartar largo cuesta 5 toques y 1 campo, porque no pide turno, zona, costo ni tarjeta |

Si el día no es mañana, producción suma un selector de fecha (2 o 3 toques en el teléfono) y el prototipo, ninguno: el día
siempre se toca en el mes.

## Calificación

De 0 a 10 por criterio, con el mismo peso. Los criterios salen de #596 y de 08.

| Criterio | Producción | Prototipo | Por qué |
|---|---|---|---|
| Sin repetición ni ruido | 5 | 8 | Producción repite en la respuesta, en Apartar y en el pedido; al prototipo le queda el sello de la fecha |
| Toques y escritura | 6 | 8 | Producción tiene pocos toques, pero hace escribir el nombre otra vez y un motivo |
| El siguiente paso se ve y funciona | 4 | 9 | En producción, «Apartar pedido» del editor no funciona y apartar pasa por cuatro pantallas |
| La clienta, una vez y ligada | 4 | 9 | En producción, «Quién encarga» es texto suelto |
| Apartar: día, hora y anticipo | 5 | 8 | Producción elige «mañana» y «12:00» por la florista, y el anticipo en $0; el prototipo trae el mes con ocupación, la hora con flechas y el 50 % |
| El pedido: avance, cobro y entrega | 6 | 8 | Producción no tiene línea de avance y obliga a liquidar aparte |
| Encontrar el ramo | 6 | 8 | El prototipo filtra por varias flores, ordena, y tiene más vendidos y rangos; cuesta un toque más |
| Agenda | 7 | 7 | Más filtros en producción; más claridad en el prototipo |
| Recuperar errores | 7 | 8 | Las dos tienen «Deshacer» y confirmaciones; el prototipo deshace el apartado |
| Accesibilidad y adaptación | 7 | 9 | Las dos tienen Noche y texto grande; en el prototipo se midieron 48, contraste y 200 %; en producción no |
| Identidad y sensación | 4 | 9 | Producción no suena en los flujos ni celebra |
| Cobertura del negocio | 9 | 5 | El prototipo no modela reglas de compra, turno, zona, costo de envío, destinatario, mensaje de la tarjeta, dos opciones ni imprimir |
| **Promedio** | **5.8** | **8.0** | |

**Sesgo:** califica quien diseñó el prototipo. Por eso cada número lleva su porqué y los puntos de producción salen de su
código, con archivo y línea, no de memoria.

**No entra en la calificación:** producción es software real, sincroniza entre teléfonos y ya lo usan las floristas. El
prototipo es un HTML con datos inventados: nadie lo ha probado en el S21 ni con datos reales. Su 8.0 es una promesa que se
cumple solo si el código la respeta.

## Veredicto

El prototipo es la mejor experiencia para cotizar y llevar un pedido, y responde lo que pidió #596. Se adopta como el
diseño de Cotizar y Pedido, con tres condiciones:

1. **Arreglar ya, en producción, «Apartar pedido» del editor**, que hoy muestra «Esta función aún no está disponible».
   Es un error, no un tema del rediseño, y las floristas lo encuentran ahora.
2. **No perder cobertura.** Al llevar la D a código se conservan las reglas de producción (lista abajo). Donde el prototipo
   no las muestra, se diseñan dentro de la D antes de programar.
3. **Probarlo en el S21 con datos de prueba** antes de publicarlo, y medir los toques con el recorrido real, no con el
   prototipo.

### Lo que se conserva de producción

- Las «Reglas de compra»: días de anticipación, días sin envío, turno y zona fuera de horario, y el motivo de la excepción.
  Falta decidir si apartar sin anticipo sigue pidiendo motivo; hoy lo pide.
- El envío completo: turno, zona con su costo, destinatario, referencias, quién reparte y «Es sorpresa».
- El mensaje de la tarjeta del regalo.
- Dos opciones por cotización y «Cambiar de opción aceptada» con confirmación.
- Las cinco fuentes de la foto de la tarjeta (el prototipo solo trae «Foto del ramo» y «Sin foto») e «Imprimir / PDF».
- Anular un pago con motivo, confirmación y «Deshacer»; «Corregir estado» con motivo.
- El aviso de pedido duplicado.
- En la Agenda, el filtro «Mostrar» (por cobrar, atrasados) y la búsqueda por folio, clienta o fecha.

### Lo que el prototipo cambia de producción

- La clienta se elige una vez, al apartar, y queda ligada.
- Sin estados de respuesta ni «Ya la envié»: compartir y guardar.
- Un solo precio con «Ganas» a la vista.
- El día en un mes con ocupación; la hora con flechas de media hora; el 50 % ya puesto.
- El avance como línea en el pie del pedido, con sonido, vibración y celebración.
- Entregar con saldo cobra en el mismo paso, o deja entregar debiendo.
- Filtros por varias flores, orden, más vendidos y rangos por monto.

## Deriva que se reporta

- Las rondas 1 a 6 decían que hoy el caso usual cuesta **15 toques y 2 campos**. Contado otra vez en el código de
  `dc5d5850`, con el mismo resultado (clienta ligada), son **13 y 3**. El conteo viejo sumaba tres toques que no hacen falta: «Por
  responder» (la lista se abre sola al tocar «Listo»), el día (viene en mañana) y el anticipo (viene en $0). Le faltaban
  «Continuar apartado» y el motivo escrito que se pide sin anticipo. La PROPUESTA conserva las tablas viejas como historia;
  vale esta.
- La carpeta principal del repositorio estaba en `6aa93ed3`, tres días atrás de lo publicado.
