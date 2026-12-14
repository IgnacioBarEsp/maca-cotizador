## Context

Rehecho de `nube/sync-perdidas-sobre-282` (`e6f9e4c`) sobre `main` (`50106f5`). M1, M2 y M3 de esa rama ya entraron con #262; quedan m5 (`807e067`, tomado casi tal cual) y «Ya lo capturé» (`d0caffd`), rehecho sobre la pantalla de P-18 B que #262 trajo a `main`.

## Goals / Non-Goals

**Goals:** que ninguna cotización ni pedido quede apuntando a una clienta borrada; que la florista pueda quitar de la lista lo que ya recapturó sin borrar la única copia.

**Non-Goals:** un botón para borrar clientas en la app; cambiar «Borrar …» o «Quitar la copia de …» de P-18 B; decidir qué hacer con las cotizaciones de una clienta que sí se quiere borrar (eso lo resuelve la retención, #222).

## Decisions

- **D1. m5 en los dos lados.** El motor se niega a borrar la clienta si un registro vivo o una operación pendiente la nombra; el Worker rechaza la cotización que la nombra borrada (`bad_fields:clientId:borrada`), para el teléfono que no tiene el motor nuevo o que borró la clienta en otro teléfono. El rechazo llega a «Cambios que no se pudieron guardar» como cualquier `bad_fields` (P-07); no hay texto nuevo para la florista.
- **D2. Ocultar no borra (P-19 B).** `META.recoveredHidden` guarda claves `entity:id`; `META.recovered` no cambia. La alternativa de la rama vieja (`engine.hideRecovered`) iba bajo el candado del motor; aquí va en `recovered.ts`, igual que `dismissRecovered`, y se escribe al salir de «Tu cuenta» como los demás avisos.
- **D3. Lo que vuelve a perderse vuelve a verse.** La restauración quita de `recoveredHidden` las claves de lo que pierde otra vez: la copia nueva es otra, y la florista no la ha visto.
- **D4. Nada oculto queda fuera de su alcance.** Con todo oculto la sección sigue, con la línea de lo oculto y «Volver a mostrarlos» (variante B de P-19; A lo dejaba invisible tras salir).
- **D5. Solo en «Solo está en este teléfono.».** Una fila con otra versión en la cuenta ya tiene «Quitar la copia de …», y una fila sin leer la cuenta no tiene acción (m3 de P-18).

## Risks / Trade-offs

- **Una lectura más en D1 al enviar una cotización.** Dentro del presupuesto de consultas (`budget.test.ts`).
- **Volver atrás.** Una app anterior ignora `recoveredHidden` y muestra otra vez lo oculto: no se pierde nada. Un Worker anterior vuelve a aceptar la cotización de una clienta borrada, como antes.
- **«Ya lo capturé» lo afirma ella, no la app.** No borra nada, así que no pasa lo de la A de P-18.

## Revisión adversarial

Claude (nube), revisor independiente sobre el diff contra `main`, 13 de diciembre de 2026: **CAMBIOS**, sin pérdida silenciosa de datos. Todo corregido con prueba:

- **Major 1.** Las marcas ocultas se perdían al cambiar a otra cuenta y la dueña volvía a ver las filas con «Borrar …». Ahora `ParkedWork.recoveredHidden` las aparta y `restoreParked` las devuelve, solo para lo que está en la lista (`accountLink.test.ts`).
- **Major 2.** Una venta en tienda creaba la cotización sin revisar la clienta. `prepareOrder` revisa la clienta de la contrapropuesta cuando es nueva o cambia. Un pedido de una cotización aceptada antes de borrar la clienta no se rechaza, porque la venta ya ocurrió.
- **Minor 3.** El rechazo `bad_fields:clientId:borrada` decía «Primero elige para quién es la cotización.»; ahora dice que la clienta ya no está (`deviceNotices.ts`).
- **Minor 4.** Ocultar, borrar y volver a mostrar leían y escribían la lista fuera de la cola del motor; ahora van por `engine.withRecoveredList`, la misma cola que `sync`, así que una restauración no se cruza con ellos.
- **Minor 5.** El guard del motor revisa también lo rechazado, los conflictos y lo perdido al restaurar. Un alta pendiente cuyo `clientId` ya cambió después sigue contando: es el lado seguro.
- **Nit 6.** «Marcaste 1 registro como ya capturado…», «Volver a mostrarlo» y «… se quita de la lista al salir de aquí…».
- **Nit 7.** `personalTraces` quita las marcas de lo que sale de la lista.
- **Re-revisión: APROBADO**, con dos Minor. `withRecoveredList` ahora revisa que el motor siga abierto, así que un «Borrar …» o «Ya lo capturé» que se escribe al salir mientras entra otra cuenta no toca la base nueva. Una copia oculta que nombra a una clienta sigue bloqueando su borrado: es el lado seguro, y hoy la app no borra clientas; si se agrega ese botón, su aviso debe decir dónde está lo que la nombra.
- **Pregunta.** Sí: hoy la app no tiene botón para borrar clientas; el guard del motor es defensivo y el del Worker es el que actúa.
