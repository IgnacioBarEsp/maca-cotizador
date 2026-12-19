## Context

El borrador emite `book`, `back`, `menu` y la navegación de la barra, pero el escritorio de cotizar solo atendía `save` y `preview`. Apartar (`Booking117`) vive dentro de la respuesta (`Answer117`) y exige una cotización enviada y aceptada en una opción. La elección se hizo por delegación tras comparar variantes y una crítica independiente: P-122, A-R2 y S1-R2 ([ronda](../../../docs/residencia/ux/propuestas/apartar-desde-editor/ronda-1.md), [galería](../../../docs/residencia/ux/11-galeria.md)).

## Goals / Non-Goals

Llevar del borrador a Apartar en un toque, sin pantallas nuevas, y que salir del borrador por «Volver» o por la barra guarde como «Guardar y salir». Queda fuera el contenido de «⋮» del borrador, el botón de cuenta, la versión nativa y cualquier cambio en el formato de la cotización.

## Decisions

`acceptFromEditor117` lee la revisión por defecto del borrador (`readReview117`), arma la confirmación con `choice117` (la misma selección que «Ya la envié», sin folio) y escribe `confirm` y luego `answer` aceptada en la opción a la vista (`scope.option`), las mismas escrituras de «Ya la mandé» y «Aceptó». Tienen que ser dos: el servidor (`sync.ts`) solo admite pasar a enviada sin respuesta y volver a borrador sin respuesta, y una operación combinada se rechaza al sincronizar; la prueba de contrato de `paired-quote117.test.ts` lo fija. Si la aceptación falla, escribe `undo` y el escritorio reabre el borrador desde lo guardado, porque la base que tenía abierta ya es vieja; si `undo` tampoco entra, la cotización queda en «Por responder» y se dice. `undoFromEditor117` comprueba que no exista un pedido con `quoteId` de la propuesta, escribe `answer` nula y luego `undo`; si el motor rechaza la primera porque el pedido se creó mientras tanto, lo dice, y si la segunda falla, dice que quedó en «Por responder». Tras deshacer, el borrador se reabre con `reopenWorkspace117` para que el siguiente guardado parta de la versión nueva.

`QuoteDesk117` guarda con el mismo `commit` de «Guardar y salir» antes de cualquier salida. Sin permiso de pedidos el anfitrión pasa `canBook117: false` y el pie no muestra «Apartar pedido»; si el evento llega igual, no se guarda ni se anota. Para `book` arma las props de revisión con la fábrica de siempre, vuelve a revisar `canWrite('pedidos')` y abre `Answer117` con `fromEditor117`: empieza en Apartar, muestra la opción como la nombra el borrador (el evento `book` la lleva en `value`), comparte un `bookDraft` que sobrevive a «Volver» si se aparta otra vez la misma opción, y desvía su «Volver». Una pestaña tocada en Apartar abierto así también deshace antes de navegar. Al abrir Apartar se suelta el borrador abierto, para que un bloqueo no lo devuelva viejo.

Para `back` el escritorio recuerda de dónde se abrió el borrador (Mis cotizaciones con su modo, la ficha de clientes o el inicio de Cotizar) y regresa ahí; la barra va a Cotizar o reenvía la navegación con el estado inicial y `notice117`, que el anfitrión muestra al llegar. Si no se puede guardar, un borrador nuevo sin tocar sale sin preguntar y cualquier otro abre `LeaveSheet117`, la ventana de la casa de 08 («Seguir editando», con el foco, o «Salir sin guardar»). Apartar sigue a la vista, ocupado, hasta que el borrador se reabre. En web el foco pasa al título de Apartar, al botón de apartar del borrador o al título del destino. `send117` valida los nombres de opción también para `book`, `back` y la navegación desde el borrador. El aviso del anfitrión pasa a ser texto. `review117` da a la talla base de un modelo su nombre («Normal») en vez de «Único».

## Risks / Trade-offs

Aceptar implica que la cotización llegó a la clienta por otro medio, como «Ya la envié»; por eso se anota sin folio y se deshace al salir de Apartar por «Volver» o por la barra mientras no haya pedido. Esto difiere de Apartar abierto desde Por responder (P-103), que conserva la aceptación, y queda escrito en F-06 web. Si la sesión se bloquea con Apartar abierto, la cotización queda en «Falta apartar» y se retoma desde ahí. El nombre de un ramo de catálogo en el pedido guardado sigue siendo «Ramo a medida» (viene de `details.names`); es previo y queda como seguimiento.

## Migration Plan

No hay migración ni campos nuevos. Si hiciera falta revertir, se revierte la PR: las cotizaciones anotadas así son cotizaciones enviadas y aceptadas normales.
