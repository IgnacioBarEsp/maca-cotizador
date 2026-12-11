# Diseño: el precio del catálogo en los ramos de la landing

Galería: [P-16 y L-04](../../../docs/residencia/ux/11-galeria.md#pantallas), estado «prototipo». Base comprobada en [brownfield-baseline.md](brownfield-baseline.md).

## Antes de dibujar (08, paso 0)

¿Se arregla con un dato? En parte: bastaría con escribir precios en `ramos.json`, pero quedarían viejos en cuanto cambie un insumo, que es justo lo que Ignacio pide evitar. Hace falta un camino del catálogo a la landing.

Modelo mental de las floristas, en 3 líneas (fuentes: #118, su comentario del 30 de noviembre y P-04):

1. El precio de un ramo «es» el que ven en su ficha, junto al nombre.
2. Decidir qué sale en la página es una decisión por ramo, no un menú aparte.
3. Cambian precios de insumos a menudo (y de golpe con un Excel) y no van a acordarse de «publicar».

## Qué precio se muestra

- **Cuál.** El precio de venta base de la ficha: la referencia del factor base con precios normales (`bouquetPriceForSize` con `mainFactorId` del factor `isBase`, `RamoScreen.tsx:111-121`). Ni promoción ni temporada.
- **«Desde».** Siempre «Desde $850». La cotización final cambia por flores, ajustes y tamaño, y un precio sin «desde» se lee como promesa. Si el ramo tiene tamaños, se toma el menor entre el base y sus tamaños; los nombres de los tamaños no se publican.
- **Redondeo.** Hacia arriba a la decena de pesos, sin centavos: 84,732 centavos → «Desde $850». Una cifra con centavos delata que es un cálculo y deja ver el costo a quien adivine el factor (con todo el ramo con factor, costo = precio ÷ 2.6). La decena es supuesto: [pregunta para MACA](#preguntas-para-maca).
- **Envío.** No se suma. El detalle del ramo dice «El envío se cotiza aparte por WhatsApp» una vez, bajo el precio. Las zonas y sus costos ya viven en «Zamora y Jacona».
- **Formato.** `$` y miles con coma, igual que `formatMoney` sin centavos.

## A qué ramo de la landing se liga

Cada `model` guarda `landingSlug`, el `id` del ramo en `ramos.json`. La primera vez que la florista enciende el interruptor, la app lee el `ramos.json` público y propone el ramo con el mismo `normalizeName` (`catalog.ts`); si no hay uno, abre una hoja corta con la lista de la página. Sin conexión, el interruptor no se puede encender y lo dice: «Necesitas internet para ver tu página».

No se liga por `id` calculado del nombre: «Gerbera corazón» tiene `id` `gerbera-corazn` en la base, y los nombres reales del catálogo no están en el repositorio.

## Qué pasa cuando algo falta

| Caso | La landing |
|---|---|
| Ramo borrado, `active: false` o interruptor apagado | Sin precio en el siguiente recálculo; la tarjeta queda como hoy. |
| Falta un insumo de la receta o la cuenta se desborda (`modelCost` devuelve error) | Sin precio para ese ramo. La ficha ya muestra «—» en ese caso. |
| Precio 0 | Sin precio. |
| `landingSlug` que ya no está en `ramos.json`, o ramo con `"habilitado": false` | Se ignora. |
| Dos ramos del catálogo ligados al mismo ramo de la página | Gana el más barato y la app avisa en la ficha del segundo: «Lyla ya muestra el precio de Lyla grande». |
| El KV no responde, la función falla o la lista tiene más de 3 días | Sin precios en ningún ramo. La landing nunca muestra un precio que no pueda fechar. |

## Qué tan «en tiempo real»

Ninguna de las dos variantes empuja a la página abierta: la clienta ve el precio nuevo al cargar o al volver a la pestaña después de 5 minutos. Con la variante 1, eso pasa uno o dos minutos después de guardar (KV tarda hasta 60 s en propagarse y la función guarda 60 s en caché). Sockets o sondeo continuo costarían peticiones del plan gratuito para un precio que cambia unas veces por semana.

## Variantes

### Variante 1 (recomendada): el Worker recalcula al guardar

```
App (ficha) ──push model/material/setting──▶ Worker
                                             ├─ aplica las operaciones (como hoy)
                                             └─ si tocó el catálogo y quedan ≥ 4 sentencias:
                                                lee setting + models + materials (3 SELECT),
                                                arma la lista pública con el código compartido
                                                y la escribe en KV LANDING_PUBLIC si cambió
Cron diario 09:00 UTC ─▶ la reescribe con `generado` nuevo (y recalcula si quedó pendiente)
Landing ─GET /precios.json─▶ Función de Pages ─lee una llave─▶ KV LANDING_PUBLIC
```

- **Una sola cuenta.** El precio sale del mismo código (`modelTotals`, `totals`) y de los mismos datos que ve cualquier teléfono, después de aplicar el push de cualquiera de ellos.
- **Presupuesto D1.** Tres lecturas al final del push. Si el push ya gastó el presupuesto, deja la marca `pendiente` en KV y el siguiente push o el cron lo recalcula.
- **Escrituras KV.** Solo cuando el contenido cambia (se compara un hash): una carga de Excel en varios lotes escribe pocas veces, lejos de las 1,000 escrituras diarias del plan gratuito.
- **Sin ruta pública en el Worker.** La función de Pages lee el KV con su propio enlace, así que el Worker no abre ninguna ruta sin credencial y el CSP de la landing no cambia (`connect-src 'self'`).
- **Costo.** El Worker carga el cálculo de precios (ya importa `shared`) y una dependencia de despliegue: KV compartido entre Worker y Pages en la misma cuenta de Cloudflare (#234).

### Variante 2: el teléfono publica

El teléfono que guarda un ramo, un insumo o los precios ya tiene el catálogo y `modelCost`: arma la lista pública y la manda en el registro `setting` (campo `landingPrices`). El Worker valida que solo traiga `slug → centavos` y la copia al KV público.

- Ninguna lectura D1 extra ni cálculo en el Worker.
- **Pero** publica lo que sabe ese teléfono. Un teléfono que estuvo días sin conexión y guarda antes de bajar los cambios publica precios viejos; dos teléfonos que guardan a la vez se pisan la lista. Para evitarlo habría que publicar solo después de un pull completo y versionar la lista contra el `seq`: más lógica en el cliente para el mismo resultado.
- La validación del Worker tiene que confiar en cifras que no puede recalcular.

### Por qué la 1

Ignacio pidió que el precio «se actualice conforme cambian precios», no cuando alguien publique. La variante 1 lo cumple con cualquier teléfono y cualquier orden de sincronización, deja una sola fuente de verdad y no agrega ninguna ruta pública al Worker. La 2 ahorra tres lecturas por push a cambio de casos de precio viejo que la florista no vería.

## Interfaz (P-16 y L-04)

**P-16, ficha del ramo.**

- **A (casa, recomendada).** Bajo el precio de venta base, una fila «En mi página» con el `Toggle` de la casa (el de Ajustes) y, encendida, la vista previa en `small`: «Desde $850 · Lyla ›». El nombre abre la hoja para cambiar de ramo. Es un cambio corto y reversible sobre el dato que mueve (reglas 4 y 9) y sigue el comentario de Ignacio en #118: un interruptor en cada ramo, sin menú nuevo.
- **B.** Un apartado «Mi página» en Catálogo con la lista de ramos ligados y un solo interruptor «Mostrar precios». Una decisión en un lugar, pero aleja la acción del precio que publica y suma un destino nuevo para algo que se toca poco.

**L-04, landing.**

- **A (casa, recomendada).** «Desde $850» en la tarjeta, bajo el nombre, en la serif de las cifras; en el detalle, la misma cifra sobre el botón de WhatsApp y la línea del envío.
- **B.** Solo en el detalle. La tarjeta queda igual que hoy, pero la clienta tiene que abrir ramo por ramo para comparar.

### Revisión visual

Sobre los bocetos en texto: esta sesión no tiene la app corriendo, así que no hay capturas todavía.

| Revisión visual | P-16 | L-04 |
|---|---|---|
| ¿Huecos muertos o acciones lejos? | A pone el interruptor bajo el precio que publica; B lo lleva a otro apartado. | A deja la cifra bajo el nombre; B la esconde hasta abrir el detalle. |
| ¿Patrón fuera de su alcance? | El `Toggle` hoy cambia una preferencia en Ajustes; aquí cambia un dato público. Lo revisa la crítica externa. | Ninguno: texto en la tarjeta existente. |
| ¿Algún símbolo con dos sentidos? | No: sin dorado ni ícono nuevo. | No. |
| ¿Misma familia que Clientes y Precios y descuentos? | A reutiliza la fila de tamaños de la ficha. | La cifra usa la serif de las cifras de la landing. |
| Elección | Recomendada A; se elige por delegación tras capturas y crítica externa, o la elige Ignacio. | Recomendada A; igual que P-16. |

## Privacidad

- La lista pública es `{ "version": 1, "generado": "2026-12-11T09:00:00Z", "ramos": { "lyla": { "desde": 85000 } } }`. Solo `slug` y centavos ya redondeados.
- Nunca: costo, factor ni referencias distintas a la base, receta, insumos, tamaños, ids de `model`, notas, fotos privadas, ni ramos con el interruptor apagado. Una prueba centinela, como la de CA-NOT-01 (E-015), pone valores de control en todo eso y comprueba que no aparecen en la lista.
- KV propio (`LANDING_PUBLIC`): la función de Pages no recibe el namespace `KV`, que guarda fotos y respaldos. Un error en la función no puede leer nada más.
- El redondeo a la decena impide sacar el costo exacto del precio.
- El `generado` dice cuándo se escribió la lista, no quién cambió qué.

## Cómo se apaga

1. **Un ramo:** su interruptor. Sale de la lista en el siguiente push.
2. **Todos, por MACA:** apagar cada ramo. (Con B sería un solo interruptor; con A, si MACA lo pide, se agrega después en Ajustes.)
3. **Todos, por Ignacio, sin publicar la app:** variable `LANDING_PRICES=off` del Worker: escribe la lista vacía en el siguiente push o cron. Al instante: borrar la llave del KV; la función responde sin precios.
4. **La landing:** quitar `landing/functions/precios.json.js` o su enlace al KV; `app.js` trata cualquier error como «sin precios».
5. **Rollback:** revertir el PR. `landingSlug` y `landingPrice` quedan como campos opcionales que nadie lee; el diccionario los sigue aceptando hasta un change que los retire.

## Preguntas para MACA

1. ¿Quieren mostrar precios en la página? `ramos.json` hoy promete lo contrario. Sin su sí, el interruptor no se programa.
2. ¿Redondeo a la decena ($850) o a $50 ($850 → $850, $812 → $850)?
3. En fechas especiales (14 de febrero, 10 de mayo) suben las flores: ¿apagan los precios esos días o muestran el normal con «desde»?

## Riesgos

- Publicar un precio más bajo que el que se cobra: «desde», redondeo hacia arriba y la línea del envío; la cotización por WhatsApp manda.
- Un insumo con precio mal capturado baja el precio público: se ve en la ficha antes de guardar, y la vista previa de A lo muestra junto al interruptor.
- KV compartido entre Worker y Pages exige la misma cuenta de Cloudflare; si #234 los separa, la función pide la lista al Worker por una ruta pública de solo lectura y el CSP no cambia (la petición sale del servidor de Pages, no del navegador).

## Dependencias

- Sí de MACA a publicar precios.
- #234 (cuentas de MACA) para el KV compartido.
- #118 para el resto del sistema interno; esta propuesta no lo bloquea.

## Evidencia local

| Comprobación | Resultado |
|---|---|
| `npm run openspec:validate` | PASS: 20 de 20, el cambio incluido (estricto). |
| `npm run project-os:check` | PASS (sincronía, bloques OPSX y deuda). |
| `npm run residency:state:check` | FAIL esperado en dos puntos: `issue` es `null` hasta que Orquestador abra el issue, y la tabla «Revisión visual» todavía no tiene elección. Ambos se cierran con tasks 1.4 y 1.7. |
| `npm run sdd:ready:propose` | SKIP: necesita GraphQL de GitHub, bloqueado en esta sesión, y el issue aún no existe. |
| Capturas, crítica externa, revisión adversarial | Pendientes antes de programar. |
