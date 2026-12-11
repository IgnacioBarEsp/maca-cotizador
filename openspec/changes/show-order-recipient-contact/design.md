# Diseño de show-order-recipient-contact (#260)

## Context

Quien sale a entregar un envío abre el detalle del pedido (F-08) y necesita llamar a quien recibe. El teléfono y el costo del envío ya se guardan al apartar (F-06), pero no se muestran. Ver la [línea base](brownfield-baseline.md).

## Goals / Non-Goals

- **Sí:** el teléfono de quien recibe con «Llamar» y «Escribir», y el costo del envío, dentro de «Datos del envío».
- **No:** mapas ni rutas, el costo en el comprobante, editar el teléfono desde el detalle, ni cambiar las reglas de teléfono de #250.

## Decisions

1. **Dónde.** En «Datos del envío», junto a la dirección y las referencias, porque es donde quien entrega busca cómo llegar y a quién buscar. No sube a la cabecera: «Recibe <nombre>» ya está arriba y la cabecera no gana otra línea.
2. **P-12 A, una columna.** Elegida por delegación (orquestador). La etiqueta «Teléfono de quien recibe» va en letra secundaria y el número en su propia línea, en `body`; los espacios del número son de no separación, así que con el texto al 200 % y 320 px el número conserva el ancho y no se parte. «Llamar» y «Escribir» van debajo, en acciones de texto de 48 px que se acomodan en otra línea si no caben.
3. **Reglas de teléfono de Clientas (#250).** `visibleText`, `looksLikePhone` y `completePhone`: con un número completo se ofrecen las dos acciones y el número se escribe como en la ficha (`phoneForDisplay`). Un número incompleto o con letras se muestra tal como lo escribió la florista, para que lo corrija, sin acciones. `openClientContact` vuelve a comprobar el número antes de abrir.
4. **Privacidad.** Solo en un envío y solo sin `anonymizedAt`: un pedido de recolección que conservara un teléfono viejo, o uno anonimizado por la retención, no lo muestra. Con la app bloqueada, `Root.tsx` oculta toda la app (`display: none`) y no hay dato a la vista.
5. **Costo.** «Costo de envío · $…» solo si `shippingCents > 0`, con espacios de no separación alrededor del punto, para que la cifra no quede sola en su línea (detalle de la casa). Un envío anonimizado conserva su costo, que no es dato personal.
6. **[Local] Orden de las acciones.** «Llamar» va antes que «Escribir», al revés que la ficha de la clienta, porque quien entrega casi siempre llama. Son acciones de texto, no la fila de íconos de la ficha: ese patrón no aplica a Pedidos (08, tabla 3).
7. **Lector de pantalla.** Las acciones se anuncian «Llamar a quien recibe» y «Escribir a quien recibe», porque el pedido también tiene una clienta.

## Revisión adversarial

Contexto limpio (Claude nube, otra sesión que la que programó y la que revisó primero), sobre `8bf6752`. Código y diseño.

| Hallazgo | Clase | Dónde | Cierre |
|---|---|---|---|
| El número iba en la misma línea que su etiqueta («Teléfono de quien recibe · 55 5000 0001»), con espacios normales. Con el texto al 200 % (body a 30 px) y 320 px, la línea de unos 39 caracteres pasa de 500 px en un ancho de 280: se parte en dos o tres renglones y el corte puede caer dentro del número. Es el dato que se marca a mano o se dicta. | Major | `OrderDetail.tsx:154` en `8bf6752` | Corregido con P-12 A: etiqueta arriba, número en su línea con espacios de no separación. Prueba «P-12 A: el número va en su propia línea…». |
| «Llamar» y «Escribir» se anunciaban sin decir a quién, y el pedido tiene clienta y quien recibe. | Minor | `OrderDetail.tsx:156-157` | Corregido: nombres accesibles «… a quien recibe». Prueba nueva. |
| `10-flujos.md` y `flows/registry.ts` (F-08) no nombraban el contacto ni el costo, y no había change ni spec. | Minor | documentación | Corregido en este change: F-08 al día y requisito nuevo en `product-orders`. |
| Si el sistema no abre el marcador o WhatsApp (una PC sin app para `tel:`), el error se calla y no pasa nada. | Minor | `OrderDetail.tsx` | Aceptado: es el mismo comportamiento de la ficha de la clienta (`ClientsScreen.tsx:251`). Si se quiere un aviso, que sea para las dos pantallas. |
| Un número de 10 dígitos de otro país escrito sin «+» se lee como mexicano. | Question | `quote/phone.ts` | Es la regla de #250, a propósito; no cambia aquí. |
| El comprobante no desglosa el costo de envío. | Question | `order/receipt.ts` | Fuera del alcance de #260; queda para el orquestador decidir si abre un issue. |

Comprobado sin hallazgo: recolección con teléfono residual, pedido anonimizado, teléfono en blanco, envío gratis, teléfono internacional, texto largo, `busy` desactiva las acciones durante una escritura, y la app bloqueada.

**Diseño, las cuatro preguntas de 08:** sin huecos (las acciones están bajo el número que marcan); ningún patrón fuera de su alcance (acciones de texto, no la fila de íconos de la ficha); ningún símbolo nuevo; de la familia de la ficha de la clienta (dato y debajo sus acciones). Mínimos: objetivos de 48 px por `TextAction`, colores de la casa ya medidos, y el número no se parte al 200 %. Las capturas a 360 y 320 px quedan para el recorrido de Edge del orquestador; esta sesión no tiene un navegador.

## Evidencia local

- **TypeScript:** `npx tsc --noEmit` en `product/app`, sin errores.
- **Vitest:** 713 pruebas en 61 archivos, en 3 corridas seguidas (antes, 711 en `8bf6752`). `npm test` completo, más 9 pruebas de Node, sin fallos. Las 2 pruebas nuevas y 5 de las ajustadas fallan con el código de `8bf6752`.
- **Flujos:** `flowContract.test.ts` en verde con F-08 al día.
- **Rollback:** copia aislada de `main` en `34edca9`, ver E-067.
- **Dependencias:** `package.json` y los lockfiles sin cambios.
- **Secretos:** barrido del diff contra `8bf6752` por firmas de credenciales y claves privadas, sin coincidencias. Datos ficticios.
- **Enlaces:** destinos y anclas relativos de los Markdown tocados, comprobados.
- **Visual y 320 px:** las hace el orquestador en Edge (360 y 320 px, texto al 200 %). Hasta entonces quedan en `pending` en `readiness.json`.
