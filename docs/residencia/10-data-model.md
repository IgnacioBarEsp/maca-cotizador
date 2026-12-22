# Modelo y diccionario de datos del producto

- **Estado:** vigente desde el 13 de noviembre de 2026 (#32, change `define-product-data-model`). Cada change de producto puede ampliarlo con su propia delta; el diccionario no se edita sin change.
- **Base:** [requisitos](02-requirements.md), [decisiones](03-decisions.md) D-012 a D-044, [historias de usuario](ux/04-historias-de-usuario.md), [E-007](evidence/E-007-maca-process-reconciliation.md) y el protocolo de sincronización v1 del [ADR-001](08-architecture-decision.md) (sección 5.2, D-035).
- **Privacidad:** todos los ejemplos son ficticios. No hay precios, recetas, clientes ni contactos de MACA.
- **Criterios de aceptación:** [11-acceptance-criteria](11-acceptance-criteria.md).

## 1. Cómo se guardan los datos

- **En el servidor:** cada registro vive en la tabla genérica `records` introducida en el spike v1 (entidad, id, revisión, último `opId`, quién lo cambió, `seq` y campos en JSON). El Worker valida el **registro resultante** de cada operación contra este diccionario y rechaza con `invalid` lo que no cumple. La sección 8 documenta el sobre v3 de #121.
- **En el dispositivo:** la misma forma de registro, en SQLCipher (móvil) o en IndexedDB cifrado (web). El dispositivo valida con las mismas reglas antes de escribir en su outbox, así que una operación inválida no sale del dispositivo.
- **Qué valida cada lado:** el servidor valida forma, tipos, tamaños, enumeraciones, campos inmutables y las unicidades de las tablas auxiliares. Solo lee los registros que nombra la operación (el pedido de un pago, el pago que revierte una reversa, la cotización que se convierte y la otra ficha de una fusión), dentro del presupuesto de 12 sentencias de D1 por operación (D-035). Las referencias dentro de listas JSON (por ejemplo, el `materialId` de una línea) no las valida el servidor, sino el dispositivo.
- **Tablas auxiliares del servidor** (no se sincronizan como registros): `devices`, `allowlist`, `folios`, `order_quote`, `payment_reversal`, `client_alias`, `applied_ops`, `change_log` y `meta`. Garantizan unicidad e idempotencia aun con dos dispositivos sin conexión.
- **Imágenes:** binarios comprimidos en Workers KV, con una llave que genera el Worker al subir la imagen (`img/<uuid>`) y que se sirve con URL firmadas de 10 minutos (ADR-001, sección 5.1). El registro solo guarda la llave.

## 2. Tipos y convenciones (D-044)

| Tipo | Representación | Ejemplo ficticio |
|---|---|---|
| Identificador | UUID v4 generado en el dispositivo | `9f1c…` |
| Dinero | Entero en centavos de peso mexicano. Nunca flotantes | `12500` = $125.00 |
| Cantidad | Texto decimal con hasta 3 decimales | `"0.5"`, `"12"` |
| Factor | Texto decimal con hasta 4 decimales | `"2.6"` |
| Fecha local | `AAAA-MM-DD`, en la zona horaria `America/Mexico_City` | `"2026-12-12"` |
| Hora local | `HH:MM`, en la misma zona | `"11:30"` |
| Instante | ISO 8601 en UTC | `"2026-12-12T17:05:00Z"` |
| Usuaria | `uid` de la cuenta en la lista permitida (Mayra o Stephanie); el dispositivo lo conoce desde el vínculo | — |
| Texto corto | Hasta 120 caracteres | — |
| Nota | Hasta 500 caracteres | — |
| Lista o estructura | JSON en un solo campo, validado por esquema; hasta 16 KB por campo y 60 elementos por lista | `[{"materialId": "…"}]` |
| Enumeración | Texto de una lista cerrada | `"envio"` |

**Tamaño de un registro:** hasta 32 KB en total. El peor caso previsto, una receta o cotización de 60 líneas, ocupa unos 12 KB.

**Cálculo exacto.** El costo y los precios de referencia se calculan con aritmética racional exacta (numerador y denominador enteros), así que una división como 1/3 no pierde precisión. Solo se redondea a centavos, al medio hacia arriba, el costo total y cada precio de referencia. Es la regla que mejor reproduce una hoja que no redondea (H3); si alguno de los cinco casos de validación (D-030) no coincide al centavo, la regla se corrige en el change del cotizador.

**Auditoría (D-014).** Todo registro guarda `createdBy` (la usuaria que lo creó) y `createdAt`. El protocolo guarda además, por registro, el dispositivo del último cambio; `change_log` guarda quién cambió qué y cuándo, sin contenido.

## 3. Clases de sincronización

| Clase | Entidades | Qué pasa con dos cambios sobre el mismo registro |
|---|---|---|
| Información editable, fusión por campo | Reglas de `setting`, `material`, `model`, `client` | Cada campo conserva el último cambio que el servidor acepta. Las listas en JSON (receta, variantes) se tratan como un solo campo |
| Protegida por revisión | `quote`, `order` y el par de precios de `setting/global` | El cambio parte de la revisión que vio el dispositivo o encadena una operación propia aceptada. Una revisión desactualizada queda como conflicto recuperable |
| Solo anexión | `payment` | Nunca se edita ni se borra. Un error se corrige con un pago de reversa, y el servidor impide revertir dos veces el mismo pago |

En las entidades que se pueden borrar (`material`, `model`, `client`, `quote` y `order`) el borrado gana (tombstone) y ninguna fusión lo revive. `setting` no se crea ni se borra desde un dispositivo: solo admite `update`, y `payment` solo `append`.

**Campos inmutables después de crear:** `createdBy` y `createdAt` de todas las entidades, `order.quoteId`, `order.folio`, `order.origin`, `quote.entry` y todos los de `payment`.

## 4. Entidades

En cada tabla: **Ob.** = obligatorio; **PD** = dato personal que se anonimiza o borra (sección 6). Un campo personal obligatorio deja de serlo cuando el registro tiene `anonymizedAt`. Todas las entidades tienen además `createdBy` y `createdAt` (sección 2), que no se repiten en las tablas.

### 4.1 `setting` — ajustes (un solo registro, id `global`)

El servidor lo siembra en una migración (`0003_seed_setting.sql`), con `createdBy` igual a `sistema`, para que dos dispositivos no lo creen a la vez. Se precarga con las publicaciones de MACA (H6) y lo editan las dos usuarias (D-018, D-027).

| Campo | Tipo | Ob. | Regla |
|---|---|---|---|
| `factors` | Lista JSON de precios | Sí | 1–10, IDs únicos y una sola base. El guardado de precios envía la lista completa con `pricingMode` |
| `pricingMode` | `percentage` o `independent` | En toda escritura de precios | Sin el campo, la forma antigua carga como `percentage`. Un patch de vigencia o anticipo conserva el par |
| `depositPercent` | Entero 0–100 | Sí | Precarga 50 |
| `quoteValidDays` | Entero 1–60 | No | Cuando falta, la vigencia es de 3 días locales desde el envío ([diseño del cotizador](../../openspec/changes/archive/2026-11-28-build-quoter/design.md#decisions)) |
| `leadTimeHours` | Entero ≥ 0 | Sí | Precarga 48 |
| `shifts` | Lista `[{id, label, start, end, weekdays}]` | Sí | Precarga los dos turnos de envío y la regla de los lunes de "¿Cómo comprar?" |
| `noDeliveryWeekdays` | Lista de días | No | Precarga domingo |
| `noDeliveryDates` | Lista de fechas locales | No | Días festivos sin entrega |
| `specialDates` | Lista `[{date, label}]` | No | Fechas especiales en que sí se entrega, aunque caigan en un día sin entrega |
| `shiftChangeCutoff` | Hora local | No | Hora del día previo después de la cual el turno ya no cambia. Precarga 20:00 (supuesto; H6 dice "la noche previa") |
| `cancelWindowHours` | Entero ≥ 0 | Sí | Precarga 48 |
| `settleBeforeShipping` | Booleano | Sí | Precarga verdadero |
| `zones` | Lista `[{id, name, suggestedCents}]` | No | Opcional; el costo de envío se escribe en cada pedido (D-027) |
| `retentionClientMonths` | Entero ≥ 1 | Sí | Propuesta 24 (D-029), pendiente de confirmar por MACA |
| `retentionRecipientDays` | Entero ≥ 1 | Sí | Propuesta 30 (D-029), pendiente de confirmar por MACA |
| `retentionOpenQuoteDays` | Entero ≥ 1 | Sí | Propuesta 90 (D-044), pendiente de confirmar por MACA: días tras los cuales una cotización enviada sin respuesta, o un borrador, pierde sus imágenes |

Campos de precios compartidos entre teléfonos:

| Campo | Tipo | Ob. | PD | Validación y uso |
|---|---|---|---|---|
| `pricingMode` | Enumeración | Al escribir precios | No | `percentage` calcula desde el completo. `independent` usa los factores propios |
| `factors[].id` | Texto | Sí | No | 1–64 caracteres de ID, único en la lista |
| `factors[].label` | Texto | Sí | No | Nombre libre de 1–120 caracteres |
| `factors[].multiplier` | Decimal positivo como texto | Sí | No | Hasta 9 dígitos enteros y 4 decimales. Factor propio y base compartida para el principal |
| `factors[].isBase` | Booleano | Sí | No | Exactamente un verdadero |
| `factors[].percent` | Decimal positivo como texto | Con modo explícito | No | Puntos porcentuales, hasta 15 dígitos enteros y 16 decimales. El factor derivado debe quedar en el rango de `multiplier` |
| `factors[].isPromo` | Booleano | Con modo explícito | No | Marca interna. Inicializa en falso y se conserva en ambos modos |

La forma antigua de cuatro campos se normaliza al leer y se materializa al guardar precios. La base inicial recibe 100. Para los demás se toma una etiqueta porcentual válida o `100 × multiplier ÷ base`, redondeado a 16 decimales. La precarga ×2.6, ×1.8 y ×1.75 inicializa 100/80/75. El modo actualizado cuantiza `base × percent ÷ 100` a cuatro decimales, medio hacia arriba. El cálculo monetario mantiene su redondeo final al centavo.

### 4.2 `material` — flores, insumos y adicionales

| Campo | Tipo | Ob. | Regla |
|---|---|---|---|
| `seedDigest` | 64 caracteres hexadecimales en minúscula | No | Huella original inmutable de la [carga por origen](evidence/E-177-carga-recuperable.md). La fuente y los comprobantes se conservan fuera de la app. |
| `name` | Texto corto | Sí | Un nombre repetido entre los activos (sin distinguir mayúsculas ni acentos) se advierte; no se bloquea, porque sin conexión no se puede garantizar la unicidad |
| `kind` | `flor`, `surtido`, `follaje`, `insumo`, `adicional` | Sí | `follaje` incluye eucalipto (H4) |
| `synonyms` | Lista de textos | No | Variantes de escritura para la búsqueda (H4) |
| `recipeUnit` | `tallo`, `pieza`, `varita`, `manojo`, `pliego`, `cuadro`, `metro`, `paquete` | Sí | Cómo se cuenta en una receta |
| `packagePriceCents` | Dinero ≥ 0 | Sí | Precio de compra de un paquete, o de una unidad si `unitsPerPackage` es 1 |
| `unitsPerPackage` | Entero ≥ 1 | Sí | Unidades de receta que trae un paquete (10 tallos, 25 metros); 1 si se compra suelto |
| `seasonPriceCents` | Dinero ≥ 0 | No | Precio de temporada del paquete, opcional (D-027); la usuaria decide en cada cotización si lo usa |
| `applyFactor` | Booleano | Sí | Falso para un adicional que se cobra a su propio precio (D-027). Verdadero por omisión |
| `active` | Booleano | Sí | Un material inactivo no se ofrece en recetas nuevas, pero sigue en las existentes |
| `notes` | Nota | No | — |

- **Precio unitario** = precio del paquete ÷ `unitsPerPackage` (se divide; H3 registra una fila de la hoja que multiplicaba).
- **Borrado:** un material que usa alguna receta de modelo solo se puede desactivar. El dispositivo ofrece borrarlo únicamente si ninguna receta lo usa; las cotizaciones y pedidos conservan su snapshot.

### 4.3 `model` — modelos del catálogo con su receta

| Campo | Tipo | Ob. | Regla |
|---|---|---|---|
| `seedDigest` | 64 caracteres hexadecimales en minúscula | No | Huella original inmutable de la [carga por origen](evidence/E-177-carga-recuperable.md). La fuente y los comprobantes se conservan fuera de la app. |
| `name` | Texto corto | Sí | Un nombre repetido entre los activos se advierte, como en `material` |
| `description` | Nota | No | Texto que puede salir en lo compartido |
| `technique` | Texto corto | No | Técnica (H4) |
| `wrapping` | Texto corto | No | Empapelado (H4) |
| `prepMinutes` | Entero ≥ 0 | No | Tiempo de armado, opcional (H4) |
| `photoKey` | Llave de imagen | No | Foto del catálogo. Si viene de una imagen de referencia de un cliente, se copia a una llave nueva y no se purga con la retención (ADR-001, sección 5.1) |
| `recipe` | Lista de líneas de receta | Sí | Entre 1 y 60 líneas |
| `variants` | Lista `[{id, label, multiplier}]` | No | Por ejemplo, "jumbo" ×2 sobre todas las cantidades (H4) |
| `active` | Booleano | Sí | — |

**Línea de receta:** `{materialId, measure, qty, alternatives, note}`.
- `measure` es `unidad` (unidades de receta del material) o `paquete` (fracción de paquete, H2); `qty` es una cantidad > 0.
- `alternatives` es una lista de `materialId` que pueden sustituirlo; `note` registra, por ejemplo, la nota de color.
- **Costo de la línea** = `qty` × precio unitario si `measure` es `unidad`, o `qty` × precio del paquete si es `paquete`.

**Último precio cobrado:** se deriva de la cotización aceptada más reciente de ese modelo **y tamaño** (variante), porque cada tamaño tiene su precio (D-012, #48); no se guarda.

### 4.4 `client` — ficha mínima de cliente (D-013)

| Campo | Tipo | Ob. | PD | Regla |
|---|---|---|---|---|
| `name` | Texto corto | Sí | Sí | — |
| `phone` | Texto en formato E.164 | No | Sí | Se normaliza al capturar: un número de 10 dígitos recibe `+52`. Dos fichas coinciden solo si su E.164 completo es igual |
| `channel` | `whatsapp`, `instagram`, `facebook`, `visita`, `plataforma`, `otro` | Sí | No | Canal de contacto (H5, H7) |
| `notes` | Nota breve | No | Sí | Sin datos de salud ni datos sensibles |
| `mergedInto` | Id de `client` | No | No | Lo pone el servidor en la ficha absorbida por una fusión. No es dato personal |
| `anonymizedAt` | Instante | No | No | Lo pone el proceso de retención |

- **Fusión por teléfono:** si dos fichas comparten `phone`, el dispositivo propone fusionarlas y la usuaria acepta o rechaza. La operación `accept_merge` la resuelve el servidor hacia la ficha más antigua, registra el alias en `client_alias` y deja la ficha absorbida como tombstone con `mergedInto`, sin datos personales. Así el dispositivo distingue una fusión de un borrado y arma el historial con las dos fichas.
- **Fusión manual:** sin teléfono, la usuaria elige las dos fichas por nombre y confirma. Es la misma operación con `manual: true`, que el servidor acepta sin comparar teléfonos.
- **No existen:** puntos, cupones, cumpleaños, campañas ni créditos a favor.

### 4.5 `quote` — cotización

| Campo | Tipo | Ob. | PD | Regla |
|---|---|---|---|---|
| `clientId` | Id de `client` | No | No | Obligatorio para enviar, salvo venta de mostrador |
| `entry` | `modelo`, `cero`, `presupuesto`, `mostrador` | Sí | No | Punto de entrada (D-012, D-017); inmutable |
| `modelId`, `variantId` | Ids | No | No | Cuando parte de un modelo |
| `title` | Texto corto | Sí | No | Descripción que ve el cliente |
| `draft117` | JSON de versión 1, hasta 16 KiB | No | Sí | [Borrador protegido](evidence/E-498-borrador-protegido.md) de laboratorio con una o dos opciones completas, sin adjuntos. Solo en borrador de taller aislado, sin compartir imagen. Los [detalles opcionales](evidence/E-508-detalles-cotizar.md) incluyen el encargo interno, el canal y los nombres de opciones a medida. El título sigue siendo neutro. La proyección de la activa omite notas. La anonimización y la copia mensual quitan la extensión. Se rechazan el borrado genérico y la pérdida accidental de opciones. La [retirada explícita](evidence/E-510-guardar-recorrido.md) de una de dos opciones exige indicar su identidad en la revisión correspondiente y conservar la otra. Las altas y las actualizaciones ordinarias rechazan ese marcador. |
| `lines` | Lista de líneas de cotización | Sí | No | Entre 1 y 60 líneas. Snapshot de precios (abajo) |
| `useSeasonPrices` | Booleano | Sí | No | Usa el precio de temporada de los materiales que lo tienen |
| `costCents` | Dinero | Sí | No | Suma de todas las líneas, redondeada al final |
| `references` | Lista `[{factorId, label, multiplier, priceCents, pricingMode?}]` | Sí | No | ID, nombre, factor efectivo y precio por referencia. `pricingMode` admite `percentage` o `independent` solo en la primera referencia. Ausente en cotizaciones históricas significa factores propios |
| `budgetCents` | Dinero | No | No | Presupuesto del cliente, en la entrada por presupuesto |
| `finalPriceCents` | Dinero | No | No | Lo escribe la usuaria; obligatorio para enviar o aceptar |
| `effectiveFactor` | Factor | No | No | Se calcula al fijar el precio final (abajo) |
| `finalReason` | Nota | No | No | Motivo del precio final, opcional también con descuento ([#416](https://github.com/IgnacioBarEsp/maca-cotizador/issues/416)) |
| `status` | `borrador`, `enviada`, `aceptada`, `rechazada`, `cancelada` | Sí | No | Transiciones en la sección 5 |
| `optionGroupId` | UUID | No | No | Agrupa dos o más opciones para el mismo cliente (HU-14) |
| `imageKeys` | Lista de llaves | No | Sí | Hasta 3 imágenes de referencia de 400 KB como máximo cada una, comprimidas (D-022) |
| `shareImage` | Booleano | Sí | No | Falso por omisión: la imagen no sale en lo compartido (D-022) |
| `shareDescription` | Nota | No | No | Descripción pública del ramo al enviar. Se conserva para volver a compartir |
| `shareDepositPercent` | Entero 0–100 | No | No | Anticipo vigente al enviar. Se conserva para volver a compartir |
| `sharePhotoKey` | Llave de imagen | No | No | Foto del ramo del catálogo al enviar, para que al volver a compartir salga la misma. Nunca es una imagen de referencia del cliente (D-022) |
| `manualPriceReferenceCents` | Entero (centavos) | No | No | Precio al 100 % que había cuando la florista escribió su precio final. Vacío mientras el precio final sigue a la referencia; si la referencia cambia después, la app ofrece «Usar $X». Se congela al enviar |
| `sentAt`, `acceptedAt`, `closedAt` | Instantes | No | No | `closedAt` al rechazarse o cancelarse |
| `validUntil` | Fecha local | No | No | Al enviar, fecha local de `sentAt` en Ciudad de México más `quoteValidDays`. La cotización es válida hasta el final de ese día |
| `anonymizedAt` | Instante | No | No | Lo pone el proceso de retención |

**Línea de cotización (snapshot):** hay dos tipos.
- **Material:** `{type: "material", materialId, name, kind, recipeUnit, measure, qty, packagePriceCents, unitsPerPackage, seasonApplied, applyFactor, note}`. Copia la unidad, el precio con el que se cotizó, si se usó el de temporada y la nota de color. Si el catálogo cambia mientras es borrador, el dispositivo compara y avisa (HU-05).
- La línea de material puede guardar `otherPriceCents`. Si la línea usa precio de temporada, ese campo contiene el regular. Si usa el regular, contiene el de temporada o queda vacío si no había uno. Detecta cambios del precio alterno sin incluirlo en el cálculo.
- **Ajuste especial:** `{type: "ajuste", label, amountCents, applyFactor}`. Un monto libre, por ejemplo mano de obra o un extra, con o sin factor (E-007, resolución de las preguntas sin MACA). Falso por omisión.

**Precios de referencia.** Si `C_f` es el costo de las líneas con `applyFactor` y `C_p` el de las demás, cada referencia es `C_f × multiplicador + C_p`, redondeada al centavo.

Las referencias nuevas guardan el modo vigente. El borrador compara el modo y los factores efectivos, y actualiza mediante «Usar los precios de hoy». El precio final manual y su motivo se conservan. La sugerencia automática sigue el nuevo completo. Al enviar se congela toda la lista con su modo.

**Factor efectivo** = `(precio final − C_p) ÷ C_f`, calculado con `C_f` y `C_p` sin redondear, guardado con 4 decimales y mostrado con 2 (al medio hacia arriba).
- Si `C_f` es 0 (por ejemplo, una venta de solo un regalo de otra marca), el factor queda vacío y no se muestra.
- Si el precio final es menor que `C_p`, la hoja de precio muestra la pérdida y ofrece anotar un motivo.
- El motivo es opcional en general (D-012, HU-02) y se elige rápido entre "cliente recurrente", "ramo sencillo", "flor de temporada barata" u "otro" con texto.
- Si el precio final queda por debajo de la referencia más baja, es un descuento. El motivo es opcional y, si se anota, se conserva ([#416](https://github.com/IgnacioBarEsp/maca-cotizador/issues/416), decisión del 15 de diciembre).
- Sin ajustes ni adicionales a su propio precio, el ejemplo de HU-02 da referencias de 260.00, 180.00 y 175.00 para un costo de 100.00, y un factor efectivo de ×2.10 para un precio final de 210.00.

### 4.6 `order` — pedido

| Campo | Tipo | Ob. | PD | Regla |
|---|---|---|---|---|
| `quoteId` | Id de `quote` | Según origen | No | Obligatorio en pedidos propios y de mostrador; vacío en pedidos de plataforma (D-017). Único: una cotización da como máximo un pedido (`order_quote`). Inmutable |
| `folio` | Texto `D<código>-<consecutivo>`, por ejemplo `D3-0142` | Sí | No | Lo asigna el dispositivo con su código de vinculación. El servidor valida el formato y, si el folio ya existe, lo acepta con sufijo (`D3-0142-B`, `-C`…) y pone `folioReview` (D-016, D-035). La búsqueda por folio encuentra también los sufijos. Inmutable |
| `folioReview` | Booleano | No | No | Lo pone el servidor |
| `origin` | `propio`, `plataforma`, `mostrador` | Sí | No | D-017. Inmutable |
| `originRef` | Texto corto | No | No | Número del pedido en la plataforma |
| `clientId` | Id de `client` | No | No | — |
| `modelId`, `variantId` | Ids | No | No | Del modelo, si lo hay |
| `description` | Texto corto | Sí | No | Lo que se entrega |
| `lines` | Lista de líneas de cotización | Sí | No | Entre 1 y 60 líneas. Al convertir, se copian las de la cotización; en un pedido de plataforma se captura su receta (H7). Las usan producción y el resumen de materiales |
| `itemsCents` | Dinero | Sí | No | Precio final de la cotización, o el capturado en pedidos de plataforma |
| `shippingCents` | Dinero ≥ 0 | Sí | No | Se escribe en cada pedido; la zona solo sugiere (D-027) |
| `totalCents` | Dinero | Sí | No | `itemsCents + shippingCents` |
| `modality` | `recoleccion`, `envio` | Sí | No | — |
| `deliveryDate` | Fecha local | Sí | No | — |
| `shiftId` | Id de turno de `setting` | No | No | Obligatorio en envíos |
| `deliveryTime` | Hora local | No | No | Hora acordada de recolección o entrega |
| `zoneId` | Id de zona | No | No | — |
| `address`, `addressRefs` | Nota | No | Sí | `address` es obligatorio en envíos, salvo con `anonymizedAt` |
| `recipientName`, `recipientPhone` | Texto corto | No | Sí | Destinatario |
| `cardMessage` | Nota | No | Sí | Mensaje de la tarjeta |
| `deliveryMedium` | `taxi`, `repartidor`, `propio`, `otro` | No | No | H5 |
| `state` | Ver sección 5 | Sí | No | D-027 |
| `stateHistory` | Lista `[{from, to, at, by, reason}]` | Sí | No | Cada cambio de estado, con motivo cuando es una corrección |
| `pickupByOther` | Booleano | No | No | En recolección, verdadero si recoge otra persona con nombre y folio (H6) |
| `receiverName`, `receiverRelation` | Texto corto | No | Sí | Quién recibió y su parentesco (D-028). En envíos son obligatorios al entregar; en recolección, `receiverName` es obligatorio si `pickupByOther` es verdadero |
| `deliveredAt` | Instante | No | No | Cuándo se entregó de verdad (fecha efectiva de D-014); obligatorio al entregar |
| `deliveryCapturedAt`, `deliveryCapturedBy` | Instante y usuaria | No | No | Cuándo y quién registró la entrega |
| `cancelledAt` | Instante | No | No | Obligatorio al cancelar |
| `cancelOutcome` | `credito`, `reembolso`, `ninguno` | No | No | Obligatorio al cancelar; el sistema no reembolsa (D-013, D-027) |
| `cancelNote` | Nota | No | No | — |
| `ruleOverrides` | Lista `[{rule, reason, at, by}]` | No | No | Cada regla operativa que se incumplió con su motivo (D-018) |
| `imageKeys` | Lista de llaves | No | Sí | Pasan de la cotización al aceptarla (D-022) |
| `notes` | Nota | No | No | Notas de producción |
| `anonymizedAt` | Instante | No | No | — |

**Saldo** = `totalCents` − suma de sus pagos (se deriva; nunca se guarda).

### 4.7 `payment` — pago informativo (D-014)

| Campo | Tipo | Ob. | Regla |
|---|---|---|---|
| `orderId` | Id de `order` | Sí | El pedido debe existir y no estar borrado |
| `amountCents` | Dinero distinto de 0 | Sí | Negativo solo en una reversa, y entonces es exactamente el negativo del pago original |
| `method` | `efectivo`, `transferencia`, `deposito`, `tarjeta` | Sí | — |
| `effectiveDate` | Fecha local | Sí | Cuándo se recibió en realidad, aunque lo haya recibido otra persona |
| `reverses` | Id de `payment` | No | El pago que corrige; único (`payment_reversal`) |
| `note` | Nota | No | — |

`createdAt` es la fecha de captura y `createdBy`, quien capturó. El sistema no cobra, no procesa tarjetas, no reembolsa ni concilia.

### 4.8 Laterales v1.18 y revisión de costos de 72 h

El change v1.18 agrega dos entidades laterales versionadas con ID estable `global`, validadas por el diccionario y sincronizadas como registros normales. No cambian la forma de `dates117`, `page117` ni `pagePosts117`; un lector o escritor v1.17 las ignora o conserva sin alterarlas. Contrato completo en las [specs de experiencia de producto](../../openspec/changes/portar-fechas-ventas-pagina-taller-v118/specs/product-experience/spec.md) y de [pedidos y ventas](../../openspec/changes/portar-fechas-ventas-pagina-taller-v118/specs/product-orders/spec.md).

| Entidad | Campos | Regla |
|---|---|---|
| `calendarMeta118` (`id: global`) | `version: 1`; `removedAnnual`: lista ordenada de IDs fijos (`valentin`, `marzo`, `madres`, `graduacion`, `septiembre`, `muertos`, `hombre`, `navidad`) | Retiro reversible de fechas fijas: `dates117` conserva siempre sus ocho entradas fijas; el lateral sólo registra cuáles se ocultan de listas, avisos y edición. `Deshacer` limpia la marca y restaura nombre, día, aviso y anticipación. Las fechas propias siguen viviendo sólo en `dates117`. Reglas no retroactivas: no reescriben pedidos, cotizaciones ni ocurrencias pasadas. |
| `pageMeta118` (`id: global`) | `version: 1`; `publishedBouquets?: boolean`; `featuredReviewId?: string`; `reviews`: lista JSON de `{id, key, source?, quote?, tag?, background?}` | Metadatos de reseña ligados al `id` y la `key` vigentes de `page117.reviews`; la pertenencia y visibilidad siguen siendo canónicas. `publishedBouquets: true` distingue el vacío/oculto explícito del estado legado. Reseñas ocultas, quitadas, huérfanas o con otra `key`, y una destacada no visible, nunca salen en la respuesta pública ni en la landing; la destacada cae a la primera visible o se omite. `pageStore117` coordina el canónico y el lateral con rebase/CAS, poda huérfanos y conserva el lateral durante `Deshacer`. |

**Revisión de costos de 72 h.** `material.costChecked117` guarda el instante UTC de la última revisión de costo. Un costo cuenta como revisado sólo si `costChecked117` existe y es válido, no está en el futuro, no tiene más de 72 horas (`COST_REVIEW_FRESH_MS_117 = 72 h`) y no es anterior a un cambio posterior del costo cuando la app dispone de esa marca (`costChangedAt`). La constante y la regla son compartidas por materiales y Mi página; la respuesta pública sólo conoce `costChecked117` y aplica la misma vigencia sin exponer costos. «Ya revisé los costos de hoy» escribe únicamente `costChecked117` en los materiales usados por ramos visibles, con permiso `catalogo` y revisión/CAS, sin cambiar precios, recetas ni `page117`. En Mi página, los precios cuyos costos no están revisados se pausan según el modo (`off`, `all`, `some`); no se inventan precios ni costos.

## 5. Estados y transiciones

**Cotización:** `borrador` → `enviada` → `aceptada` o `rechazada`; `borrador` o `enviada` → `cancelada`. En mostrador, `borrador` → `aceptada` en un solo paso (D-017). Al pasar a `enviada` los precios se congelan. `enviada` → `borrador` es «No la mandé»: limpia `sentAt`, `validUntil`, `shareDescription`, `shareDepositPercent` y `sharePhotoKey`, y el servidor la acepta solo si nada más de lo congelado cambia (#253). La aceptación repite esos cinco campos: si llega de un teléfono que estaba sin conexión y lo único que cambió en medio fue ese regreso, vale sobre el borrador; cualquier otro cambio es conflicto.

**Vencida** es la etiqueta de una cotización `enviada` cuando la fecha local es posterior a `validUntil`. La etiqueta se calcula al consultar y la cotización todavía puede pasar a `aceptada`.

**Pedido** (palabras de MACA, D-027):

| Estado | Llega desde | Requisito duro |
|---|---|---|
| `pendiente_anticipo` | Creación | — |
| `confirmado` | Creación o `pendiente_anticipo` | — |
| `en_produccion` | `confirmado` | — |
| `listo` | `en_produccion` | Para recoger o en espera de envío |
| `en_camino` | `listo` | Solo envíos |
| `entregado` | `listo` (recolección) o `en_camino` | `deliveredAt` y, según la modalidad, quien recibe |
| `cancelado` | Cualquiera menos `entregado` | `cancelledAt` y `cancelOutcome` |

- **Dos tipos de condición.** Los requisitos duros de la tabla los valida el dispositivo y el servidor. Las reglas operativas (anticipo, anticipación, turno, cambio de turno, liquidación antes de enviar y ventana de cancelación) solo advierten y piden un motivo en `ruleOverrides` (D-018).
- **Validación de la transición.** El servidor compara el estado nuevo con el estado actual del registro: acepta las transiciones de la tabla y una corrección solo si la operación agrega a `stateHistory` la entrada con su motivo.
- **Correcciones.** Se puede volver a un estado anterior con un motivo, por ejemplo un "entregado" marcado por error, o `en_camino` → `listo` cuando una entrega falla y se reenvía (H6: un reenvío se paga de nuevo). La corrección queda en `stateHistory`.

## 6. Retención y borrado (D-019, D-029)

| Qué | Cuándo | Qué se borra |
|---|---|---|
| Ficha de cliente sin compras | `retentionClientMonths` sin pedidos entregados, contando los de las fichas con `mergedInto` hacia ella | `name`, `phone` y `notes` |
| Pedido entregado | `retentionRecipientDays` después de `deliveredAt` | `address`, `addressRefs`, `recipientName`, `recipientPhone`, `cardMessage`, `receiverName`, `receiverRelation` e imágenes de referencia, también las de su cotización |
| Pedido cancelado | `retentionRecipientDays` después de `cancelledAt` | Los mismos campos que en un pedido entregado |
| Cotización rechazada o cancelada | `retentionRecipientDays` después de `closedAt` | Imágenes de referencia |
| Cotización enviada sin respuesta | `retentionOpenQuoteDays` después de `sentAt` | Imágenes de referencia |
| Borrador nunca enviado | `retentionOpenQuoteDays` después de `createdAt` | Imágenes de referencia |

- **Desde cuándo corre el plazo (#268):** desde la más reciente entre la fecha del registro, tal como la escribió el teléfono, y la hora en que el servidor recibió esa fecha. Así, un teléfono con el reloj atrasado no adelanta el borrado, y un registro creado sin internet que sube semanas después conserva su fecha real. El servidor guarda esas horas en la columna `received` de `records`, que no viaja a los teléfonos; editar algo que no es una de esas fechas no las mueve, pero volver a entregar, cancelar, enviar, aceptar o cerrar renueva la hora aunque la fecha se repita. Los registros escritos antes de #268 no tienen esa hora y cuentan desde su fecha; lo que escriba un Worker revertido cuenta desde su escritura en `change_log`. Anonimizar no cuenta como actividad: cada fecha conserva la hora desde la que ya contaba. Una fecha que no existe en el calendario o el reloj (hora 25, 31 de febrero) ya no entra; una guardada antes, incluso si SQLite la mueve de día, cuenta desde la hora del servidor, o desde la última escritura del registro, y vence una vez. Una foto se borra solo si ningún registro vivo la tiene en ningún campo de imagen. Sin el marcador de 0004 la retención se pausa. La retención revisa que la clienta siga sin actividad en la misma escritura que la anonimiza, y borra las fotos de KV solo después, con reintento si KV falla.
- Los plazos de pedidos cancelados, cotizaciones sin pedido y borradores son propuestas de D-044 que MACA confirma junto con los de D-029.
- En cada caso se pone `anonymizedAt`. Las imágenes se purgan porque pueden mostrar nombres o mensajes; la foto de catálogo copiada a un modelo no se purga (sección 4.3).
- **Se conservan:** folio, fechas, montos, receta, origen y estado.
- **En el teléfono:** al recibir el registro limpio, la misma escritura quita el dato de los cambios rechazados, los conflictos y los «recuperados», y borra las imágenes de referencia que nada más usa. Lo que no se ha enviado espera la respuesta del servidor ([E-058](evidence/E-058-device-personal-data.md)).
- **Borrado a petición:** inmediato, como tombstone; el registro de borrados guarda solo entidad, id y fecha, para reaplicarlo tras una restauración (D-036).
- **Datos reales:** no se cargan datos personales reales hasta que MACA confirme los plazos (D-039).

## 7. Datos derivados (no se guardan)

| Dato | Cómo se obtiene | Issue |
|---|---|---|
| Saldo del pedido | Total menos pagos | #59 |
| Agenda de hoy, mañana y la semana | Pedidos no cancelados por `deliveryDate`, con turno, modalidad, domicilio y saldo | #60 |
| Resumen de materiales | Suma de las cantidades de las líneas de tipo `material` de los pedidos en `confirmado`, `en_produccion` o `listo` de un periodo, por material, incluidos los de plataforma; los ajustes no cuentan | #60 |
| Último precio cobrado por modelo y tamaño | Cotización aceptada más reciente del mismo modelo y tamaño | #48 |
| Historial del cliente | Cotizaciones y pedidos de la ficha y de las fichas con `mergedInto` hacia ella | #91 |
| Reportes de temporada | Pedidos entregados de un periodo configurable (por ejemplo, San Valentín, Día de las Madres o flores amarillas): número, monto y modelos más vendidos | #66 |
| Precios desactualizados | Diferencia entre el snapshot de una cotización en borrador y el catálogo | #50 |

## 8. Deltas sobre el protocolo v1 del spike

El modelo conserva las reglas de D-035 (clases de sincronización, idempotencia, tombstones, folio, época, presupuesto de D1). Cambia lo siguiente del spike, y el change de producto que lo implemente lo prueba con la suite de contrato y el simulador:

| Delta | Spike | Producto |
|---|---|---|
| Entidades | `material`, `client`, `quote`, `order`, `payment` | Agrega `setting` y `model`, de fusión por campo |
| Estados del pedido | `nuevo`, `en_espera_de_envio` y otros de prueba | Los siete de la sección 5 |
| Pedidos sin cotización | Se rechazan (`missing_quote`) | Se aceptan si `origin` es `plataforma`, sin escribir en `order_quote` |
| Validación | Forma básica de los campos | Diccionario por entidad sobre el registro resultante, con campos inmutables |
| Tamaño de texto | 2000 caracteres por campo | Los límites de la sección 2 |
| Teléfono | Últimos 10 dígitos | E.164 completo |
| Fusión de clientes | Solo con el mismo teléfono; la ficha absorbida queda vacía | También manual; la absorbida conserva `mergedInto` |
| `setting` | — | Lo siembra una migración del servidor (`0003`) |
| Precios y versión | Sobre v1 | #121 lleva push y pull a v3 en las mismas rutas `/api/v1/`. El par `factors` y `pricingMode` tiene revisión protegida. Con v1/v2 el Worker responde 426 antes de aplicar o devolver registros. Las operaciones heredadas reconocidas por `opId` se confirman. Una escritura antigua de precios aún pendiente queda como propuesta para revisión |
| Imágenes | — | Subida al Worker, llave del servidor y URL firmadas |
| Página de pull | Hasta 500 registros | Hasta 500 registros y 256 KB en bytes UTF-8, lo que se alcance primero; los campos viajan como el texto guardado, sin volver a interpretarlos, y una prueba con registros grandes comprueba que cada página queda bajo 256 KB y que llegan todos; el tiempo de CPU se mide en el entorno de prueba desplegado, porque Miniflare no lo mide |
| Vínculo | Devuelve dispositivo, credencial y código | Devuelve también el `uid` de la usuaria, que el dispositivo usa en `createdBy` |

**Orden de despliegue.** Como el servidor rechaza los campos que no conoce, un campo nuevo se despliega primero en el Worker y después en la app (build o EAS Update).

El corte de v3 y la recuperación local de una escritura interrumpida quedan en [E-020](evidence/E-020-prices-and-discounts.md#corte-y-recuperación-en-qa).

## 9. Lo que este modelo no incluye

- Inventario exacto, compras a proveedores, facturación, contabilidad, cobros o reembolsos.
- El sitio del catálogo mantiene sus datos en la landing y prepara solicitudes por WhatsApp (#74 y #75). El enlace público de seguimiento sigue condicionado (#98). [Alcance público](01-promise-registry.md#alcance-público).
- Mensajes automáticos a los clientes (D-016).
