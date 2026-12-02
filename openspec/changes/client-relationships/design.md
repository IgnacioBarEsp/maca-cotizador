## Context

- **Estado comprobado:** `main` `ce2966423fb8c12bf035d37c68feb3c0fdc380d5`. La pestaña Clientes ya existe; su lista y ficha aún exponen datos de cotización/pedido. Los detalles y las líneas corregidas están en [la línea base](brownfield-baseline.md).
- **Ground truth:** prototipo de 134-A aprobado sin cambios por Ignacio el 30 de noviembre de 2026, más su comentario en #134. La ficha tiene 12 elementos en el ejemplo ficticio, 0 líneas de ayuda, 0 tarjetas y un solo momento dorado.
- **Modelo mental (paso 0):** «Lía es clienta de casa, me escribe por WhatsApp, ya me compró y le gustan las rosas blancas». La florista quiere reconocerla, contactarla, cotizarle otra vez y ver qué pidió. Las palabras son persona, pedidos entregados, cotizaciones enviadas y ramos; no saldo, folio ni estado. Fuente: #134 y el prototipo aprobado.
- **Límite técnico:** `createdAt`, `clientId`, `quoteId`, estados y marcas de práctica ya están disponibles. Nada de 134-A exige cambiar `product/shared`, el Worker o D1.

## Goals / Non-Goals

**Goals:**
- Lista centrada en personas y ficha idéntica en orden y jerarquía al diseño aprobado.
- Cifras reproducibles, niveles exhaustivos y aviso explícito de datos incompletos.
- Edición, contacto y nueva cotización sin acciones automáticas ni texto de instrucciones.
- Contrato visual y evidencia física/web con datos exclusivamente ficticios.

**Non-Goals:**
- Cumpleaños, descubrimiento, lectura tolerante de nuevos campos o canales (134-B).
- Archivar, unir, aliases, retención o borrado (134-C y #97).
- Cambios del modelo compartido, Worker, D1, protocolo o despliegue.
- Precios, saldos, folios, estados de cotización/pedido o mensajes automáticos en Clientes.

## Decisions

### D1. La lista tiene una sola idea por persona

Cada fila contiene la primera letra del nombre en Libre Caslon, el nombre y un único dato calculado:
1. `N pedido(s)` cuando hay entregados;
2. si no hay entregados, `N cotización(es)` cuando hay cotizaciones enviadas;
3. si no hay ninguno de los anteriores, `Nueva`.

La búsqueda por nombre y teléfono se conserva. El selector de clientas de una cotización reutiliza la misma lista. El alta en la lista y en el selector sigue D2 revisada. Cada fila conserva el nombre, su dato y el moño cuando corresponde.

**Alternativa descartada:** mostrar siempre el nivel como dato secundario. Ocultaría el número de cotizaciones de quien todavía no tiene entregas y repetiría «Nueva» sin aportar la actividad que sí existe.

### D2 (revisada el 1 de diciembre de 2026). Lo subrayado se edita en el mismo lugar

**Decisión de Ignacio.** Abrir otra pantalla con un formulario para cambiar un nombre es anticuado y genérico. Si algo está subrayado, al tocarlo se edita ahí mismo. Desde ahora es norma de la casa: una acción sencilla nunca abre otra pantalla, y cada acción de cada pantalla se audita con el protocolo 08. Esta decisión sustituye el texto anterior de D2, que se conserva abajo como historia.

- **Nombre:** al tocar el nombre subrayado, se vuelve un campo de texto en el mismo lugar, con la misma serif de 32, el subrayado y el teclado abierto.
  - Enter o salir del campo guarda con el parche de un solo campo sobre la base vista. El aviso de C-02 aparece si la revisión de la socia sobre el mismo campo ya llegó a este teléfono. Si ambos cambios se hicieron sin recibir el de la otra socia, el protocolo vigente aplica el último valor aceptado por campo.
  - Un nombre vacío regresa al anterior.
- **Nota:** igual. Su ejemplo es «Nota», subrayado; dejarla vacía borra la nota.
- **Teléfono:** aparece subrayado en su propia línea, debajo del canal. Sin teléfono, el ejemplo «Teléfono» va subrayado.
  - Se edita en el lugar, con teclado telefónico y la normalización E.164 que ya existe.
  - Si el número pertenece a otra ficha, no se guarda. Aparece el aviso de la casa con «Usar esa ficha», el mismo texto del formulario actual.
- **Canal:** el texto va subrayado. Los seis canales se muestran como filas de la casa con un check de tinta en el elegido. D12 añade el lápiz y abre las opciones en una ventana pequeña.
- **Una clienta nueva:** el «+» de la lista abre una ficha vacía con «Nombre» enfocado en el lugar.
  - La ficha se crea al confirmar un nombre no vacío; si se sale sin nombre, no se crea nada.
  - La ficha vacía muestra los ejemplos subrayados «Te contacta por», «Teléfono» y «Nota» en el orden de la ficha llena según D12. Después del nombre se completan en el lugar.
- **Una clienta nueva desde «¿Para quién es?»:** al escribir un nombre que no existe en la búsqueda, aparece una fila con «+» y ese nombre. Tocarla crea la ficha con ese nombre y la asigna. No se abre ningún formulario.
- **Sin pantalla de formulario:** `ClientForm` desaparece de los tres caminos. La validación, la normalización, el aviso de duplicado, la concurrencia con base y C-02 pasan a cada campo en el lugar.
- **Lápiz:** la persona nueva propuso un ícono de editar para personas mayores. Queda como pregunta para Ignacio, con capturas de antes y después; no se agrega sin su elección.

**Texto anterior de D2 (historia):**

### D2 (original). La ficha sigue el orden aprobado y el campo se abre al tocarlo

De arriba abajo se renderizan: regreso, nombre grande en serif, moño y nivel, canal con «desde», Escribir, Llamar, listón y cifra de conversión, nota, historial y «+». No se agrega el rótulo «Sus ramos» retirado durante la autoauditoría del prototipo.

Nombre y nota llevan el subrayado fino `#7D8A96`. Al tocar cualquiera de los dos se abre directamente `ClientForm` con ese campo enfocado y el teclado listo; ya no hay un botón intermedio «Editar ficha». El formulario conserva teléfono y canal, validación, aviso de duplicado y `saveClient` con la base anterior, de modo que una edición no pisa cambios de la socia. Al guardar o regresar se vuelve a la misma ficha.

**Alternativa descartada:** mantener «Editar ficha». Añade un duodécimo/no previsto control y obliga a buscar una acción que el propio campo ya representa.

**Alternativa descartada:** crear una segunda escritura en línea solo para nombre/nota. Duplicaría validación y concurrencia y dejaría teléfono/canal sin una ruta clara de edición; tocar el campo ya lleva directamente a su editor sin ese riesgo.

### D3. «Desde» es una proyección, no un dato nuevo

`ClientRecord` agrega `createdAt: string` y `readClient` lo copia después de la validación existente. `ClientInput`, `saveClient`, el diccionario y el Worker no cambian.

La línea usa el canal actual y el mes de `createdAt` en `America/Mexico_City`, por ejemplo «Te contacta por WhatsApp · desde marzo». Las variantes son «Te contacta por Instagram/Facebook/la plataforma», «Te contacta por una visita» y «Te contacta por otro medio». El mes visible sigue el prototipo; el instante completo conserva su año y no se reescribe.

**Alternativa descartada:** inferir la fecha de la primera cotización. Una ficha puede existir antes de cotizar y esa regla cambiaría «desde» al cargar historial.

### D4. Una función pura define todas las cifras

Un módulo de la app, sin React ni escrituras, recibe las colecciones legibles y devuelve cifras, nivel, dato de lista e historial. Para cada `clientId`:

- `sentQuotes`: cotizaciones de esa persona con `sentAt !== null`. El estado actual no sustituye a `sentAt`: una enviada que después fue aceptada, rechazada o cancelada sigue en el denominador; un borrador o una venta de mostrador nunca enviada queda fuera.
- `eligibleOrders`: pedidos legibles no prácticos y no cancelados. Para el numerador se toma el conjunto de sus `quoteId`; no se exige otra igualdad porque el vínculo aprobado es precisamente `order.quoteId`.
- `converted`: número de cotizaciones de `sentQuotes` cuyo `id` está en ese conjunto. Dos pedidos con el mismo `quoteId` suman una sola conversión.
- `deliveredOrders`: pedidos legibles de esa persona, no prácticos, con `state === 'entregado'`. Los cancelados ya no cuentan. Un pedido vinculado `pending` sí cuenta si está entregado: `pending` significa pendiente de sincronizar, no pendiente de entrega.
- `quoteCount`: tamaño de `sentQuotes`; `orderCount`: tamaño de `deliveredOrders`.

Con denominador positivo, el texto es «N de M cotizaciones se volvieron pedido» y el listón representa `N / M`, limitado visualmente entre 0 y 1. Con denominador cero no aparece «0 de 0» ni NaN: el listón queda vacío y el dato visible es «Todavía no hay cotizaciones enviadas». Si hay ilegibles, se aplica D6 antes de afirmar ese vacío.

**Alternativas descartadas:** `quote.status === 'enviada'` como denominador, porque elimina respuestas posteriores; `quote.status === 'aceptada'` como numerador, porque aceptar no crea el pedido; y `.length` de todos los pedidos, porque mezcla cancelados, prácticas y estados no entregados.

### D5. Nueva 0–1, Frecuente 2–5, Clienta de casa 6+ (decisión de Ignacio, 30 de noviembre de 2026)

Los niveles son exhaustivos sobre `orderCount`:
- **Nueva:** 0 o 1 pedido entregado. La primera compra todavía la hace nueva. También aplica cuando hay cotizaciones enviadas sin entrega.
- **Frecuente:** de 2 a 5 pedidos entregados, porque volvió a comprar.
- **Clienta de casa:** 6 o más pedidos entregados.

Ignacio eligió esta regla el 30 de noviembre, frente a «Frecuente desde 1». Llamar «Frecuente» a quien compró una vez no se entiende al verlo. Sustituye la regla anterior de que «Nueva» significa sin pedidos entregados. El «5 de 8» del prototipo es ficticio y no se usa como evidencia estadística. Las pruebas y las capturas verifican los límites 0, 1, 2, 5 y 6 sin datos reales.

**Alternativa descartada:** Nueva 0, Frecuente 1–5 y Clienta de casa 6+. Fue la propuesta del borrador, y Ignacio la descartó.

**Alternativa descartada:** Nueva 0, Frecuente 3–5 y Clienta de casa 6+. Deja sin nivel a quien tiene 1 o 2 pedidos.

### D6. Lo ilegible vuelve incompletas las cifras, nunca las inventa

Las proyecciones conservan, además de los contadores globales actuales, ids de clientes con cotizaciones/pedidos ilegibles cuando `record.fields.clientId` es una cadena utilizable. Se usa el mismo criterio de ilegibilidad vigente; los pagos ilegibles no alteran estas cifras porque no intervienen en ellas.

- Si el id coincide, la ficha muestra sus números legibles junto con «Cifras incompletas» y no presenta el conjunto como total histórico.
- Si hay una cotización/pedido ilegible sin `clientId` legible, Clientes muestra «Algunas cifras pueden estar incompletas» y las fichas no afirman estar completas. No se asigna ese bache a una persona arbitraria.
- Con ese aviso, «Todavía no hay cotizaciones enviadas» se sustituye por el estado incompleto; no se deduce ausencia de datos a partir de una lectura parcial.

El aviso es un estado de integridad condicionado, no una línea permanente de ayuda. La tolerancia de campos nuevos en fichas de clienta pertenece a 134-B y no se diseña aquí.

**Alternativa descartada:** reutilizar `orderData.unreadable` sin separar pagos ni clientes. Marcaría cifras por pagos irrelevantes y no diría qué vacío se conoce.

### D7. El historial es una cronología sin importes ni estados

Cada pedido legible no práctico aporta una fila «Pedido» con `description`. Una cotización aporta una fila «Cotización» con `title` solo cuando no tiene un pedido legible asociado por `quoteId`; así una conversión no aparece dos veces. Un pedido cancelado puede permanecer como hecho histórico «Pedido», pero no cuenta en D4/D5. Si su pedido es ilegible, la cotización visible queda como «Cotización» y D6 marca la lectura parcial.

Las filas usan `createdAt`, se ordenan de más reciente a más antigua con desempate estable por id y formatean la fecha en la zona del taller. Muestran únicamente título, fecha y tipo. Nunca muestran total, saldo, folio, vencimiento, `status` de cotización ni `state` de pedido. Al tocarlas se abre la cotización o el pedido existente y se conserva el regreso a Clientes. Los divisores aparecen solo si la cronología completa tiene cuatro o más filas.

**Alternativa descartada:** conservar secciones separadas de Pedidos y Cotizaciones. Rompe el diseño aprobado y repite la misma conversión.

### D8. Escribir y Llamar entregan el control a la florista

Un ayudante pequeño de plataforma encapsula `Linking.openURL` para facilitar pruebas sin llamadas reales:
- Escribir abre `https://wa.me/<teléfono E.164 sin +>`;
- Llamar abre `tel:<teléfono E.164>`.

No se incluye texto prellenado, destinatario adicional ni envío automático. Sin teléfono, ambos controles permanecen visibles pero desactivados, con nombre accesible y objetivo de 48 px. Las pruebas espían la URL y comprueban que no se usa la hoja de compartir ni se envía un mensaje.

**Alternativa descartada:** reutilizar `react-native-share`. Abre una hoja genérica para compartir contenido, no una acción de contacto con el teléfono de la ficha.

### D9. Cotizar preasigna la clienta dentro del flujo de ramo existente

Cotizar abre el selector de ramos actual. D12 movió aquí la acción que antes abría el «+» de la ficha. Al elegir uno, `Root` crea el borrador con `openBouquetQuote` y aplica `editDraft(..., { clientId })` antes de mostrarlo. La cotización ya lleva a la persona, no vuelve a preguntar «¿Para quién es?» y conserva la regla de que solo mirar no guarda. Cancelar el selector o regresar de la cotización devuelve a la ficha.

**Alternativa descartada:** estrenar una cotización vacía `entry: 'cero'`. Cotizar preasigna a la clienta en el flujo de ramo existente. Crear una cotización vacía ampliaría el alcance.

### D10. La pieza visual nueva queda separada del formulario y bajo contrato

Lista y ficha quedan en una pieza presentacional de Clientes. La edición en el lugar usa esa misma ficha y el selector comparte la lista. `designContract.test.ts` audita la pieza y rechaza el regreso de una pantalla de formulario.

- El nombre usa `fontAssets.serif`; la lista no lleva inicial (alternativa A, aprobada el 30 de noviembre de 2026). El moño reutiliza `GoldDrawing kind="bow"` a tamaño pequeño, en la ficha junto al nivel Clienta de casa y en la lista junto al dato de cada clienta de casa, y es el único acento dorado de cada pantalla.
- El listón de conversión usa tinta sobre línea, no un segundo listón dorado.
- Se agrega un token sólido para `#7D8A96`; la prueba calcula al menos 3:1 contra `color.cream`. Texto y controles conservan 4.5:1/3:1 y objetivos de 48 px.
- La pieza no usa tarjetas, píldoras, badges, eyebrows, `rgba`, interletrado negativo, títulos con punto ni texto recortado.
- `designContract.test.ts` comprueba esas reglas, la ausencia de `formatMoney`, `paymentSummary`, estados y folios en lista/ficha, y demuestra con mutaciones que vuelve a fallar si regresa un patrón prohibido.

La evidencia del ejemplo aprobado mantiene 12 elementos de contenido y 0 líneas de ayuda. Avisos de error/integridad y más filas del historial son estados variables, no instrucciones añadidas al diseño base.

### D12. La ficha, tercera ronda (Ignacio, 1 de diciembre de 2026, por la tarde)

Ignacio revisó las capturas de la edición en el lugar, la prueba de la persona nueva, las dos críticas de Gemini y el FALLA en frío (D-05). Decidió:

- **Lápiz de tinta pequeño** junto al nombre, el teléfono, la nota y el canal: separa «tocar para corregir» de «tocar para llamar o escribir».
  - Se prueban dos variantes: **subrayado con lápiz** y **solo lápiz, sin subrayado**. Ignacio elige con las capturas lado a lado.
  - La app queda con subrayado y lápiz hasta que elija.
- **«Te contacta por WhatsApp»** sustituye a «Te escribe por». Tocar la línea, o su lápiz, abre una **ventana pequeña** (no una pantalla) con los canales como filas y un check de tinta. Elegir uno guarda y cierra.
  - En 134-A van los canales que ya existen.
  - Los canales nuevos (llamada, SMS, página web, X, Telegram) cambian el modelo compartido y pasan a **134-B**, con su orden seguro: primero la app que tolera valores desconocidos, luego el Worker y luego la app que los escribe.
- **Sin «+» al final de la ficha:** la acción **«Cotizar»**, con su ícono, va junto a Escribir y Llamar, con tres acciones en la misma línea. Abre la cotización con la clienta ya asignada, como hacía el «+».
- **Sin «Ver sus N ramos»:** el historial de la ficha muestra todos sus movimientos y se recorre con el scroll normal. D11 sigue vigente en Precios y descuentos.
- **El moño, solo en las clientas de casa:** en «Nueva» y «Frecuente», el nivel va en texto normal, sin dorado. Así coincide con la lista.
- **El «+» de la lista de Clientes** se queda en la fila del título, en **gris callado**, para que los nombres manden.
- **La ficha nueva vacía** muestra «Te contacta por» en lugar de «Canal», con sus lápices.

Estos cambios responden al FALLA en frío de la lista y de la ficha nueva. Las pruebas se repiten con la versión resultante.

### D11. Las listas largas muestran tres filas y la acción sigue a la vista (Ignacio, 1 de diciembre de 2026)

La revisión de diseño encontró que, con un historial largo, el «+» de la ficha queda fuera de la vista. Ignacio pidió aplicar el mismo límite a Precios y descuentos, porque con muchos precios pasa lo mismo.

- **Ficha (evidencia histórica, sustituida por D12):** con más de 4 movimientos, el historial muestra los 3 más recientes y una fila «Ver sus N ramos ›». Tocarla despliega el resto en el mismo lugar. El «+» sigue debajo, como en el prototipo aprobado, que dibuja tres filas.
- **Precios y descuentos (E1):** con más de 4 precios, la lista muestra los 3 primeros, empezando por la base, y una fila «Ver tus N precios ›». Debajo siguen el «+» y «Calcular porcentaje ›». La lista se despliega sola si la florista agrega una fila con «+», si G1 inserta un precio fuera de los 3 visibles o si una selección, edición o deshacer cae en una fila oculta. Así nunca se edita algo que no se ve.
- **Con 4 filas o menos se muestran todas.** Una fila «Ver …» que esconde una sola fila no ahorra espacio.
- **Lista de Clientes:** no se recorta, porque las personas son el contenido y la búsqueda ya está arriba. Con decenas de clientas, el «+» del final quedaría lejos. Por eso el «+» sube a la fila del título, como en Contactos. Es la única lista donde la acción va arriba.

**Alternativas descartadas:**
- un «+» arriba en la ficha o en Precios, porque junto al nombre o al título se lee como «agregar clienta» o «agregar algo» y compite con lo importante;
- un botón flotante, porque es un patrón genérico que prohíbe el contrato visual;
- el «+» antes del historial, porque rompe el patrón de la casa de poner el «+» al final de la lista.

## Risks / Trade-offs

- **Umbrales sin distribución real.** Se adopta una regla explícita y exhaustiva sin afirmar calibración empírica; las pruebas fijan los bordes y una revisión futura exigirá evidencia agregada.
- **Lectura parcial.** Atribuir ilegibles solo por un `clientId` legible puede dejar baches sin dueño. D6 los declara globalmente en vez de ocultarlos o asignarlos mal.
- **Duplicados fuera de línea.** El conjunto de `quoteId` evita inflar conversiones; el detalle del pedido conserva la resolución de conflictos ya existente.
- **Contacto externo.** Android, iOS y web pueden resolver los esquemas de forma distinta. Las URLs se prueban con espías y el recorrido físico no contacta a nadie real.
- **Regresiones de navegación.** La ruta de Cotizar en la ficha se prueba al elegir ramo, cancelar y regresar, además de las rutas ya existentes.
- **Presupuesto visual.** Las listas largas de precios se recortan a tres filas según D11. El historial completo se recorre con el scroll normal según D12. La autoauditoría usa el mismo ejemplo ficticio aprobado y no agrega encabezados ni explicaciones para «resolver» excepciones.
- **Filas ocultas en Precios.** Editar una fila que no se ve sería un error silencioso. Por eso D11 despliega la lista en cada camino que crea, selecciona o restaura una fila oculta, y las pruebas lo cubren.

## Migration Plan

No hay migración ni orden de despliegue. Se actualiza solo la app. `createdAt` se lee del registro ya persistido; las cifras y niveles se recalculan cada vez y no se guardan. El rollback es revertir el PR y publicar la app anterior.

## Open Questions

Ninguna para 134-A. Las decisiones que sí requieren modelo compartido, Worker o protocolo pertenecen a 134-B/134-C y no se adelantan aquí.
