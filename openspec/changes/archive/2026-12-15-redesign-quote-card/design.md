## Context

Variante A de Fable para P5 Tarjeta (`VEREDICTO-LOTES-3-4.md`), prototipo `p5-tarjeta-cotizacion.html` con `?estado=lista|enviada|sin-foto`, y la nota 4 del visto bueno (a ×2, «⋮» a 8 px o más del título). El flujo F-01, F-05 y F-17 de `10-flujos.md` no cambia de pasos; algunas acciones pasan a «⋮».

## Decisions

1. **Día fijo hasta el lote 7**, igual que el editor: `EDITOR_SCHEME` vive en `quoteScheme.ts` y lo comparten las dos pantallas. Noche solo con `?tema=noche` en desarrollo o QA, para capturar.
2. **El documento siempre en papel de Día** (nota 1 de Fable): `QuoteDocument` monta su propio `SystemProvider scheme="dia"`, así la imagen que se comparte sale clara aunque la app esté en Noche. En Noche, una banda dice «Vista previa de la imagen: siempre se exporta en papel claro.».
3. **Un solo botón lleno, en el pie** (E5): «Compartir» (o «Compartir texto» si la imagen no se preparó), «Ya aceptó», «Hacer otra versión», «Apartar pedido» o «Ver pedido F». Sin clienta o con precios por revisar, el pie lleva a «Ajustar la cotización» en lugar de un botón apagado, y una banda dice qué falta.
4. **La lógica de P-06 se queda.** El veredicto pide «Marcar como enviada» en «⋮» y en el aviso tras compartir. La app ya marca «Por responder» al compartir, porque el teléfono no sabe si el mensaje salió; el aviso dice «Quedó por responder.» con «Deshacer», y «Ya la mandé» (si salió por otro medio) y «No la mandé» viven en «⋮». Es la misma idea con el orden de P-06.
5. **Acciones de la florista en hojas.** «⋮» abre «Acciones de la cotización» con una fila por acción; la lista de flores y el nombre del ramo nuevo se escriben en hojas con `SystemField`; «¿Sí la mandaste?» se responde en una hoja; «Cancelar cotización» pide confirmación en `ConfirmSheet`. Al cerrar una hoja el foco vuelve a «⋮».
6. **Lo que se hizo bien va al aviso flotante** (5 s, con «Deshacer» si hay vuelta); los errores y lo que hay que revisar van en bandas arriba del documento. Un texto de más de 44 caracteres va a la banda.
7. **Sin estilos propios.** La tarjeta usa `CardTopBar`, `IconButton`, `Notice`, `ActionFooter`, `SystemSheet`, `ConfirmSheet`, `ListRow`, `SystemField`, `SystemButton`, `Bow` y los tokens. Faltaba un campo de varios renglones: se pidió como prop de `SystemField` (`multiline`, `maxLength`, `autoFocus`, `selectTextOnFocus`). `designContract.test.ts` falla si la tarjeta escribe un valor a mano.
8. **«Para: …» entra a la imagen**, como en la variante A; el nombre de la clienta es parte de la clave de la imagen preparada, para no compartir una imagen vieja.

## Deviations from the prototype

Sin WhatsApp de la tienda en el pie del documento: la tarjeta compartida no lo tiene entre sus datos aprobados y agregarlo cambia el dominio. Sin «Agregar foto» en la tarjeta: la foto viene del ramo del catálogo y se cambia allí. Títulos de estado de la app («Por responder», no «Cotización enviada»). Las filas de «⋮» no llevan ícono (el `ListRow` del sistema no lo tiene). En `?estado=enviada` el prototipo pone «Apartar pedido» como único botón; la app pone «Ya aceptó» y, después, «Apartar pedido»: un toque más en F-01, porque la app no sabe si la clienta contestó (P-06). La banda «Enviada el … · esperando respuesta» pasa a ser «Lía Ficticia · desde hoy», porque la app nunca dice que el mensaje salió (P-06). «Ya la mandé» no ofrece «Deshacer»: es una decisión de la florista, y su vuelta es «No la mandé» en «⋮»; solo lo que marcó compartir, que no sabe si salió, trae «Deshacer». Todas anotadas en P-51.

La barra superior es `TopBar` del sistema, la misma del editor y de apartar: «‹ Cotización», el título y «⋮» comparten centro (Fable y QA midieron 8 a 9 px de desfase con la copia anterior).
