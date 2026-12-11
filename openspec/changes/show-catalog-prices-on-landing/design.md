# Diseño: el precio del catálogo en los ramos de la landing

Issue [#274](https://github.com/IgnacioBarEsp/maca-cotizador/issues/274). Galería: [P-16, P-17 y L-04](../../../docs/residencia/ux/11-galeria.md#pantallas). Base comprobada en [brownfield-baseline.md](brownfield-baseline.md), sobre `main` `465f043`.

**Estado.** Propuesta sin código. Orquestador aceptó la variante 1 y P-16 A, con el interruptor apagado de fábrica (#274). Ignacio sumó después modos de precio, el botón «Actualizar precios» y precios fijos por ramo ([abajo](#modos-actualizar-precios-y-precios-fijos)). Se entrega en dos partes; precio fijo y «Ocultar» en temporada van en la segunda, sin fecha. No se programa hasta que #222 esté en `main` y MACA diga que sí a publicar precios; #274 pide además #256 y #268 fusionados.

## Antes de dibujar (08, paso 0)

¿Se arregla con un dato? En parte: bastaría con escribir precios en `ramos.json`, pero quedarían viejos en cuanto cambie un insumo, que es justo lo que Ignacio pide evitar. Hace falta un camino del catálogo a la landing.

Modelo mental de las floristas, en 3 líneas (fuentes: #118, su comentario del 30 de noviembre y P-04):

1. El precio de un ramo «es» el que ven en su ficha, junto al nombre.
2. Decidir qué sale en la página es una decisión por ramo, no un menú aparte.
3. Cambian precios de insumos a menudo (y de golpe con un Excel) y no van a acordarse de «publicar».

## Qué precio se muestra

- **La misma cuenta que la app.** Una sola función en `product/shared/src/domain/landing-prices.ts`, `publicBasePrice(model, materials, factors, { variantId, temporada })`, devuelve los centavos de la referencia del factor base (`isBase`) o un motivo para no publicar. La usan la ficha del ramo (hoy `bouquetPriceForSize`, `RamoScreen.tsx:112-121`, y el cálculo en línea de `basePriceCents`, `RamoScreen.tsx:261-263`) y el Worker. Una prueba arma un catálogo ficticio y compara, ramo por ramo y tamaño por tamaño, los centavos del camino de la app (`modelCost` de `catalog/repository.ts`) con los del Worker **antes de redondear**: tienen que ser idénticos al centavo.
- **«Desde».** Siempre «Desde $850». La cotización final cambia por flores, ajustes y tamaño, y un precio sin «desde» se lee como promesa. Si el ramo tiene tamaños, se toma el menor entre el base y sus tamaños; los nombres de los tamaños no se publican.
- **Redondeo.** Después de esa comparación, hacia arriba a la decena de pesos, sin centavos: 84,732 centavos → «Desde $850». Una cifra con centavos delata que es un cálculo y deja ver el costo a quien adivine el factor. La decena es supuesto: [pregunta para MACA](#preguntas-para-maca).
- **Temporada.** Hoy no existe un «temporada vigente» global: `useSeasonPrices` es de cada cotización (`catalog.ts:87`, `:95`). `setting.specialDates` existe en el diccionario (`dictionary.ts:241`), pero ninguna pantalla lo llena y nace vacío (`seed.ts:28`); las fechas que ellas editan para los recordatorios viven solo en cada teléfono (`product/app/src/platform/specialDates.ts`, `localStorage`), y el Worker no las ve. Por eso la temporada usa un **calendario fijo de las fechas florales de México en `product/shared`** (`floral-calendar.ts`), el mismo que hoy trae de fábrica la app (`DEFAULT_SPECIAL_DATES`, `product/app/src/specialDates/dates.ts:27-35`: San Valentín, Día de la Mujer, Flores Amarillas, Día de las Madres, Graduaciones, Día de Muertos y Navidad). La app pasa a importar esa lista para sus valores de fábrica, pero los recordatorios siguen siendo independientes: lo que una florista edite en su teléfono no cambia la temporada de la página. Cambiar el calendario requiere una versión nueva.
- **Ventana.** Se propone, para que MACA la confirme, que cada fecha abra temporada desde 7 días antes hasta el mismo día, en hora de Ciudad de México. La temporada vigente es la **unión** de todas las ventanas: si dos ventanas se tocan o se enciman, no queda ningún día normal entre ellas. Se revisan las ocurrencias del año en curso y del siguiente, para que una ventana que cruza el 1 de enero no se pierda. Vigente, se publica el precio con precios de temporada (`recipeLines(..., true)`); el cron detecta solo cuándo empieza y cuándo termina.
- **Cálculo inseguro, sin precio.** Ese ramo sale sin precio si falta un insumo, la cuenta se desborda, no hay factor base, el resultado es 0 o negativo, o, en temporada, una flor o surtido de la receta no tiene precio de temporada (`recipeLines` caería al precio normal, `catalog.ts:95`, y publicaría de menos). Los demás ramos siguen.
- **Envío.** No se suma. Junto a la cifra, en la tarjeta y en el detalle: «El envío va aparte». Las zonas y sus costos ya viven en «Zamora y Jacona».
- **WhatsApp.** El mensaje sigue igual, sin precio (`app.js`, «Hola, me interesa el ramo …»). Una prueba falla si el mensaje lleva `$` o una cifra.
- **Formato.** `$` y miles con coma, igual que `formatMoney` sin centavos.

## A qué ramo de la landing se liga

Cada `model` guarda `landingSlug`, el `id` del ramo en `ramos.json`. **Nunca se liga solo por nombre.** La primera vez que se enciende el interruptor, la app abre una hoja con los ramos de la página (lee el `ramos.json` público) y la florista o Ignacio confirma cuál es, una sola vez. La hoja puede poner primero el de nombre parecido, pero no lo elige: sin confirmación no hay `landingSlug` y el interruptor no se queda encendido. Sin conexión no se puede confirmar y lo dice: «Necesitas internet para ver tu página».

El Worker solo publica ramos con `landingSlug` confirmado y `landingPrice` encendido; nunca deduce el enlace. «Gerbera corazón» tiene `id` `gerbera-corazn` en la base: por eso el `id` no se calcula del nombre.

## Qué pasa cuando algo falta

| Caso | La landing |
|---|---|
| Interruptor apagado (como sale de fábrica), ramo borrado o `active: false` | Sin precio en el siguiente recálculo; la tarjeta queda como hoy. |
| Cálculo inseguro (ver arriba) | Sin precio para ese ramo. La ficha muestra por qué junto al interruptor. |
| `landingSlug` que ya no está en `ramos.json`, o ramo con `"habilitado": false` | La landing lo ignora. |
| Dos ramos del catálogo ligados al mismo ramo de la página | La app no deja confirmar el segundo: «Lyla ya está ligado a Lyla grande». |
| El KV no responde, la función falla, la lista no es de producción o su `comprobado` tiene más de 3 días | Sin precios en ningún ramo. La landing nunca muestra un precio que no pueda fechar. |

## Qué tan pronto se ve

No es «al instante» y la app no lo promete. La cifra nueva aparece **a más tardar unos 7 minutos después de que el cambio llega al servidor**, para quien abre o recarga la página:

| Tramo | Máximo |
|---|---|
| El teléfono sube el cambio | Lo que tarde su sincronización; sin conexión, hasta que la recupere. |
| El cron ve la marca pendiente y recalcula | 5 min (corre cada 5 min). |
| KV propaga la lista nueva | 60 s. |
| La función de Pages guarda la respuesta | 60 s (el navegador no la guarda: `app.js` pide con `cache: 'no-store'`). |

Una página ya abierta vuelve a pedir la lista al regresar a la pestaña después de 5 minutos. Sockets o sondeo continuo costarían peticiones del plan gratuito para un precio que cambia unas veces por semana. La vista previa de P-16 dice «Se ve en tu página en unos minutos», no «ya». En «Fijos», las cifras no cambian hasta pulsar «Actualizar precios», que se ve en unos 2 minutos.

## Modos, «Actualizar precios» y precios fijos

Idea de Ignacio del 11 de diciembre de 2026, 07:37 UTC, pasada por Orquestador:

> «También podría haber una subopcion o toggle en lo de mostrar precios reales de la landing, si está activado puede aparecer un toggle/nueva opción que te diga "mostrar precios en tiempo real, mostrar los últimos guardados y alguna opción en algún lugar que diga "actualizar precios" o algo así, también contemplando tal ve más variables como precios fijos por ellas en la landing, etc»

### Decisión

Se diseña completo y se entrega en dos partes (Orquestador, #274):

- **Entrega 1:** interruptor por ramo (P-16 A), modo de la tienda, «Actualizar precios», temporada automática del calendario floral y L-04 A.
- **Entrega 2, sin fecha:** precio fijo por ramo y «Ocultar precios» en temporada.

| Variable | Dónde vive | Valores | De fábrica | Entrega |
|---|---|---|---|---|
| Modo de la página | `setting.landingPriceMode` | `vivo`: «Al día, cambian solos» · `guardado`: «Fijos hasta que actualice» | `vivo`, lo que pidió Ignacio primero | 1 |
| «Actualizar precios» | Botón de P-17, solo en «Fijos» | Publica lo de hoy y lo congela | — | 1 |
| Precio fijo de un ramo | `model.landingFixedCents`, en pesos enteros | Si existe, gana al cálculo en los dos modos | Vacío | 2 |
| Temporada | `setting.landingSeason` | `temporada`: publica el precio de temporada · `ocultar`: sin precios en la ventana | `temporada`; en la entrega 1 no hay campo y siempre es `temporada` | 2 |

Campos opcionales nuevos, sin migración SQL (viven en `records.fields`). El modo y la temporada son de la tienda, no de cada ramo: con un modo por ramo la florista no sabría qué ramos se mueven solos.

### Cómo funciona cada modo

- **Al día (`vivo`).** Lo de arriba: el cron recalcula cuando cambia el catálogo; unos 7 minutos. No hay botón: no hace falta.
- **Fijos hasta que actualice (`guardado`).** Las cifras publicadas se quedan como están, aunque cambien insumos, recetas o factores, hasta que alguien pulse «Actualizar precios». A los 30 días, P-17 y la vista previa de P-16 dicen «Tus precios de la página son del 3 de diciembre», sin tocar la página.
- **Pasar de «Al día» a «Fijos».** Se quedan exactamente los precios que la página muestra en ese momento, y P-17 lo dice antes de confirmar: «Se quedan los precios que tu página muestra ahora, del 3 dic a las 10:15. Un cambio que todavía no se ve en la página tampoco entra hasta que pulses Actualizar precios». El cambio de modo usa la vuelta atrás de P-07.
- **Pasar de «Fijos» a «Al día».** El siguiente cron recalcula todo (unos 7 minutos) y se borra el congelado.
- **Ramo nuevo en «Fijos».** Un ramo que se enciende (o se liga a otro ramo de la página) todavía no tiene precio congelado: entra con su precio de ese momento, calculado por el cron, y desde ahí queda fijo. La vista previa de P-16 lo avisa al encenderlo: «Tu página está en Fijos: este ramo entra con su precio de hoy, Desde $850, y se queda así hasta que actualices».
- **Apagar siempre se aplica solo,** en los dos modos: un ramo apagado, borrado o desactivado sale de la lista en unos 7 minutos, y `LANDING_PRICES=off` también. No espera a «Actualizar precios».
- **Temporada en «Fijos».** La temporada no mueve las cifras congeladas, porque «Fijos» es decisión de ellas. Cuando empieza una ventana, P-17 y la vista previa de P-16 avisan: «Empezó la temporada de San Valentín; tus precios de la página siguen fijos». Al pulsar «Actualizar precios» dentro de la ventana, se congelan los de temporada.
- **Regla de los 3 días en «Fijos».** Se mide desde `comprobado`, la última comprobación correcta, igual que en «Al día». El cron la renueva cada 12 h mientras el servidor esté bien, aunque las cifras no cambien. Si el servidor falla más de 3 días, la landing deja de mostrar precios, pero **no borra el congelado**: cuando la comprobación vuelve, regresan las mismas cifras sin pulsar nada.
- **Las cifras congeladas** viven en la tabla `meta` de D1 (`landing_snapshot`: solo `slug → desde` y su fecha), que no se sincroniza a los teléfonos ni se publica tal cual: la lista pública se arma de ese congelado menos los ramos apagados.

### «Actualizar precios»

- Solo aparece en «Fijos». El botón no calcula en el teléfono (eso traería de vuelta los precios viejos de la variante 2). La app primero termina de subir lo pendiente y después llama a una ruta nueva con credencial de dispositivo, `POST /api/v1/landing/actualizar`, que recalcula en el servidor en su propia petición, guarda el congelado nuevo y escribe el KV.
- No es la sincronización: si la ruta falla, la sincronización sigue igual y la app dice «No se pudo actualizar; tu página no cambió».
- Se ve en unos 2 minutos (60 s de KV y 60 s de la función). La app dice «Se ve en tu página en unos 2 minutos», no «ya».
- Sin conexión o con cambios sin subir, el botón no se puede pulsar y lo dice. Una vez por minuto como máximo, además del límite general (`index.ts`, `RATE_LIMITER`).
- Cualquier teléfono con permiso puede pulsarlo, igual que cualquiera puede cambiar un precio hoy.

### Precio fijo por ramo (entrega 2)

- En la hoja del ramo de la página (P-16), un campo opcional «Precio en mi página», en pesos enteros. Se publica tal cual, sin redondeo y con «Desde».
- Gana al cálculo y no se vuelve inseguro: no depende de insumos ni de temporada. Si es menor que el precio de venta base de la ficha, la app avisa: «Es menor que el precio de la ficha ($850)». No impide guardarlo.
- En temporada, el precio fijo también gana; la vista previa lo recuerda: «En temporada se sigue viendo tu precio fijo».
- En la lista pública no se distingue de un precio calculado: sigue siendo solo `desde`.

### Otras variables que pesé

- **Redondeo elegible en la app:** no. Es una decisión única de MACA (pregunta 2); no hace falta un control.
- **Quitar el «Desde»:** no. Sin «desde», la cifra se lee como promesa y la cotización por WhatsApp manda.
- **Mostrar tamaños o el envío:** no. Siguen fuera, como en #274.
- **Ocultar precios en temporada:** sí, en la entrega 2, como `landingSeason: ocultar`; responde la pregunta 3.

## Variantes

### Variante 1 (aceptada en #274): el Worker recalcula aparte

```
App (ficha) ──push model/material/setting──▶ Worker /api/v1/sync
                                             └─ aplica las operaciones (sin cambios: nada nuevo en el push)
Cron */5 ─▶ ¿pendiente? = MAX(seq) de model/material/setting  >  seqPublicado (metadatos de la llave KV)
            o cambió la temporada, o `comprobado` tiene más de 12 h
            (en modo `guardado`: quita apagados, da precio a los recién encendidos y renueva `comprobado`)
App ─POST /api/v1/landing/actualizar (credencial, solo en «Fijos»)─▶ Worker: el mismo recálculo, en su propia petición
            └─ sí: 3 SELECT (setting, models, materials) → publicBasePrice → lista
                   → escribe KV LANDING_PUBLIC solo si cambió el contenido o hay que renovar `comprobado`
Landing ─GET /precios.json─▶ Función de Pages ─lee una llave─▶ KV LANDING_PUBLIC (solo el de producción)
```

- **La sincronización no se entera.** El push no escribe ni lee nada nuevo. La marca pendiente no se guarda: es la diferencia entre el último `seq` del catálogo en D1 y el `seqPublicado` de la lista. Si el recálculo falla, lanza una excepción o D1 no responde, el cron lo registra y lo reintenta a los 5 minutos; ninguna petición de sincronización espera ni falla por eso.
- **Presupuesto.** El cron es su propia invocación, con su propio presupuesto de 50 sentencias (`db-budget.ts:6`): una para ver si hay pendiente y tres para recalcular. Cron nuevo `*/5 * * * *` junto al diario (`wrangler.app.jsonc:49`); `scheduled` (`index.ts:17-19`) despacha por `controller.cron` y el respaldo diario no cambia.
- **Escrituras KV.** Solo cuando la lista cambia o `comprobado` tiene más de 12 h: una carga de Excel en varios lotes escribe pocas veces, lejos de las 1,000 escrituras diarias del plan gratuito.
- **Frescura.** `comprobado` es la última vez que el cron confirmó que la lista coincide con el catálogo; solo avanza cuando el recálculo termina bien. La landing deja de mostrar precios si `comprobado` tiene más de 3 días, sin importar cuándo cambió un precio.
- **Sin ruta pública en el Worker.** La función de Pages lee el KV con su propio enlace, así que el Worker no abre ninguna ruta sin credencial y el CSP de la landing no cambia (`connect-src 'self'`, `landing/_headers:28`).

### Variante 2: el teléfono publica

El teléfono que guarda un ramo, un insumo o los precios arma la lista y la manda en `setting`. Ahorra el cron, pero publica lo que sabe ese teléfono: uno que estuvo días sin conexión publica precios viejos, y dos que guardan a la vez se pisan la lista. Descartada en #274.

## Entornos

- Un namespace KV por entorno: `LANDING_PUBLIC` del Worker de QA apunta al de QA, y el de producción al de producción. La variable `ENTORNO` de cada Worker (`qa` o `produccion`) va en la lista.
- El proyecto de Pages `maca-floreria` enlaza **solo** el namespace de producción en su entorno de producción; las vistas previas de Pages no enlazan ninguno.
- La función y `app.js` descartan una lista cuyo `entorno` no sea `produccion`. Así, aunque alguien enlace mal el KV, la landing pública no muestra precios de QA.

## Interfaz (P-16, P-17 y L-04)

**P-16, ficha del ramo.**

- **A (elegida en #274).** Bajo el precio de venta base, una fila «En mi página» con el `Toggle` de la casa (el de Ajustes), apagado de fábrica. Al encenderlo por primera vez, la hoja de confirmación del ramo de la página. Encendido, la vista previa en `small`: «Desde $850 · Lyla ›» y «Se ve en tu página en unos minutos» (en «Fijos»: «Fijo desde el 3 dic», con el aviso de ramo nuevo al encenderlo). El nombre abre la hoja para cambiar de ramo y, en la entrega 2, escribir el precio fijo.
- **B.** Un apartado «Mi página» en Catálogo con la lista de ramos ligados y un solo interruptor. Aleja la acción del precio que publica.

**P-17, Ajustes · Precios y descuentos (P-07).** Solo aparece cuando al menos un ramo tiene «En mi página» encendido.

- **A (por delegación).** Un grupo «Mi página» dentro de Precios y descuentos: dos opciones de radio, «Al día, cambian solos» y «Fijos hasta que actualice». Solo en «Fijos», debajo, el botón «Actualizar precios» y «Precios fijos desde: 3 dic, 10:15». En la entrega 2 se suman las dos opciones de temporada, «Mostrar precio de temporada» y «Ocultar precios».
- **B.** Todo en la hoja del ramo de P-16. Pondría una decisión de toda la tienda dentro de un ramo, y la florista no sabría si afecta a uno o a todos.
- **C.** Una fila propia «Mi página» en la raíz de Ajustes que abre su pantalla, con el modo, el botón y la lista de ramos encendidos. Da espacio y se encuentra sola, pero abre un destino nuevo para uno o dos controles, contra el comentario de Ignacio en #118 («sin menú nuevo»), y separa el modo de los demás precios de la tienda.
- **Por qué A.** A gana a C porque el modo es una regla de precios y vive con las otras (P-07), con su misma vuelta atrás; C solo convendría si «Mi página» crece con fotos y textos, que es el resto de #118. Si eso pasa, A se mueve a C sin cambiar el modelo de datos.

**L-04, landing.**

- **A (por delegación).** «Desde $850» bajo el nombre en la tarjeta, en la serif de las cifras, y junto a ella «El envío va aparte»; en el detalle, lo mismo sobre el botón de WhatsApp.
- **B.** Solo en el detalle. La clienta tiene que abrir ramo por ramo para comparar.

### Revisión visual

Sobre los bocetos en texto. Las capturas a 360 × 800 con datos ficticios y la crítica externa las hace Orquestador (#274).

| Revisión visual | P-16 | P-17 | L-04 |
|---|---|---|---|
| ¿Huecos muertos o acciones lejos? | A pone el interruptor bajo el precio que publica. | A junta el modo con los demás precios de la tienda; B lo esconde en un ramo y C lo aleja a una pantalla nueva. El botón solo existe en «Fijos». | A deja la cifra y el envío bajo el nombre, sin abrir el detalle. |
| ¿Patrón fuera de su alcance? | El `Toggle` hoy cambia una preferencia en Ajustes; aquí cambia un dato público. Lo revisa la crítica externa. | El radio y la vuelta atrás son los de P-07; un botón que publica es nuevo en Ajustes y lo revisa la crítica externa. | Ninguno: texto en la tarjeta existente. |
| ¿Algún símbolo con dos sentidos? | No: sin dorado ni ícono nuevo. | No. | No. |
| ¿Misma familia que Clientes y Precios y descuentos? | A reutiliza la fila de tamaños de la ficha. | Vive dentro de Precios y descuentos. | La cifra usa la serif de las cifras de la landing. |
| Elegido por delegación | P-16 A: Orquestador, #274. | P-17 A: Claude nube, con la idea de Ignacio del 11 dic; Ignacio u Orquestador pueden cambiarla en la galería. | L-04 A: Claude nube, con el texto que fijó Orquestador en #274; Ignacio u Orquestador pueden cambiarla en la galería. |

## Privacidad

Lista cerrada. La función y el Worker solo aceptan, y la prueba de esquema solo deja pasar, exactamente estos campos:

```json
{
  "version": 1,
  "entorno": "produccion",
  "generado": "2026-12-11T09:00:00Z",
  "comprobado": "2026-12-11T09:00:00Z",
  "ramos": { "lyla": { "desde": 85000 } }
}
```

- Cada ramo es un `slug` de `ramos.json` con un solo campo, `desde`, en centavos ya redondeados o el precio fijo tal cual. La lista no dice el modo ni si la cifra es fija o calculada.
- **Prueba de esquema:** falla si aparece cualquier llave distinta, en la raíz o en un ramo.
- **Prueba centinela,** como la de CA-NOT-01 (E-015): pone valores de control en costos, factores y sus multiplicadores, receta, insumos, tamaños, ids internos de `model`, `material` y `setting`, notas y `createdBy`, y falla si alguno aparece en el JSON que sale del Worker o de la función.
- KV propio (`LANDING_PUBLIC`): la función de Pages no recibe el namespace `KV`, que guarda fotos y respaldos.
- El congelado del modo `guardado` vive en `meta` de D1, no en el KV público, y no lleva más que `slug → desde`.
- La ruta `POST /api/v1/landing/actualizar` exige credencial de dispositivo y no devuelve la lista ni cifras: solo si se publicó. Pruebas de autorización: sin credencial, con credencial revocada y por encima del límite.
- El redondeo a la decena impide sacar el costo exacto del precio.

## Cómo se apaga

1. **Un ramo:** su interruptor. Desaparece de la landing a más tardar unos 7 minutos después de que el apagado llega al servidor, caché incluida.
2. **Todos, por MACA:** apagar cada ramo, con el mismo tiempo, o, desde la entrega 2, elegir «Ocultar precios» en temporada. Si lo piden, se agrega después un interruptor general en Ajustes.
   Apagar se aplica solo en los dos modos; no espera a «Actualizar precios».
3. **Todos, por Ignacio, sin publicar la app:** variable `LANDING_PRICES=off` del Worker: el siguiente cron escribe la lista sin ramos (máximo unos 7 minutos). Más rápido: borrar la llave del KV; en unos 2 minutos (60 s de KV y 60 s de la función) la landing queda sin precios.
4. **La landing:** quitar `landing/functions/precios.json.js` o su enlace al KV; `app.js` trata cualquier error como «sin precios».
5. **Rollback:** revertir el PR, quitar el cron `*/5` y la ruta de actualizar. `landingSlug`, `landingPrice`, `landingFixedCents`, `landingPriceMode` y `landingSeason` quedan como campos opcionales que nadie lee; la llave `landing_snapshot` de `meta` se puede borrar.

## Preguntas para MACA

1. ¿Quieren mostrar precios en la página? `ramos.json` hoy promete lo contrario. Sin su sí, el interruptor no se programa.
2. ¿Redondeo a la decena ($850) o a $50?
3. Temporada: ¿son estas las fechas en que suben las flores (las 7 de fábrica de la app), y cuántos días antes suben? Se propone 7. ¿Prefieren mostrar el precio de temporada u ocultar los precios esos días?
4. ¿Quieren escribir precios fijos para algunos ramos, o basta con el cálculo?

## Riesgos

- Una clienta reclama un precio viejo: «desde», redondeo hacia arriba, «El envío va aparte», el mensaje de WhatsApp sin cifra; la cotización por WhatsApp manda.
- Si el cron falla días seguidos, la lista puede quedar vieja hasta 3 días; después la landing la oculta. El cron registra cada falla en los registros del Worker.
- Un insumo con precio mal capturado baja el precio público: se ve en la vista previa de P-16 junto al interruptor.
- Un precio fijo olvidado queda bajo cuando suben los insumos: aviso en la ficha si es menor que el precio de venta base.
- En `guardado`, la florista puede creer que la página ya cambió: la vista previa dice la fecha de la última actualización.
- KV compartido entre Worker y Pages exige la misma cuenta de Cloudflare (#234).
- El calendario floral está en el código: si MACA agrega o quita una fecha, hace falta una versión nueva del Worker y de la app.

## Dependencias

- #222 en `main` antes de programar; #256 y #268 fusionados (#274).
- Sí de MACA a publicar precios, redondeo y ventana de temporada.
- #234 (cuentas de MACA) para el KV compartido y los dos namespaces.

## Evidencia local

| Comprobación | Resultado |
|---|---|
| `npm run openspec:validate` | PASS: 20 de 20, el cambio incluido (estricto), sobre `465f043`. |
| `npm run project-os:check` | PASS, sin líneas FAIL. |
| `npm run residency:state:check` | PASS: revisión de residencia con issue 274 y elección registrada; fuentes privadas sin archivos rastreados. |
| `npm run sdd:ready:propose -- --issue 274` | SKIP: necesita GraphQL de GitHub, bloqueado en esta sesión. SKIP no es PASS: se corre en la PC de Ignacio. |
| Capturas, crítica externa, revisión adversarial | Las hace Orquestador antes de programar. |
