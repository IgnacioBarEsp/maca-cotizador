# E-039 — Ola 1 del alma: cifras, fechas, margen, subrayado, nombres y el moño (#208)

- **Fecha:** 9 de diciembre de 2026.
- **Issue:** [#208](https://github.com/IgnacioBarEsp/maca-cotizador/issues/208), ola 1 del paraguas [#127](https://github.com/IgnacioBarEsp/maca-cotizador/issues/127).
- **Change OpenSpec:** [app-soul-foundations](../../../openspec/changes/archive/2026-12-09-app-soul-foundations/proposal.md).
- **Diseño aprobado:** Ignacio cerró el diseño de #127 el 9 de diciembre de 2026. Eligió «Armando» y «Empezar a armar», «× 2.6 sobre tu costo» y el moño rediseñado (`prototipo-alma-mono.html`). Los arreglos A-03 a A-27 vienen de la auditoría del alma del mismo día.
- **Datos:** catálogo ficticio (`product/shared/test/fixtures/catalogo-demo-cotizador.csv`) y personas ficticias de los recorridos. Ninguna captura tiene datos de MACA.

## Modelo mental y alcance

**Paso 0:** casi todo se arregla con un dato o un nombre:
- la cifra que no se separa de su unidad;
- una sola forma de fecha;
- «Armando», que es el nombre del estado al que lleva el botón;
- el regreso con el título real de la pantalla anterior;
- «sobre tu costo».

Solo el subrayado, el margen y el moño cambian una forma.

**Modelo mental de la florista.** Fuente: P1 de [01-protopersonas.md](../ux/01-protopersonas.md) y E-007 H1 y H2.
- Lee la pantalla de un vistazo entre mensajes y producción.
- El precio y la fecha son datos de trabajo: «$845» y «9 de diciembre», no «$845.00 / 09/12/2026».
- El pedido se arma, no «pasa a producción».
- Lo que puede corregir se ve igual al leerlo y al escribirlo.

| Hallazgo | Antes | Ahora |
|---|---|---|
| A-03, cifras solas | «hoy?», «tallos» o «ganas $243.75» quedaban solos en la última línea; filas gemelas de 70, 70 y 79 px | `keepTogether` une la cifra con su unidad o su verbo. Los textos se acortan: «¿Qué cotizamos hoy?» y «Rosa roja · $200 por 10» |
| A-04, fechas | Cuatro formatos, uno en ISO | `formatShopDate` da «8 de diciembre» (con el año solo si no es el actual) y `formatShopTime` da «11:17 p. m.» |
| A-05, margen | Formas de pago, desplegables del pedido y «Sí, ya aceptó» con sangría | El texto empieza en x = 20; el área de toque se conserva |
| A-07, subrayado | Dos subrayados: borde de 1.5 px y `text-decoration` | `EditableUnderline`: 1 px `clientEditable` a 3 px del texto en cada renglón, con el lápiz al final; igual al leer y al escribir. En Android e iOS la línea la dibuja la app, renglón por renglón |
| A-08, mayúsculas | «TOTAL» y «TU CLAVE SECRETA» | «Total» y «Tu clave secreta» en `type.small`; `type.label` ya no existe |
| A-10, nombres | «Pasar a producción» llevaba a «En preparación»; «Editar cotización»; comillas “”; «1 cotizaciones» | «Empezar a armar» lleva a «Armando»; el regreso dice «Ajustar la cotización» o «Cotización aceptada»; comillas «»; singular |
| A-14 a A-27 | Tabla D8 del diseño | Ver [design.md](../../../openspec/changes/archive/2026-12-09-app-soul-foundations/design.md), D8 |
| Moño | Se leía como «tijeras» a 36 px | El moño de `prototipo-alma-mono.html`, con nudo, lazos y colas, medido con `pathLength` |

## Validaciones

| Comprobación | Resultado | Evidencia |
|---|---|---|
| `npm run -s openspec:validate` | PASS | 20 de 20 en modo estricto con el change abierto |
| Vitest de la app (`--pool=threads`) | PASS con WARN | 55 archivos y 591 pruebas. En la suite completa bajo carga, la prueba del #201 («fuera de Catálogo no vuelven las cajas blancas») agotó sus 5 s una vez; sola pasa. Es la misma inestabilidad que ya se vio con #201 y #204 |
| Vitest de `product/shared` | PASS | 111 de 111 |
| `npx tsc --noEmit -p .` de la app | PASS | Sin errores |
| `tsc` de `product/shared` | WARN | No encuentra los tipos de Vitest porque el worktree no tiene `node_modules` en `product/shared`; es del entorno, no del código |
| Contrato de diseño | PASS | `designContract.test.ts` exige la fecha única, las cifras juntas, el margen de 20, el subrayado único (web y nativo), A-14 a A-17, A-26 y la unidad junta en Insumos. Lo comprueban 25 casos negativos nuevos entre el contrato y el vocabulario. `vocabulary.test.ts` prohíbe «En preparación», «Pasar a producción», «Editar cotización» y las comillas “” |
| `pathLength` | PASS | Mide rectas, curvas (un cuarto de círculo da π·r/2) y subtrazos; el moño mide 282.56, el mismo largo total que el prototipo toma de `getTotalLength()` |
| Recorridos de Edge a 360 × 800 | PASS | 100 de 100 pasos de 17 flujos, antes y después, sin errores de página. Antes: 7 avisos de cifra o palabra sola («hoy?», «tallos», «ganas $243.75»). Después: 0 avisos y ningún desborde horizontal. «Datos de recolección» y «Anotar pago» pasan de x = 25 a x = 20 |
| Recorridos de Edge a 320 × 560 | PASS | 100 de 100 pasos, antes y después. Antes: 18 avisos («Válida hasta el 12 de diciembre de 2026», «Recoger en tienda», «Te cuesta $325, lo vendes en $845») y la ficha del ramo corrida a x = 0. Después: 0 avisos, ningún desborde y la ficha en su margen |
| Prueba en frío y primer vistazo | Señal | 6 PASA y 1 FALLA aceptada por Ignacio (Calcular porcentaje, G1). El detalle del pedido es un falso positivo; ver la tabla de señales |
| `npm run -s debt:check` | PASS | Plan `product-roadmap` en 4/5. Assessment [`app-soul-foundations`](../../../.project-os/debt/assessments/app-soul-foundations.json) limpio |
| Galaxy S21 y TalkBack | SKIP | Van en el siguiente lote de APK. El subrayado nativo de M1 se mide ahí; no se cuenta como verificado |

## Señales del protocolo 08

Capturas de Edge a 360 × 800 después de la ola, con Gemma 4 12B en LM Studio, en el equipo. Las señales no son compuertas.

| Pantalla | Prueba en frío | Primer vistazo | Qué entendió | Enlaces |
|---|---|---|---|---|
| Bienvenida, crear clave | PASA | PASA | Crear la clave que protege los precios y entrar | [Captura](E-039/despues-360/F-13-01-bienvenida-crear-clave.png) · [Registro](E-039/frio/F-13-01-bienvenida-crear-clave.png.frio.json) |
| Ficha de la clienta | PASA | PASA | Ver los datos y las cotizaciones de una clienta y cotizarle | [Captura](E-039/despues-360/F-10-02-ficha.png) · [Registro](E-039/frio/F-10-02-ficha.png.frio.json) |
| Ramo nuevo | PASA | PASA | Crear un ramo con su receta y guardarlo en el catálogo | [Captura](E-039/despues-360/F-11-09-ramo-nuevo.png) · [Registro](E-039/frio/F-11-09-ramo-nuevo.png.frio.json) |
| Apartar | PASA | PASA | Anotar la entrega y confirmar un pedido que la clienta aceptó | [Captura](E-039/despues-360/F-06-01-apartar-inicio.png) · [Registro](E-039/frio/F-06-01-apartar-inicio.png.frio.json) |
| Detalle del pedido | PASA, **falso positivo** | PASA | Ver el pedido, cuánto falta por pagar, y empezar a armarlo. Ignacio juzgó esta pantalla mala el 9 de diciembre: ruido, varios tipos de letra, no se entiende qué es ni qué hacer. La prueba acierta el propósito porque los datos lo dicen. La medida de la vara (abajo) sí la marca | [Captura](E-039/despues-360/F-08-02-detalle-reposo.png) · [Registro](E-039/frio/F-08-02-detalle-reposo.png.frio.json) |
| Calcular porcentaje | FALLA, aceptado por Ignacio para el diseño G1 | PASA | Lo leyó como descuento y no como lo que se suma al costo. Es la misma duda que [E-020](E-020-prices-and-discounts.md) registró y que Ignacio aceptó al elegir G1; la ola solo juntó las cifras | [Captura](E-039/despues-360/F-12-03-calcular-porcentaje.png) · [Registro](E-039/frio/F-12-03-calcular-porcentaje.png.frio.json) |
| Ayuda | PASA | PASA | Ver dónde viven los datos y revisar que todo guarde bien. Preguntó por «error: TypeError»: es la línea de diagnóstico del servidor local sin service worker. Ya estaba antes de la ola y queda para el recorrido nuevo | [Captura](E-039/despues-360/F-15-03-ayuda.png) · [Registro](E-039/frio/F-15-03-ayuda.png.frio.json) |

**La vara medida.** El 9 de diciembre se agregó al arnés privado de recorridos una medida de ruido. En lo que se ve sin desplazar, cuenta:
- estilos de letra (familia y peso, en cuatro tamaños);
- líneas divisorias;
- acciones;
- textos;
- títulos de sección.

El umbral es el mayor valor de las pantallas de las 6 capturas de referencia de Ignacio: 5 estilos, 4 líneas, 11 acciones, 21 textos y 1 título. El detalle del pedido lo pasa en estilos (6), líneas (8) y títulos (3). La ficha de la clienta y Clientas no lo pasan en ningún paso.

Esta ola no cambia la composición de ninguna pantalla. Llevar la medida al protocolo 08 y a `scripts/design/` es un change propio.

## Revisión adversarial

La hizo un revisor de Claude con contexto limpio el 9 de diciembre de 2026, con las dos mitades, código y diseño. Codex, kimi y big-pickle no tenían cuota ese día. Resultado: 0 Blockers, 1 Major, 5 Minors y 5 Questions.

| Hallazgo | Qué pasaba | Qué se hizo |
|---|---|---|
| M1 (Major) | Android ignora `textDecorationColor`: el subrayado de lectura salía del color del texto y cambiaba al pasar a escribir | Corregido. En nativo, `EditableUnderline` dibuja una línea de 1 px `clientEditable` por renglón, medida con `onTextLayout` (`ui/underline.ts`), 3 px bajo la línea base. Prueba de la cuenta y dos mutaciones nuevas. El S21 queda en SKIP |
| m1 | «Rosa roja · $200 por 10» pierde la unidad | Sin cambio: es el texto que D2 aprobó para A-27 |
| m2 | Si el nombre se parte en dos líneas, el lápiz queda en el borde de la caja y no al final de la segunda | Abierto, para la ola 2 |
| m3 | Los siete subtrazos del moño se dibujan a la vez | Sin cambio: así lo dibuja el prototipo elegido, con el largo total de `getTotalLength()`. D9 lo aclara |
| m4 | La prueba de `pathLength` no probaba una curva real | Corregido: cuarto de círculo y largo fijo del moño |
| m5 | A-14 a A-17 y A-26 sin prueba | Corregido: reglas y mutaciones en el contrato |
| Q1 | El precio reservado de A-16 podía partir la fila a 320 px | Las capturas lo confirmaron, y además el nombre se cortaba a 360 («Nombre del»). Corregido con la lectura literal de A-16: el precio vive siempre en su propia línea bajo el nombre, con «—» mientras no hay precio. Con un solo tamaño, la fila «Normal base» ya no repite la cifra |
| Q2 | Un reintento después de un guardado a medias dice «Esto ya estaba guardado.» | Pregunta para Ignacio en el PR. Antes, ese reintento creaba un duplicado |
| Q3 | `bouquetId` se fija una vez | Corregido: la ficha del ramo se monta con `key` por ramo |
| Q4 | La fecha pierde el día de la semana | Pregunta para Ignacio: D3 pide «8 de diciembre», pero una entrega «el sábado» es dato de trabajo |
| Q5 | El recibo que recibe la clienta pasa de «08/12/2026» a «8 de diciembre» | Pregunta para Ignacio, junto con Q4 |

La revisión también comprobó sin hallazgos:
- los nombres, sin restos de «En preparación» ni «Pasar a producción» en `product/`;
- los regresos con el título real;
- que `type.label` ya no se use;
- que `InlineClientValue` no entre en un bucle de altura;
- el ancho y la posición de la línea en la web.

## Capturas

Capturas de Edge con datos ficticios, antes (`main`) y después (la rama), en [E-039/](E-039/):

- A 360 × 800, en [antes-360](E-039/antes-360/) y [despues-360](E-039/despues-360/), con el mismo nombre de archivo:
  - `F-13-01-bienvenida-crear-clave.png`: la Bienvenida (A-14 y «Tu clave secreta» sin mayúsculas);
  - `F-10-02-ficha.png`: la ficha de la clienta, con un solo subrayado;
  - `F-11-07-insumos.png`: Insumos, con la unidad junta;
  - `F-11-09-ramo-nuevo.png` y `F-11-11-ramo-una-linea.png`: la ficha del ramo, con el nombre dentro de la pantalla y el precio en su línea (A-15 y A-16);
  - `F-06-01-apartar-inicio.png`: Apartar, en una línea y al margen de 20;
  - `F-08-02-detalle-reposo.png`: el detalle del pedido, con «Empezar a armar», la fecha única y el margen de 20;
  - `F-12-01-ajustes.png` y `F-12-03-calcular-porcentaje.png`: «sobre tu costo» y el espaciado del título;
  - `F-15-03-ayuda.png`: Ayuda, con dónde viven los datos.
- A 320 × 560, en [antes-320](E-039/antes-320/) y [despues-320](E-039/despues-320/): la ficha del ramo nuevo y Apartar.

Las regenera el arnés de recorridos de la carpeta privada de diseño, con el catálogo ficticio.

## Autoauditoría del paso 5

| Comprobación | Resultado observado |
|---|---|
| Elementos visibles (máximo 12) | La ola no suma elementos, y la ficha del ramo con un solo tamaño tiene uno menos (la fila «Normal base»). **Pero la ola no arregla la composición.** Ignacio señaló el 9 de diciembre el detalle del pedido como pantalla mala: ruido, varios tipos de letra y no se entiende qué es ni qué hacer. Medido contra las pantallas de sus 6 capturas, pasa el umbral en estilos (6 contra 5), líneas (8 contra 4) y títulos de sección (3 contra 1). Va a la fase C del rediseño de flujos (#141), y la medida de la vara a un change propio del arnés |
| Líneas de ayuda y propósito | Cero líneas nuevas. Ayuda pierde la línea de propósito y dice dónde viven los datos |
| Momentos dorados | Sin cambio en número: el moño nuevo reemplaza al anterior en sus cuatro tamaños, con el mismo trazo de 1.45 y el mismo dorado |
| Tarjetas, píldoras, chips y eyebrows | Ninguno nuevo. `type.eyebrow` en mayúsculas sigue en «Total capturado» de Pedidos; D6 solo cubría `type.label` y queda para la ola 2 |
| Datos repetidos | Uno menos: el precio del ramo con un solo tamaño |
| ¿Se arregla con el dato? | Sí en casi todo (paso 0); solo el subrayado, el margen y el moño cambian una forma |
