# Anexo: producción v1.17 leída en su código

Anexo de [AUDITORIA-VS-PRODUCCION.md](AUDITORIA-VS-PRODUCCION.md). Cómo cotiza, aparta y entrega la florista hoy.

**Fuente:** la rama `codex/cotizar-pedido-simple-596`. Su `product/app/src` y `product/shared` son
idénticos a `dc5d5850` (comprobado con `git diff --quiet dc5d5850 HEAD -- product/app/src product/shared`).
`dc5d5850` es el merge del 18 dic, «#593 produccion-sin-modo-invitado».

**Método:** solo lectura del código. No corrí la app, no modifiqué nada, no abrí imágenes ni la carpeta privada.
Las rutas son relativas a `product/app/src`. Los toques salen del código, no de un recorrido automatizado.

**Reemplaza** la auditoría anterior, hecha sobre `6aa93ed3` (15 dic). Esa app nunca estuvo publicada en este periodo; la
nota del cambio está en el §11.

---

## 0. Qué ve una florista con sesión en la web de producción

La cadena, de arriba abajo:

| Paso | Qué pasa | Evidencia |
|---|---|---|
| Configuración de la publicación | El workflow «Publicar taller (producción)» exporta `EXPO_PUBLIC_WORKSHOP_ID`, `EXPO_PUBLIC_ENTRY_WORKSHOP`, `EXPO_PUBLIC_QUOTE_WORKSHOP` y `EXPO_PUBLIC_STORAGE_WORKSHOP` con el mismo taller, y quita `EXPO_PUBLIC_GUEST_WORKSHOP`. Comentario: «sin cuenta, la web abre la entrada v1.17». | `.github/workflows/deploy-qa.yml:1`, `:118-122` |
| Entrada | `App` monta `Root`. | `App.tsx:10,21` |
| Sin cuenta | Abre la entrada v1.17 (`ConnectedEntry117`). | `shell/Root.tsx:85-90`; `shell/entryPolicy117.ts:26-35` |
| Con cuenta enlazada | `quoteWorkshop117` devuelve el taller cuando hay `linkedCode`, autor, `dataScope` propio, credencial y las cuatro variables iguales. Entonces `Shell` monta `ConnectedQuote117`. | `nav/Navigator.tsx:697-736`; ocupa todo el ancho, sin la columna de 720 px: `shell/Root.tsx:50` |
| Pantallas dentro de `ConnectedQuote117` | `WorkshopFrame117` (marco y navegación) con `QuoteDesk117` (Cotizar), `Orders117` (Agenda y detalle), `Clients117` y las herramientas de «Más» (`More117`, `Sales117`, `Dates117`, `Purchases117`, `Bouquets117`, `Materials117`, `Rules117`, `Preferences117`). | `shell/ConnectedQuote117.tsx:766-1000` |
| Cotizar | `QuoteDesk117` → `QuoteWorkspace117`, que alterna `QuoteHome117`, `BudgetScreen117` y `EditorScreen117`. Encima, `ReviewQuote117` (compartir), `Answer117` (respuesta) → `Booking117` (apartar), y `DraftList117` («Mis cotizaciones»). | `ui/QuoteDesk117.tsx:477-538`; `ui/QuoteWorkspace117.tsx:585-631`; `ui/Answer117.web.tsx:78-89` |
| Solo web | `reviewFactory` (que abre compartir, respuesta y apartar) solo se pasa en la web. Esta auditoría es la web. | `shell/ConnectedQuote117.tsx:1004-1013` |

### Plataforma

| Tema | Producción v1.17 | Evidencia |
|---|---|---|
| Navegación | 4 pestañas: «Cotizar», «Agenda», «Clientes» y «Más». Arriba hay un encabezado con la cuenta y «Avisos · N». En teléfono las pestañas van abajo; **desde 851 px** el dock pasa al encabezado. | `ui/workshopNav117.ts:5-9,16-23`; `ui/WorkshopFrame117.tsx:40,73-108`; `ui/WorkshopDock117.tsx:102` |
| Escritorio | **Cotizar:** dos columnas desde 851 px (catálogo a la izquierda, seguimiento en un costado). **Editor:** dos columnas desde 912 px si el texto no es grande. **Agenda:** almanaque mensual a un lado. El detalle del pedido reemplaza a la agenda; no se ven lado a lado. | `ui/QuoteHomeScreen117.tsx:46-56`; `ui/EditorScreen117.tsx:≈238`; `ui/Agenda117.web.tsx:211-224`; `ui/Orders117.web.tsx:≈139-145` |
| Modo oscuro | **Sí llega a la florista.** Preferencias › «Apariencia: Día / Noche / Como en este dispositivo», y todas las pantallas v1.17 reciben `night`. | `ui/Preferences117.web.tsx:80-91`; `ui/prefs117.ts:50,171`; `shell/ConnectedQuote117.tsx:336` |
| Texto grande | Preferencia «Usar texto grande», que escala a 1.4. Cotizar acepta escalas de 1 a 2; el editor tiene ajustes desde 1.75. En el teléfono manda la escala del sistema. | `ui/Preferences117.web.tsx:179`; `shell/ConnectedQuote117.tsx:338`; `ui/QuoteHomeScreen117.tsx:34-35`; `ui/EditorScreen117.tsx:127` |
| Sonido y vibración | Hay interruptores «Sonidos de florería» y «Vibración al tocar», y la web ya puede sonar (`HTMLAudioElement`). **Pero ninguna pantalla v1.17 de los flujos llama a `playSound`.** Solo suena la muestra dentro de Preferencias. | `ui/Preferences117.web.tsx:93-119,141`; `platform/sounds.ts:6-7`; grep sin llamadas en `ui/*117*`, `shell/*117*`, `order/*117*`, `quote/*117*` |
| Aviso genérico | Las acciones no conectadas muestran «Esta función aún no está disponible.» | `shell/ConnectedQuote117.tsx:1088-1094` |

---

## 1. Empezar a cotizar (pestaña «Cotizar»)

**Pantalla:** `QuoteHome117` (`ui/QuoteHomeScreen117.tsx:24-61`). De arriba abajo:

- **Encabezado** (`ui/HomeIntro117.tsx:152-165`):
  - Título «Cotizar» y la fecha.
  - Estado del guardado: «Todo guardado», «Guardado aquí», «Sin conexión», «Sin guardar» o «Revisar copia» (`ui/quoteHome117.ts:84-92`). Al tocarlo sincroniza.
- **Dos atajos** (`ui/HomeShortcuts117.tsx:29-31`):
  - «Desde cero · Ramo a medida»: abre el editor a medida.
  - «Por presupuesto · Según el monto disponible»: abre `BudgetScreen117`.
- **Seguimiento** (`ui/HomeFollow117.tsx:72-155`): en teléfono va arriba del catálogo y en escritorio en el costado.
  - «Por responder · N» con sus renglones y «Ver todas».
  - «¿La enviaste? · …» para las que quedaron por confirmar.
  - «Mis cotizaciones».
  - «Agenda de hoy · N» con «Ver agenda», o «Todo listo por hoy.».
  - «Borradores» con «Mis cotizaciones».
- **Catálogo de ramos**: se cotiza desde aquí mismo (§2). No hay una puerta aparte «Desde un ramo».

Así existen los tres modos:

| Modo | Cómo |
|---|---|
| Desde un ramo | Tocar una tarjeta del catálogo de Cotizar |
| Desde cero | Atajo «Desde cero» |
| Por presupuesto | Atajo «Por presupuesto» |

La lista **sí** está en el inicio («Por responder», «Borradores»). La lista completa es `DraftList117` «Mis cotizaciones»
(`ui/DraftList117.tsx:189`): busca por «Folio, encargo o cliente» y filtra con «Todas · Borradores · Por responder ·
Aceptadas · Sin interés · Falta apartar» (`:34-39`, `:259-262`). Abierta desde «Por responder» entra en ese filtro (`:69`).

**Repetido:** «Mis cotizaciones» aparece como enlace en el resumen y en el encabezado de «Borradores»
(`ui/HomeFollow117.tsx:110-112` y `:149-151`). No confirmé si los dos se ven a la vez.

## 2. Catálogo y elegir ramo

En el inicio de Cotizar (`ui/HomeCatalog117.tsx`, tarjetas en `ui/HomeCards117.tsx`):

- **Título:** «Ramos del catálogo», o «Tus recetas» si es administradora (`:202`).
- **Buscador** «Buscar por nombre o flor» (`:219`). Busca en el nombre y en las flores y familias de la receta (`shared/src/domain/bouquet-filter117.ts:30`).
- **Chips** (`:261-293`):
  - «Todos»
  - «Favoritos»
  - «Flores ⌄»: un menú de familias; **se elige una sola flor** (`filter = { kind: 'flower', key }`, `:97-113`)
  - «Por revisar»: solo si hay ramos con insumos por revisar
- **Tarjeta** (`ui/HomeCards117.tsx:50-92`):
  - Foto, nombre y precio («Desde $X» si tiene tamaños).
  - Un corazón «Favorito» desde 671 px de ancho; en el teléfono no se ve en la tarjeta (`ui/HomeCatalog117.tsx:104`).
  - Tocar abre el editor. Una pulsación larga abre las opciones (`:60,65`).
- **Vacío:** «No encontramos ramos con ese filtro.» con «Ver todos» y «Armar desde cero» (`:108-110`).

**No existen:** filtro de varias flores a la vez, ordenar por nombre o precio, «más vendidos» y rangos de precio.
«Favoritos» sí existe. El presupuesto va por su propia puerta.

## 3. Editor («Cotización · Borrador»)

**Pantalla:** `EditorScreen117` (`ui/EditorScreen117.tsx`). Los paneles son `EditorPrice117`, `EditorClient117`,
`EditorRecipe117` y `EditorPhoto117`.

**Arriba** (`:98-170`): «Volver», el título «Cotización» con «Borrador», «Guardar y salir» y «⋮ Más opciones de cotización».
Debajo van las pestañas «Opción 1» y «Opción 2» cuando hay segunda opción (`:206-230`).

**Orden de los paneles:** en escritorio es precio, cliente, receta y foto (`:≈281`). En teléfono depende de si es a medida (`:≈278`).

**Precio** (`ui/EditorPrice117.tsx`):
- «Nombre del encargo», con el campo «Solo para el taller (opcional)» (`:91-99`).
- Chips de tamaño (`:122-125`).
- «Nombre del ramo» si es a medida (`:167`).
- «Costo del ramo $X» (`:≈185-196`).
- Chips de la regla («Al 100 % $X»…) (`:213-216`).
- **«Precio final · MXN»** (`:280-283`), con «Precio fijo al cambiar la receta.» o «Se ajusta al cambiar la receta.» y «Volver al precio automático» (`:290-299`).
- La diferencia contra la regla, en texto (`:≈314-322`).
- Plegable **«Ajustes y descuentos»** (`:328-364`):
  - «Motivo del ajuste (opcional)».
  - «Aplicar descuento», que abre la hoja «Descuento» (`ui/DiscountSheet117.tsx:114-181`): «Precio actual», «Descuento en pesos», «Motivo» (obligatorio) y «Aplicar descuento».
  - Botones de promoción «Nombre · Aplicar N %».

**Lo que no está:** no hay «Ganas» ni margen; solo el costo. No hay interruptor de temporada en el editor (grep sin «temporada» en `ui/Editor*117*`).

**Cliente** (`ui/EditorClient117.tsx`):
- «Añadir cliente», o «Cambiar cliente» y «Ver historial» (`:156-185`).
- Chips de canal: WhatsApp, Instagram, Mostrador, Teléfono (`:249-253`).
- «Descripción para el cliente», con marcador «Diseño floral a medida» (`:281-285`).
- «Añadir segunda opción» y «Quitar esta opción» (`:292-307`).
- Foto: añadir o «Quitar foto» (`:407-422`).

**El selector de clientes** es un diálogo `Clients117` (`ui/Clients117.web.tsx:70-85`):
- Buscador «Buscar nombre o teléfono».
- Lista con «nombre · teléfono · canal».
- Botones «Nuevo cliente», «Sin cliente» y «Cerrar».

«Nuevo cliente» abre `ClientForm117` (`ui/ClientForm117.web.tsx:60-75`): «Teléfono», «Nombre» (obligatorio), «Canal», «Notas internas» y «Guardar cliente». Al guardar queda elegido.

**Receta** (`ui/EditorRecipe117.tsx`): − y + por insumo, con «Deshacer» al quitar una línea (`ui/EditorUndo117.tsx`; `quote/workspace117.ts:≈325-328`). Agregar insumo con `SupplyPicker117`.

**Pie** (`:325-410`): «Apartar pedido» y «Revisar mensaje».

> **Hallazgo: «Apartar pedido» del editor no aparta.**
> - El botón emite `book` (`ui/EditorScreen117.tsx:342-348`).
> - `QuoteDesk117` lo pasa tal cual a `onHandoff` (`ui/QuoteDesk117.tsx:296-302`).
> - `ConnectedQuote117` solo atiende de los eventos del editor `newModel`; todo lo demás cae en `setNotice(true)` y la florista ve «Esta función aún no está disponible.» (`shell/ConnectedQuote117.tsx:1027-1056`, `:1088-1094`).
>
> Para apartar hay que pasar por compartir → respuesta → «Continuar apartado» (§5).

**Guardar y salir:** lleva a «Mis cotizaciones» con el aviso «Borrador guardado en Mis cotizaciones» (`ui/QuoteDesk117.tsx:358-361`).

## 4. Compartir la cotización (diálogo «Compartir cotización»)

**Pantalla:** `ReviewQuote117` (`ui/ReviewQuote117.web.tsx`), un `<dialog>` sobre el editor.

**Contenido:**
- Título «Compartir cotización» y «Cerrar» (`:109-110`).
- La tarjeta como imagen, con «Folio F-…» si se incluye, y «Ampliar» / «Reducir» (`:117-134`).
- **Opciones de la tarjeta** (`:140-180`):
  - «Foto de la tarjeta»: «Foto del ramo / Foto adjunta / Foto elegida / Sin foto / Elegir otra foto…». Con dos opciones, una foto por opción.
  - «Cómo comprar»: «En el mensaje / En la tarjeta / No incluir».
  - Casilla «Incluir folio».
- «Válida hasta»: selector de fecha nativo, de 1 a 60 días (`:193-194`).
- Plegables «Mensaje para WhatsApp» con «Copiar mensaje», y «Texto de la cotización» con «Copiar texto» e «Imprimir / PDF» (`:188-202`).

**Pie** (`:207-218`):
- «Compartir», que abre la hoja del sistema.
- «Descargar imagen».
- **«Ya la envié»**. Después cambian a «Deshacer» y «Listo».

El texto del mensaje se edita **en el editor** («Descripción para el cliente»), no aquí. La tarjeta dedicatoria del regalo
va en Apartar.

## 5. Después de compartir: estados y respuesta

**Al compartir:**
- «Ya la envié» deja la cotización **«Por responder»** y ofrece «Deshacer» (`ui/useReview117.ts:123-157`).
- «Listo» cierra el diálogo y abre **«Mis cotizaciones» en «Por responder»** (`ui/QuoteDesk117.tsx:170-175`; `ui/DraftList117.tsx:69`).

**Para contestar** hay que volver a abrir la cotización: un renglón de la lista, o «Por responder» en el inicio
(`ui/QuoteDesk117.tsx:277-283`). Se abre `Answer117` (`ui/Answer117.web.tsx`):

- **Arriba** (`:176-257`):
  - Título «Cotización», con la etiqueta «Por responder», «Falta apartar» o «No le interesó» (`:149`).
  - El encargo.
  - Con dos opciones, los botones de opción.
  - «Precio cotizado» u «Opción aceptada» con la cifra; aceptada, además «Aceptó Opción 1 · $X».
  - «Costo», la diferencia y el motivo.
  - Las líneas de la receta.
- **Enlaces** (`:260-290`): «Volver a compartir» y «No le interesó»; ya contestada, «Corregir respuesta».
- **Aviso con «Deshacer»** después de contestar (`:292-305`).
- **Botones** (`:307-356`):
  - Por responder: «Esperar respuesta» y **«Ya aceptó»**, o «Ya aceptó · N» si hay dos opciones.
  - Aceptada: **«Continuar apartado»** («Continuar con Opción N» si hay dos), que abre `Booking117`.
  - Sin permiso de pedidos o rechazada: «Ver cotizaciones».
- **Cambiar de opción aceptada** pide confirmar en un diálogo (`:366-395`).

**Repetido:**
- El estado aparece dos veces: la etiqueta bajo el título y «Envío confirmado · Por responder» abajo (`:178-179` y `:256`).
- Aceptada, el precio también: «Aceptó Opción 1 · $X» y «Opción aceptada $X» (`:182-196`).

## 6. Apartar el pedido (`Booking117`, una página)

**Pantalla:** `Booking117` (`ui/Booking117.web.tsx:410-712`). Arranca con `startBook117`
(`ui/useBooking117.ts:112`; `order/bookingRules117.ts:186-214`).

| Bloque | Qué es | Valor inicial | Evidencia |
|---|---|---|---|
| Encabezado | «Apartar el pedido». Foto, ramo, tamaño, «Sin cliente» o el nombre de quien encarga, y el **total** grande. | — | `:416-427` |
| «Nombre del encargo» (plegable) | «Solo para el taller (opcional)» | el del editor | `:431-441` |
| Adiciones | Agregar extras al pedido (`Additions117`) | — | `:≈440` |
| «Costo de envío · MXN» | **Campo numérico a mano.** La zona no lo llena. | `0` | `:443-450`; `order/bookingRules117.ts:207,233-237` |
| **Entrega › «Fecha»** | **Selector de fecha nativo** (`type="date"`). No hay chips ni calendario propio. | **mañana** | `:454-461`; `bookingRules117.ts:188,197` |
| Chips | «Recoge en tienda» / «A domicilio» | Recoge en tienda | `:463-482` |
| Si recoge | **«Hora de recolección»**: selector de hora nativo (`type="time"`). Sin flechas ni media hora propias. | **12:00** | `:565-571`; `bookingRules117.ts:199` |
| Si es a domicilio | «Turno»: campo con lista y chips de turno. «Nombre del destinatario», «Calle y número», «Zona o colonia» (campo con lista), «Referencias del domicilio», «Quién reparte (opcional)» y la casilla «Es sorpresa». Turno, calle, destinatario y zona son obligatorios. **No hay teléfono de quien recibe.** | primer turno y primera zona | `:484-562`; `bookingRules117.ts:200-206,308-318` |
| «Mensaje de la tarjeta» | Campo | vacío | `:575-580` |
| **«Quién encarga»** | «Nombre»: **texto libre obligatorio**, no ligado a la ficha de cliente. Aunque el editor tenga cliente, hay que escribirlo («Indica quién encarga el ramo.»). Además «Canal». | **vacío**; canal el de la cotización | `:586-603`; `bookingRules117.ts:194-196,347`; `ui/useBooking117.ts` (sin `buyer` ni `client`) |
| **«Pago»** | Botón «Usar 50 % · $X», que llena el importe. «Anticipo recibido» (campo), «Forma de pago» (lista), «Fecha y hora en que se recibió» y «Recibió el pago». | **$0**, **Transferencia**, ahora | `:605-650`; `bookingRules117.ts:209-211` |
| **«Reglas de compra»** | Si algo se sale de las reglas avisa, y para continuar pide «Motivo de la excepción». Los casos: anticipo menor al sugerido, días de anticipación, día sin envíos, turno o zona fuera. **Apartar sin anticipo obliga a escribir este motivo** cuando el % sugerido es mayor que 0. | — | `:654-680`; `bookingRules117.ts:383-421` |
| Pie | **«Confirmar pedido · $X»** | — | `:693-707` |

**Al confirmar:**
- Si ya había un pedido igual, sale «Pedido duplicado» (`:306-356`).
- Si no, se guarda y abre la Agenda en el detalle del pedido (`:186-188`; `shell/reviewFactory117.ts:96`; `shell/ConnectedQuote117.tsx:1009`).
- Sin `onOrder` se muestra la página «Pedido guardado» con un resumen y «Deshacer pago» con confirmación (`:200-285`).

**Repetido:**
- El total: en el encabezado y en el botón «Confirmar pedido · $X».
- Quien encarga: en el encabezado y en el campo.
- El anticipo sugerido: en el botón «Usar 50 % · $X» y en el aviso «Anticipo sugerido de 50 % ($X)».

## 7. Detalle del pedido (`OrderDetail117`)

**Pantalla:** `ui/OrderDetail117.web.tsx`. Se abre en lugar de la agenda (`ui/Orders117.web.tsx:≈139-145`).

| Zona | Contenido | Evidencia |
|---|---|---|
| Encabezado | «Agenda» (volver), **título = quien encarga**, «Copiar folio F-…» y el canal («Propio» o «Mostrador» por defecto). El encargo, si hay. **El estado en palabras**: «Pendiente de anticipo», «Confirmado», «Preparando», «Listo», «En camino», «Entregado». Avisos: «Práctica», «Revisar folio», «Guardado aquí · Falta enviar al taller.». | `:178-195`; etiquetas `:21` |
| Avance | **No hay línea de pasos en el detalle**, solo la palabra (la agenda sí lleva un ícono por fase). | grep sin barra en el detalle; `ui/Agenda117.web.tsx:89` |
| Entrega | «Recoge en tienda» o «A domicilio» y «Acordado · fecha · turno u hora». Envío: domicilio, chofer, zona, «Entregar a», teléfono, «Es sorpresa». Recoge: «Comprueba el nombre y el folio F-… antes de entregar». «Tarjeta: …». | `:197-212` |
| Producto | Ramo, adiciones y desglose (producto, envío). Envío: la lista «Antes de salir» con 3 casillas. | `:214-229`; `:35` |
| **Pagos** | «Total», «Recibido», «Resta» o «Pagado de más». **«Anotar pago»** solo antes de «Listo». Cada pago con «Anular pago» y «Revisar pago». | `:233-248`, `:146-173` |
| Anular un pago | Diálogo «¿Anular el pago de $X …?» que muestra el saldo resultante, exige elegir un motivo y confirma con «Confirmar anulación». Después hay **«Deshacer»** mientras dura la espera. | `:252-290`, `:105-133` |
| Cliente | «Cliente», «Canal», «Origen», «Reservado», «Recibió anticipo» y el plegable «Historial de movimientos». «Corregir estado» y «Cancelar pedido». | `:292-304` |
| Pie | «Comprobante» y el botón de avance: «Empezar a preparar» → «Marcar listo» → «Salir a ruta» (envío) o «Confirmar recolección» (recoge) → «Confirmar entrega». **Con saldo desde «Listo» el botón pasa a «Liquidar · $X».** | `:96`, `:134-145`, `:308-310`; `collect` en `:70` |

**Hojas** (`ui/Payment117.web.tsx`):
- «Liquidar pedido»: el importe viene lleno y no se edita; además «Método», «Fecha y hora del pago» y «Confirmar liquidación» (`:47-58`, `:186-206`).
- «Registrar entrega»: «Día de entrega» y «Hora de entrega» ya llenos, y «Recibió el ramo» y «Relación», obligatorios solo en envío. Botón «Confirmar entrega» (`:125-151`, `:209-222`).
- «Cancelar pedido»: nota obligatoria y destino del pago («Crédito» o «Reembolso») (`:152-160`, `:230-237`).
- «Corregir estado»: con motivo.

Avanzar de fase no tiene «Deshacer» y se corrige con «Corregir estado».

**Repetido:**
- Quien encarga: título y panel «Cliente».
- El folio: «Copiar folio F-…» y la nota de recolección.
- El saldo: «Resta $X» y el botón «Liquidar · $X».

## 8. Agenda (`Agenda117`)

**Pantalla:** `ui/Agenda117.web.tsx`.

- **Almanaque mensual** con «Mes anterior» y «Mes siguiente». Los días con entregas pendientes van marcados y al tocar un día se filtra (`:131-137`, `:211-224`).
- **Encabezado** «Agenda». Debajo, un **botón de fecha** con selector nativo («Hoy», «Todas las fechas»…) y «Quitar fecha» (`:228-236`).
- **Periodos** «Hoy · Mañana · Semana · Todos»; empieza en **Hoy** (`:11`, `:102`, `:238-240`).
- **Búsqueda** abierta de entrada (`searching = true`), con marcador «Folio, cliente o fecha» (`:106`, `:241-246`).
- **Lista** «Mostrar»: «Todos los pedidos · Por entregar · Atrasados · Por cobrar · Entregados · Cancelados» (`:12`, `:251`).
- **Grupos** por día y «Pedidos cerrados» (`:156-161`).
- **Renglón** (`:70-97`):
  - Foto y turno u hora.
  - Fase, con ícono.
  - **Quien encarga**, con encargo · ramo.
  - «Recoge en tienda» o la zona.
  - «F-… · canal».
  - «Resta $X», «Pagado» o «Pagado de más $X».

---

## 9. Conteo de toques y campos

**Convenciones** (las mismas de antes):
- Toques y campos escritos se cuentan **dentro de MACA**.
- La hoja de compartir del sistema son unos 3 toques más y se cuenta aparte.
- Los **selectores nativos** (fecha, hora, listas) se cuentan aparte como «selector», porque en el teléfono cuestan de 2 a 3 toques cada uno.
- Un valor inicial que sirve no cuesta nada.

### (P) El caso habitual del prototipo, contado en producción

Clienta existente, recoge, **sin anticipo**, compartida, reabierta desde «Mis cotizaciones» y apartada eligiendo el día.

| # | Pantalla | Toque o campo | Evidencia |
|---|---|---|---|
| 1 | Cotizar | Tocar el ramo en el catálogo (abre el editor) | `ui/HomeCards117.tsx:65` |
| 2 | Editor | «Revisar mensaje» | `ui/EditorScreen117.tsx:371-373` |
| 3 | Compartir | «Compartir» (+ ~3 del sistema) | `ui/ReviewQuote117.web.tsx:208` |
| 4 | Compartir | «Ya la envié» | `:212` |
| 5 | Compartir | «Listo» (abre «Mis cotizaciones» en «Por responder»). Equivale al «Guardar y salir» del prototipo. | `:216`; `ui/QuoteDesk117.tsx:174` |
| 6 | Mis cotizaciones | Tocar la cotización (abre la respuesta) | `ui/DraftList117.tsx` (`onPick`); `ui/QuoteDesk117.tsx:195-226` |
| 7 | Respuesta | «Ya aceptó» | `ui/Answer117.web.tsx:325` |
| 8 | Respuesta | «Continuar apartado» | `:345-354` |
| campo 1 | Apartar | «Quién encarga · Nombre». Se escribe; no hay búsqueda ni elección de una clienta existente. | `ui/Booking117.web.tsx:586-593` |
| selector | Apartar | «Fecha»: viene en mañana. Otro día abre el selector nativo. | `:455-461` |
| campo 2 | Apartar | «Motivo de la excepción», obligatorio porque $0 es menos que el anticipo sugerido | `order/bookingRules117.ts:383-421` |
| 9 | Apartar | «Confirmar pedido · $X» (abre el detalle) | `ui/Booking117.web.tsx:700` |

**Total: 9 toques + 2 campos** (+1 selector si no es mañana; + ~3 del sistema).

Frente al prototipo (12 toques + 1 campo):
- Producción tiene 3 toques menos. No pasa por «Desde un ramo» porque el catálogo está en el inicio, y no elige clienta de una lista.
- Tiene 1 campo más: el motivo para apartar sin anticipo.
- El nombre de quien encarga queda como **texto suelto**, no ligado a la ficha.
- Si quiere ligar la clienta a la cotización (para su historial), en el editor van «Añadir cliente», buscar y tocar: **+2 toques + 1 campo**. Aun así, en Apartar hay que escribir el nombre otra vez.

### (a) Habitual con anticipo: clienta existente, recoge, 50 % en efectivo

| Toques (10) | Campos (1) | Selectores (1) |
|---|---|---|
| 1 ramo · 2 «Revisar mensaje» · 3 «Compartir» · 4 «Ya la envié» · 5 «Listo» · 6 la cotización · 7 «Ya aceptó» · 8 «Continuar apartado» · 9 «Usar 50 % · $X» · 10 «Confirmar pedido · $X» | quién encarga | «Forma de pago» → Efectivo (viene Transferencia) |

**Total: 10 toques + 1 campo + 1 selector** (+1 selector si el día no es mañana). El anticipo cubre la regla, así que no pide motivo.

### (b) Largo: clienta nueva, descuento con motivo, opciones de la tarjeta, envío, anticipo

Supuestos:
- El descuento va por «Aplicar descuento».
- La clienta nueva se crea con teléfono y nombre.
- En la tarjeta cambia la foto, escribe la descripción e incluye el folio.
- El envío es a domicilio con destinatario, calle, zona, referencias, mensaje de tarjeta y costo de envío.
- El turno y la zona usan los valores iniciales.
- Anticipo del 50 % por transferencia (el valor inicial).

| Toques (19) | Campos (12) | Selectores (2) |
|---|---|---|
| 1 ramo · 2 «Ajustes y descuentos» · 3 «Aplicar descuento» · 4 «Aplicar descuento» (en la hoja) · 5 «Añadir cliente» · 6 «Nuevo cliente» · 7 «Guardar cliente» · 8 «Revisar mensaje» · 9 «Incluir folio» · 10 «Compartir» · 11 «Ya la envié» · 12 «Listo» · 13 la cotización · 14 «Ya aceptó» · 15 «Continuar apartado» · 16 «A domicilio» · 17 chip de turno · 18 «Usar 50 % · $X» · 19 «Confirmar pedido · $X» | 1 descuento en pesos · 2 motivo · 3 teléfono · 4 nombre · 5 descripción para el cliente · 6 destinatario · 7 calle y número · 8 zona o colonia · 9 referencias · 10 mensaje de la tarjeta · 11 **quién encarga (otra vez el nombre)** · 12 costo de envío | foto de la tarjeta · fecha |

**Total: 19 toques + 12 campos + 2 selectores.**

El mínimo obligatorio del mismo caso es **16 toques + 7 campos + 1 selector**:
- Se quitan el folio, el chip de turno (ya viene el primero), el teléfono, la descripción, las referencias, la tarjeta y el selector de foto.
- Se quedan el descuento y su motivo, el nombre, el destinatario, la calle, la zona y quién encarga.

**Lo que no hay:**
- Hora acordada para envío: solo turno.
- Teléfono de quien recibe.
- Una puerta directa del editor a Apartar: el botón da «Esta función aún no está disponible.».

### (c) De apartado a entregado (recoge)

| Caso | Toques | Evidencia |
|---|---|---|
| Ya pagado | **4**: «Empezar a preparar» → «Marcar listo» → «Confirmar recolección» → «Confirmar entrega» (día y hora ya vienen) | `ui/OrderDetail117.web.tsx:96,134-145`; `ui/Payment117.web.tsx:125-151` |
| Con saldo (sin anticipo, como el prototipo, o con 50 %) | **6**: «Empezar a preparar» → «Marcar listo» → **«Liquidar · $X»** → «Confirmar liquidación» (importe fijo, método el primero) → «Confirmar recolección» → «Confirmar entrega» | `:70,309`; `ui/Payment117.web.tsx:47-58,193` |
| A domicilio | Cambia «Confirmar recolección» por «Salir a ruta», más «Confirmar entrega» con **+2 campos** obligatorios («Recibió el ramo» y «Relación») | `ui/OrderDetail117.web.tsx:141`; `ui/Payment117.web.tsx:128-135` |

Frente al prototipo (4 toques): **solo empata si el pedido ya estaba pagado.** En el caso del prototipo (sin anticipo)
producción pide 6, porque no deja entregar con saldo: el botón se vuelve «Liquidar». Cada paso hecho otro día suma
**+2 toques** para abrir el pedido (Agenda › renglón). Justo después de apartar, el detalle se abre solo.

---

## 10. Lo que un diseñador debe saber al comparar con el prototipo

1. **El catálogo está en el inicio de Cotizar.** No hay puerta «Desde un ramo». Hay «Desde cero» y «Por presupuesto», más «Por responder», «Borradores» y «Agenda de hoy» en la misma página.
2. **Filtro de flor: una sola a la vez** («Flores ⌄»). Sí hay «Favoritos» y búsqueda por nombre o flor. No hay orden, más vendidos ni rangos.
3. **El editor no tiene «Ganas»** ni temporada. Muestra el costo y la diferencia. El descuento va en pesos y con motivo obligatorio, en una hoja. Admite **dos opciones** por cotización.
4. **«Apartar pedido» del editor no aparta:** muestra «Esta función aún no está disponible.». El camino real es compartir → «Ya la envié» → «Listo» → reabrir → «Ya aceptó» → «Continuar apartado».
5. **Quién encarga es texto libre en Apartar**, no la clienta elegida. Con clienta en el editor, el nombre se escribe dos veces y el pedido no queda ligado a la ficha.
6. **Fecha y hora son controles nativos** (`type="date"` con mañana, `type="time"` con 12:00). No hay chips, calendario propio, flechas ni media hora. La agenda sí tiene un almanaque mensual propio.
7. **Sin anticipo hay que escribir un motivo**, porque las «Reglas de compra» lo piden. El anticipo viene en $0 y por transferencia; «Usar 50 %» lo llena.
8. **Con saldo no se entrega:** el botón pasa a «Liquidar · $X». De apartado a entregado son 4 toques pagado y 6 con saldo.
9. **Opciones de la tarjeta reales:** foto (5 opciones), «Cómo comprar», «Incluir folio», «Válida hasta», copiar mensaje o texto, «Imprimir / PDF» y «Descargar imagen». La descripción para el cliente se escribe en el editor.
10. **Repeticiones:**
    - En la respuesta, el estado dos veces y el precio dos veces.
    - En Apartar, el total dos veces y quien encarga dos veces.
    - En el detalle, quien encarga, el folio y el saldo dos veces cada uno.
11. **Deshacer:**
    - Sí: al quitar una línea de la receta, después de «Ya la envié», después de contestar y después de anular un pago.
    - Con confirmación: anular un pago, cambiar de opción aceptada y cancelar el pedido (nota y destino del dinero).
    - No al avanzar de fase: se corrige con «Corregir estado».
12. **Plataforma:**
    - Modo Noche disponible.
    - «Usar texto grande» (1.4).
    - Desde 851 px, pestañas en el encabezado y dos columnas.
    - **Ningún sonido conectado** en los flujos v1.17 aunque existe la preferencia.

---

## 11. Qué cambió frente a `6aa93ed3` (la app que audité primero y que no estaba publicada)

| Tema | `6aa93ed3` (15 dic) | Producción `dc5d5850` (v1.17) |
|---|---|---|
| Armazón | `Root` con 5 pestañas (Cotizar, Pedidos, Clientes, Catálogo, Ajustes) y riel lateral desde 1024 px | `ConnectedQuote117` con 4 pestañas (Cotizar, Agenda, Clientes, Más); pestañas en el encabezado desde 851 px |
| Inicio de Cotizar | 4 renglones: «Desde un ramo», «Por presupuesto», «Ramo especial», «Ver cotizaciones» | Catálogo, atajos y seguimiento en una página |
| Catálogo | Solo búsqueda por nombre | Búsqueda por nombre o flor, «Favoritos», una flor, «Por revisar» |
| Editor | «Ajustar la cotización». La clienta se elige ahí y es obligatoria para compartir. «Ganas» en el pie; temporada; motivo en chips. | «Cotización · Borrador». Cliente opcional, ficha con teléfono y canal. Sin «Ganas» ni temporada. Descuento en hoja. Dos opciones. Botón de apartar sin conectar. |
| Compartir | Tarjeta sin opciones y mensaje fijo; «Compartir» → «Ya aceptó» → «Apartar pedido» en el mismo lugar | Diálogo con foto, cómo comprar, folio, vigencia, copiar, imprimir y descargar. «Ya la envié» → «Listo» → reabrir → «Ya aceptó» → «Continuar apartado». |
| Apartar | Chips Hoy / Mañana / día + «Otra fecha…» escrita; hora en texto libre; 50 % y efectivo ya elegidos; clienta heredada | Fecha nativa (mañana), hora nativa (12:00), $0 y transferencia, **quién encarga escrito**, motivo obligatorio sin anticipo, costo de envío a mano |
| Detalle | Barra de 4 pasos; «Entregar con saldo pendiente» permitido | Solo la palabra del estado; con saldo obliga a «Liquidar»; anular pago con motivo y «Deshacer» |
| Agenda | Título filtro Hoy / Mañana / Próximos / Cancelados; sin fecha | Almanaque mensual, selector de fecha, Hoy / Mañana / Semana / Todos, filtro «Mostrar», búsqueda abierta |
| Noche, sonido | Sin Noche; sonido solo en teléfono | Noche disponible; sin sonidos en los flujos |
| Conteos | (a) 9 + 0 · (b) 15 + 9 · (c) 4 o 6 | (a) 10 + 1 + 1 selector · (P) 9 + 2 · (b) 19 + 12 + 2 selectores · (c) 4 o 6 |
