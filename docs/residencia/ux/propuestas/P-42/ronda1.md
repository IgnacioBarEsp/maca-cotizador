# P-42 · Web y escritorio por tamaño de vista (#348), ronda 1

Paso 0 de [08](../../08-protocolo-de-diseno.md): un dato o un nombre no lo arregla. P-36 ya dejó el contenido en 720 px
centrados; lo que queda es estructura: a 1280 la barra de pestañas de teléfono vive al pie de la columna, lejos de la
vista, y los márgenes quedan vacíos.

Modelo mental (13-referentes, Mela e iA Writer; leyes de Jakob y Fitts en 15-leyes-ux): en la computadora la florista
mira arriba a la izquierda y usa el ratón; espera la navegación a un lado, como en el correo o el banco. En el teléfono
la espera abajo, al alcance del pulgar.

## Variantes (prototipo `prototipo-escritorio.html?v=a|b|c`, capturas a 1280 × 800)

| | Estructura | Captura |
|---|---|---|
| A | Columna de 720 px (P-36) y, desde 1024 px, las cinco pestañas en un riel en su margen izquierdo | [A](ronda1-a-1280.png) |
| B | Lista y detalle en dos columnas en Pedidos, Cotizaciones y Catálogo; la barra sigue abajo | [B](ronda1-b-1280.png) |
| C | Mezcla: riel a la izquierda más lista y detalle | [C](ronda1-c-1280.png) |

Teléfono a 360 × 800, igual en las tres: [captura](ronda1-telefono-360.png); real: [antes y después igual](p42-real-cotizar-360.png).

## Cuatro preguntas

1. **Huecos y acciones lejos.** A: la navegación pasa del pie al margen vacío, a la altura del título. B: llena el ancho,
   pero la barra queda al pie de 1 200 px, más lejos aún. C: llena todo; sin hueco.
2. **Patrones fuera de alcance.** A: ninguno nuevo; son las mismas pestañas. B y C: «lista y detalle» no existe en la
   tabla 3 de 08; el detalle del pedido lleva su cinta de pie (P-01), que en un panel deja de estar al pie.
3. **Símbolos con dos significados.** A: la marca de tinta de la pestaña elegida es la misma de la barra, girada.
   B y C: la fila elegida necesita una marca (dorado = elegido), que choca con «Pagado» en dorado en la misma fila (P-41).
4. **Familia de Clientes y Precios.** A: sí, la columna no cambia. B y C: el detalle a 560 px y la lista a 420 px
   cambian el ritmo de todas las pantallas a la vez.

## Elección por delegación: A

A arregla lo que de verdad se ve mal a 1280 (la barra de teléfono al pie) sin tocar flujos ni pantallas, y el teléfono
no cambia (probado en Edge a 360 y 768). B y C son la meta de 13-referentes («Después: lista y detalle»), pero piden
una pieza nueva en 08, rehacer la cinta del detalle y resolver el dorado de la fila elegida: quedan como seguimiento
en #348, con C como la siguiente ronda (el riel de A ya es su mitad). Crítica externa pendiente:
[tarea para Gemini](tarea-gemini.md).
