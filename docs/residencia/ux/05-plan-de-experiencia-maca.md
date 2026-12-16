# Plan de experiencia MACA

> Desde #216 la única fuente de diseño es [08](08-protocolo-de-diseno.md). Las fuentes de verdad visual de este plan (el deck, el prototipo alfa y la dirección B) quedan como antecedente.

- Ignacio aprobó el plan el 14 de noviembre de 2026 (D-045) y eligió la dirección B, «Marca del logo», el 26 de noviembre (D-046). #112 actualiza el guion de sesión y aplica D-047 al movimiento. La evidencia se registra en [E-014](../evidence/E-014-maca-experience.md) y [E-015](../evidence/E-015-build-quoter.md).
- **Fuentes de verdad visual y de experiencia:**
  - el deck final que se entregó a MACA, en sus 15 láminas (su alcance está resumido en el [registro de promesas](../01-promise-registry.md));
  - el prototipo alfa con su sistema de diseño «Artesanía Floral»;
  - el logo y las publicaciones de MACA («¿Cómo comprar?», pedidos, envíos, pagos y horario);
  - los audios y videos transcritos, y [E-007](../evidence/E-007-maca-process-reconciliation.md);
  - las [protopersonas](01-protopersonas.md), los [mapas de empatía](02-mapas-de-empatia.md), los [journeys](03-journeys.md) y las [historias de usuario](04-historias-de-usuario.md).

  Las fuentes privadas siguen en la carpeta privada. Este plan no copia precios, recetas, nombres de modelos ni datos personales.

## 1. Qué pasó y qué se conserva

**Diagnóstico.** La primera versión de la app (bloque C4) cumple la lógica, pero no cumple la experiencia que el deck prometió:
- no usa el logo, los colores ni las letras de MACA;
- habla como sistema («factor», «multiplicador», «unidad de receta», «vínculo», «dispositivo»);
- abre en una lista de materiales en vez de abrir en cotizar;
- no tiene fotos;
- obliga a llenar formularios donde el deck mostraba botones de − y +.

Para personas no técnicas que hoy batallan con una hoja de cálculo, esa app no ahorra tiempo y no la usarían.

**Causa.** En D-043 la app funcional sustituyó al prototipo separado. En ese cambio se perdió la referencia visual: los criterios de cada pantalla revisaron función y accesibilidad, pero nunca se compararon contra el deck ni contra el prototipo alfa. El perfil `ui` exige evidencia de *ground truth*, y la verdad visual nunca se nombró. Además, #42 prometía fotografías de los modelos y se cerró sin ellas.

**Qué se conserva.** Todo lo que no se ve:

| Pieza | Por qué sirve tal cual |
|---|---|
| Motor de precios (aritmética exacta, costo y referencias) | Validado al centavo contra cinco casos de MACA ([E-013](../evidence/E-013-calculation-validation-cases.md)) |
| Reglas de los datos (diccionario, catálogo, importación de la lista) | Independientes de la pantalla; 47 pruebas |
| Servidor de sincronización, cifrado, bloqueo y trabajo sin conexión | Probados (82 + 55 pruebas, revisión adversarial) |
| Repositorio del catálogo (guardar, desactivar, importar) | Las pantallas nuevas lo usan sin cambios de fondo |

**Qué se rehace.** Todas las pantallas, la navegación, los textos y la entrada a la app.

**Qué se corrige en el registro.** #42 se reabre hasta que los modelos tengan foto.

## 2. Los doce planes de un vistazo

| # | Plan | Entregable | Listo para | Cómo se ejecuta |
|---|---|---|---|---|
| 1 | Visión del producto | Visión, promesa diaria y métricas | 16 nov | Change de documentación A |
| 2 | Problemáticas de MACA | Inventario de problemas con evidencia y solución | 16 nov | Change A |
| 3 | Filosofía y lenguaje humano | Principios, guía de voz y glosario, con prueba automática de palabras prohibidas | 16 nov (guía) / 18 nov (prueba) | Change A y change B |
| 4 | Historias de usuario | Historias reescritas en palabras de MACA, mapa de historias y pantalla del deck por historia | 17 nov | Change A |
| 5 | Sistema de diseño MACA | Colores, letras, componentes y una pantalla «catálogo de componentes» | 18 nov | Change B |
| 6 | Escoger el diseño | Dos direcciones en pantallas reales; tú eliges | 17 nov | Change B (antes de construir) |
| 7 | Arquitectura y flujos | Navegación nueva y flujos con número de toques | 17 nov | Change A |
| 8 | Implementación poco a poco | Seis changes de producto en orden de valor | 18 nov – 15 dic | Changes B a G |
| 9 | Calidad de experiencia | Definición de terminado de experiencia de usuario y revisión «florista» | 16 nov | Change A |
| 10 | Validación con MACA | Guion de prueba, métricas y sesión del 2 o 3 de diciembre | 1 dic | #35, #23, #37 y #63 |
| 11 | Datos de demostración y catálogo real | Catálogo de prueba con fotos ficticias; carga real a cargo mío | 28 nov / 10 dic | Change C y #43 |
| 12 | Documentación para la tesis | Antes y después, decisiones y evidencias por plan | Continuo | Cada change |

## Plan 1 — Visión del producto

**Para qué:** que cada decisión responda a una sola pregunta: ¿esto ayuda a las floristas de MACA a cotizar más rápido y a no olvidar pedidos?

**Acciones:**
1. Escribir la visión en una frase: *«Que MACA responda una cotización en menos de un minuto desde su teléfono, y que ningún pedido se le olvide.»*
2. Escribir la promesa diaria con las palabras del deck: «Menos cuentas repetidas. Más tiempo para atender y preparar cada ramo».
3. Definir las métricas, medidas contra la línea base (#23):
   - tiempo para cotizar un ramo del catálogo (meta: menos de 1 minuto);
   - toques para llegar al precio (meta: 3 o menos);
   - pedidos olvidados en el piloto (meta: 0);
   - en la prueba de usabilidad, cuántas tareas logran sin ayuda (meta: 5 de 5).
4. Dejar claro lo que el producto **no es**: punto de venta, inventario, CRM o cobro (ya está en las [promesas](../01-promise-registry.md)).

**Entregable:** `docs/residencia/ux/00-vision.md`.

**Listo cuando:** la visión y las métricas están versionadas y cada change posterior cita la métrica que mueve.

## Plan 2 — Problemáticas de MACA

**Para qué:** diseñar contra los problemas reales, no contra una lista de funciones.

**Acciones:**
1. Inventariar los problemas a partir de los audios, los videos, las capturas y E-007, cada uno con su evidencia sanitizada:

| Problema | Lo que dicen o hacen hoy | Cómo lo resuelve la app | Lámina del deck |
|---|---|---|---|
| Cotizar es lento y repetitivo | El cliente pregunta «¿ya me lo pasas?» mientras ellas buscan el diseño y llenan la hoja | Elegir un ramo del catálogo y ver el precio sin capturar nada | 2, 4 y 6 |
| La receta vive en su cabeza | «Ya sabemos qué lleva», pero hay que contar cada vez | Cada ramo guarda su receta y su foto | 4 y 5 |
| El precio de la flor cambia por temporada | No mueven la hoja por miedo a olvidar regresarla | Precio de temporada por flor y aviso de precios desactualizados | 9 |
| Deciden el precio con criterio y cuentas mentales | Usan casi siempre «el 100 %» y bajan a mano para ramos sencillos | El precio al 100 % se calcula solo; ellas escriben el precio final y la app muestra la diferencia | 6 y 7 |
| Ramos «como este, pero con menos flores» | Lo cotizan a mano desde cero | Ajustar sin perder el original o guardarlo como modelo nuevo | 8 |
| El cliente da un presupuesto | Hoy no hay forma de buscar por monto | Cotizar por presupuesto, con dos caminos | 7 |
| Cotizan desde casa, sin la tablet | La hoja vive en un solo aparato | La app funciona igual en el teléfono, la tablet y la computadora | 3 |
| Las notas a mano dan flojera | Pegan notitas en el pizarrón de producción, cuando les da tiempo | Pedido con todo lo acordado y comprobante con folio | 11 y 12 |
| Se olvidan pedidos y confunden domicilios | Se acuerdan por casualidad o cuando el cliente escribe | Agenda Hoy, Mañana y Semana con avisos | 12 |
| Otra persona recibe el pago | Les avisan de palabra | Registrar el pago con quién y cuándo, y ver lo que resta | 12 |
| Las reglas de compra se repiten en cada chat | Mandan la publicación de «¿Cómo comprar?» | Reglas configurables que avisan sin bloquear | — |
| La hoja tiene errores sin que se note | Una fila tomaba el precio de otro insumo (E-013) | Cada línea se calcula desde su propia flor o insumo | — |

2. Vincular cada problema con una historia (plan 4) y una pantalla (plan 7).

**Entregable:** `docs/residencia/ux/06-problematicas.md`.

**Listo cuando:** cada problema tiene evidencia, solución, historia y pantalla, y ninguna pantalla existe sin un problema que la justifique.

## Plan 3 — Filosofía y lenguaje humano

**Principios** (cada pantalla se revisa contra ellos):
1. **Lo diario primero.** La app abre en «¿Qué vamos a cotizar?», no en un catálogo vacío ni en ajustes.
2. **Fotos antes que tablas.** Un ramo se reconoce por su foto y su nombre, como en su Instagram.
3. **Palabras de florería.** Ramo, flores, insumos, «¿Qué lleva este ramo?», precio al 100 %, anticipo, resta. Nunca palabras de sistema.
4. **Con el pulgar.** Botones de − y + para cantidades, botones de 56 px, nada que obligue a escribir si se puede tocar.
5. **La app calcula, ellas deciden.** La app sugiere el precio al 100 % y muestra las otras referencias; el precio final siempre lo deciden ellas.
6. **Lo técnico, invisible.** La sincronización, el cifrado y el dispositivo no se explican. Solo se ve un estado tranquilo («Todo guardado ✓», «Sin internet: se guarda aquí y se envía después»).
7. **Se ve como MACA.** Logo, azul, dorado, crema y letra con serifa; misma familia visual que el deck y su Instagram.
8. **Nunca un callejón sin salida.** Cada pantalla dice qué sigue, y cada error dice cómo arreglarlo en una frase.

**Guía de voz:**
- Tuteo cálido y frases cortas. Se valida con la elección del diseño (plan 6).
- Verbos de acción en botones: «Cotizar este ramo», «Enviar», «Apartar el pedido».
- Números como los dicen ellas: «$1,250», «medio paquete», «al 100 %».

**Glosario (palabra de sistema → palabra MACA):**

| No se usa | Se usa |
|---|---|
| Material / materiales | Flores e insumos |
| Modelo (en navegación) | Ramos (dentro: «modelo» solo donde el deck lo usa) |
| Factor, multiplicador | Precio al 100 %, al 80 %, al 75 % |
| Unidad de receta, medida | Tallos, piezas, pliegos, metros, paquetes (dentro de la cantidad) |
| Adicional sin factor | «Se cobra a su precio» |
| Vincular, vínculo, dispositivo | «Entrar con tu cuenta», «Este teléfono» |
| Sincronizar, pendientes por enviar | «Todo guardado ✓» o «Se enviará al tener internet» |
| Frase de acceso | «Tu clave secreta» (explicada una sola vez) |
| Registro, diccionario, validación | Nunca aparecen |

**Prueba automática:** una prueba en CI recorre los textos visibles de la app y falla si aparece una palabra prohibida. Así el lenguaje no se vuelve a desviar sin que nadie lo note.

**Entregables:** `docs/residencia/ux/07-filosofia-y-lenguaje.md` y la prueba `vocabulary.test.ts` en la app.

## Plan 4 — Historias de usuario

**Acciones:**
1. Reescribir HU-01 a HU-18 en palabras de MACA y agregar las del deck que faltan:
   - catálogo con foto;
   - «¿Qué lleva este ramo?» con − y +;
   - cambiar un ramo sin perder el original;
   - actualizar los precios de los ramos relacionados;
   - historial de cotizaciones con estados;
   - convertir en pedido en tres pasos.
2. A cada historia agregarle:
   - la **lámina del deck** que la respalda;
   - un criterio de experiencia (toques, tiempo, palabras), además de los criterios funcionales.
3. Armar el **mapa de historias**, con esta columna vertebral: recibir la solicitud → cotizar → compartir → apartar → pedido → preparar → entregar → cobrar. Las versiones se ordenan por valor:
   - **R1:** cotizar y compartir;
   - **R2:** pedido, pagos y comprobante;
   - **R3:** agenda, avisos y reglas.

**Entregables:** `04-historias-de-usuario.md` actualizado y `08-mapa-de-historias.md`.

## Plan 5 — Sistema de diseño MACA

**Base:** los colores del deck, el sistema «Artesanía Floral» del prototipo alfa y el logo.

| Token | Valor | Uso |
|---|---|---|
| Tinta | #2E4A63 | Títulos y texto importante |
| Azul MACA | #4A6D8C | Botón principal, navegación activa |
| Azul del logo | #7997B3 | Encabezado de marca, ilustraciones; texto blanco solo grande |
| Dorado | #C9A227 | Acentos, precios destacados, etiquetas; nunca texto chico (contraste 2.4:1) |
| Dorado oscuro | #755B00 | Texto dorado legible (6.3:1) |
| Salvia | #7A8B6F | Estados «listo», «entregado» y etiquetas botánicas |
| Crema | #F7F3EC | Fondo de la app |
| Papel | #FFFDF9 | Tarjetas y campos |
| Texto | #4A4A4A | Texto corrido |
| Suaves | #EAF2F7, #FBF2D3, #EDF2E9 | Fondos de avisos, de estados y de totales |

- **Letras:** *Libre Caslon Text* para títulos, nombres de ramos y precios, y *Plus Jakarta Sans* para todo lo demás. Las dos son gratuitas (licencia OFL) y se incluyen en la app para que funcionen sin internet.
- **Forma:** esquinas de 12 px, sombra única muy suave, botones de 56 px de alto y texto de 16 px como mínimo.
- **Componentes:**
  - encabezado con el logo;
  - tarjeta de ramo con foto, nombre y precio;
  - fila de receta con − cantidad + y su unidad;
  - resumen de dinero (total, anticipo y resta);
  - etiqueta de estado con los colores del deck;
  - línea de tiempo del pedido;
  - indicador de pasos 1·2·3;
  - opciones grandes (por ejemplo, Matutino o Vespertino);
  - aviso tranquilo;
  - estado vacío con una ilustración de las flores del deck;
  - barra inferior con icono **y** texto.
- **Accesibilidad:** contraste AA (el gris secundario se oscurece hasta cumplir 4.5:1), áreas táctiles de 48 px como mínimo y nombres accesibles en todo. TalkBack se prueba en el S21.
- **Movimiento:** se adoptan las reglas de la skill *charles-ux-animation* (principios de animación de Disney, leyes de UX y reglas de animación de interfaces), traducidas a React Native con Reanimated. Reanimated entra como dependencia en el change B.
  - Primero se decide **si algo debe moverse**. Lo que se toca muchas veces (el − y + de la receta) responde al instante, sin animación.
  - Duraciones en tokens:

    | Elemento | Duración |
    |---|---|
    | Respuesta al presionar | 100 – 150 ms, escala 0.96 |
    | Hojas y avisos | 200 – 300 ms |
    | Cambio de pantalla o elemento compartido | 300 – 400 ms |
    | Salidas | 20 – 30 % más cortas que las entradas |

  - Curvas:
    - entrada: `cubic-bezier(0.32, 0.72, 0, 1)`;
    - salida: `cubic-bezier(0.55, 0, 1, 0.45)`;
    - movimiento en el sitio: `cubic-bezier(0.77, 0, 0.175, 1)`;
    - resortes sin rebote para lo que sigue al dedo.
  - Solo se animan posición, escala y opacidad. Las listas entran escalonadas, de 30 a 50 ms entre elementos y solo los primeros seis. Nada bloquea el toque mientras se anima.
  - Respuesta antes de 400 ms. El indicador de carga aparece solo pasados 300 ms; un esqueleto, pasado 1 s. Al borrar se ofrece «Deshacer» durante al menos 5 s.
  - Celebración solo en momentos raros (el primer pedido entregado, por ejemplo), nunca en tareas de rutina.
  - Si el teléfono tiene activado «reducir movimiento», se apagan todas las animaciones y el resultado final es el mismo.
- **Anti «AI slop» (nada de aspecto genérico de IA):**
  - sin degradados morados, sin vidrio esmerilado y sin destellos ✨;
  - sin emojis como iconos, sin ilustraciones genéricas y sin tarjetas de métricas que no sirven para nada;
  - sin textos de relleno («Bienvenido a tu panel»).

  En su lugar:
  - la tipografía editorial y los colores de la marca;
  - las flores planas del deck como ilustración;
  - fotos de ramos;
  - textos escritos para MACA;
  - una retícula de 8 px con jerarquía deliberada.

  Cada elemento se gana su lugar o se quita.

**Entregables:**
- `product/app/src/ui/theme/` (tokens y letras) y `product/app/src/ui/components/`;
- una pantalla interna «Catálogo de componentes», que sirve como evidencia;
- `docs/residencia/ux/09-sistema-de-diseno.md`.

## Plan 6 — Escoger el diseño

**Para qué:** que el aspecto lo elijas tú con pantallas reales delante, no en abstracto.

**Acciones:**
1. Construir seis pantallas clave en dos direcciones, con el mismo sistema de diseño y en tamaño S21:
   - inicio para cotizar con las tres formas;
   - catálogo de ramos con fotos;
   - «¿Qué lleva este ramo?»;
   - cotización lista para compartir;
   - convertir en pedido;
   - seguimiento del pedido.

   Las dos direcciones:
   - **A, «Editorial del deck»:** fondo crema, títulos con serifa en tinta y acentos dorados. Es la más fiel al deck.
   - **B, «Marca del logo»:** encabezado azul del logo con el nombre en dorado, y tarjetas crema. Es la más cercana a su Instagram.
2. Mostrarlas lado a lado con la lámina del deck que les corresponde.
3. Tú eliges, y puedes mezclar. Si quieres, mandamos las dos imágenes a MACA por WhatsApp con una sola pregunta: «¿Cuál se siente más MACA?».
4. Registrar la elección como D-046, con su porqué.

**Listo cuando:** la dirección está elegida y registrada. Nada de las pantallas finales se construye antes.

**Resultado (26 de noviembre de 2026):** Ignacio eligió la **dirección B** (D-046). Las dos direcciones, con sus seis pantallas, están en la carpeta privada como referencia; la B es la verdad visual junto con el deck.

## Plan 7 — Arquitectura de información y flujos

**Navegación** (barra inferior con icono y texto):
- **Cotizar:** «¿Qué vamos a cotizar?» con las tres formas, más las cotizaciones en borrador.
- **Cotizaciones:** historial con estados (borrador, enviada, aceptada, rechazada, vencida) y búsqueda por ramo o cliente.
- **Pedidos:** agenda Hoy, Mañana y Semana, y el seguimiento de cada pedido.
- **Catálogo:** «Ramos», con fotos, y «Flores e insumos», agrupados en flores, follaje y surtido, insumos y adicionales.
- **Más:** mis precios (al 100, 80 y 75 %), reglas de compra, clientes, cargar mi lista de Excel, y cuenta y seguridad.

**Entrada a la app (primera vez):** bienvenida con el logo → crear la clave secreta, en una pantalla y con lenguaje humano → entrar con tu cuenta → el catálogo ya cargado. Como promete la lámina 15, la carga la hago yo.

**Flujos con meta de toques:**

| Flujo | Meta |
|---|---|
| Cotizar un ramo del catálogo hasta ver el precio | 3 toques |
| Compartir esa cotización | 2 toques más |
| Ajustar cantidades sin tocar el original | Solo − y +, sin teclado |
| Cotizar por presupuesto (dos caminos) | Escribir el monto y elegir un camino |
| Convertir en pedido | 3 pasos guiados, sin recapturar |
| Registrar un pago | 1 pantalla |

**Entregable:** `docs/residencia/ux/10-arquitectura-y-flujos.md` con los diagramas de flujo.

## Plan 8 — Implementación poco a poco

Cada bloque es un change SDD completo:

```text
issue -> DoR -> propose -> apply -> QA -> revisión adversarial -> DoD -> archive -> PR/CI/merge
```

Se sigue el gobierno proporcional de D-043, y cada change cumple además el plan 9.

| Change | Qué entrega | Láminas del deck | Fechas |
|---|---|---|---|
| `establish-maca-experience` (#110) | Plan, dirección B, sistema de diseño, prueba de vocabulario, catálogo con fotos y receta con − y + | 1 – 12 y 15 | 14 – 26 nov |
| `build-quoter` (#112) | Cotizar desde un ramo, ajustar receta y precio, elegir cliente, compartir e historial. Preparar el ensayo y las pruebas en teléfono | 4 – 10 | 27 nov – 1 dic |
| — Sesión con MACA | Prueba de usabilidad, línea base y congelamiento del alcance | — | 2 o 3 dic |
| `orders-and-follow-up` | Convertir en pedido en tres pasos, seguimiento con línea de tiempo, pagos y resta, comprobante con folio, agenda, avisos y reglas | 11 y 12 | 3 – 10 dic |
| Calidad, despliegue y piloto | Despliegue, carga real, piloto, ajustes, manual con el estilo del deck y capacitación | — | 8 – 18 dic |

Por presupuesto, ramo especial e imagen de referencia (#48, #49, #92) quedan para el siguiente incremento del cotizador. [Backlog y horas](../05-backlog-and-hours.md#plan-de-cierre-d-043).

**Ajuste del 26 de noviembre (gobierno proporcional, D-043):** los changes A, B y C se unieron en uno solo, `establish-maca-experience` (#110), porque comparten el sistema de diseño y la sesión con MACA está cerca. D y E se unen en el change del cotizador.

## Plan 9 — Calidad de experiencia y proceso de ingeniería

**Definición de terminado de experiencia de usuario** (se agrega a cada change con pantallas):
1. **Verdad visual:** captura de cada pantalla junto a su lámina del deck o del prototipo alfa, con cada diferencia justificada.
2. **Lenguaje:** la prueba de vocabulario pasa y los textos nuevos siguen la guía de voz.
3. **Toques:** la tarea principal cumple su meta del plan 7, medida en la captura del recorrido.
4. **Accesibilidad:** contraste AA, áreas táctiles y nombres accesibles.
5. **Prueba de pasillo:** tú haces la tarea principal en el S21 con un guion de 3 minutos y anotamos dónde dudaste.
6. **Revisión adversarial con mirada de florista:** además de la técnica, la revisión intenta refutar la pantalla desde la perspectiva de las floristas de MACA. ¿Entendería esto sin explicación? ¿Hay una palabra técnica? ¿Hay un paso que sobra?
7. **Evaluación heurística:** cada pantalla se revisa contra las 10 heurísticas de usabilidad de Nielsen y las leyes de UX que más pesan aquí:
   - Fitts: objetivos grandes y cerca del pulgar;
   - Hick y Miller: pocas opciones a la vez, grupos de 7 como máximo y formularios en bloques de 5 campos;
   - Jakob: convenciones de Android, como el botón de regreso y la hoja de compartir;
   - Doherty: respuesta en menos de 400 ms;
   - pico y final: el final de cada tarea deja claro qué pasó.

   Se registra cada hallazgo con su severidad.
8. **Movimiento y aspecto:** se cumplen las reglas de movimiento y la lista anti «AI slop» del plan 5. La verificación incluye:
   - ver cada animación al 10 % de velocidad;
   - interrumpirla a medio camino;
   - activar «reducir movimiento»;
   - probar con la red lenta.

**Evidencia:** las capturas de antes y después se generan con el mismo guion automático de hoy, en tamaño S21, y van a la evidencia de cada change. Así hay antes y después medibles.

**Decisión D-045:**
- el deck y el prototipo alfa son la verdad visual del producto;
- la app sigue sustituyendo al prototipo separado, pero ninguna pantalla se construye sin su referencia;
- esta decisión precisa D-043.

## Plan 10 — Validación con MACA

**Mínimas preguntas** (D-027): solo una opcional por WhatsApp (plan 6) y la sesión ya prevista.

**Sesión del 2 o 3 de diciembre (#35, #23, #37).** La persona que facilita la sesión prepara la hoja, la app, el cronómetro y los datos ficticios antes de empezar. Las floristas resuelven los mismos cinco encargos desde un ramo, primero con la hoja y luego con la app; pueden repartírselos o hacerlos una sola, según su tiempo, y se anota quién resolvió cada uno. La persona facilitadora lee cada encargo de la misma forma y registra el resultado. Las fichas y los ramos del ejercicio proceden del [catálogo de demostración](../evidence/catalogo-demo-cotizador.md).

| Encargo | Qué se observa |
|---|---|
| Rosas pastel y lisianthus, receta normal | Encuentra el ramo y llega al precio al 100 %. |
| Girasoles y manzanilla, con dos girasoles más | Ajusta la cantidad de la cotización. Al terminar se comprueba que el ramo conserva la receta original. |
| Rosas rojas y eucalipto, tamaño «Grande» | Encuentra el tamaño y comprueba las cantidades duplicadas. |
| Tulipanes amarillos y ruscus, con precio de temporada | Aplica temporada y llega al precio final del encargo. |
| Silvestre de lavanda, con descuento y cliente ficticio | Escribe el precio acordado, agrega el motivo, elige el cliente y prepara la tarjeta para compartir. |

1. Cronometrar los cinco encargos con su hoja como línea base (#23) y repetirlos con la app, sin indicaciones durante el recorrido (#35). Iniciar al terminar de leer el encargo, con la hoja o la app abierta en su pantalla inicial. En los primeros cuatro, detener al anotar el precio final. En el quinto, detener cuando el mensaje esté listo para el mismo destino de prueba en ambos métodos.
   Desde el 4 de diciembre de 2026 la medición ya no se hace en esta sesión: cada florista cronometra sus casos con un formulario, en dos tandas, con los mismos extremos ([#23](https://github.com/IgnacioBarEsp/maca-cotizador/issues/23), [D-050](../03-decisions.md#medición-de-la-hipótesis-7-de-diciembre-de-2026)). Este paso queda como antecedente. El 11 de diciembre de 2026 se canceló el cronometraje ([D-052](../03-decisions.md#cierre-sin-cronometraje-11-de-diciembre-de-2026)).
2. Usar una fila por encargo y método. Registrar duración, finalización, errores y correcciones. Contar los toques en la app y anotar aparte dudas e intervenciones. Comparar tiempos y errores de cada pareja y resumir el resultado de los cinco encargos. [CA-SES-01](../11-acceptance-criteria.md).
3. Después de medir, revisar la vigencia de 3 días, el anticipo que aparece en la tarjeta, la opción de guardar con o sin motivo al quedar por debajo de la referencia más baja y el cliente obligatorio. Preguntar «¿La usarían mañana?» y anotar su motivo. [Guía de preguntas](<../guia/02 PREGUNTAS PARA MACA.md>).
4. Confirmar retención, cuenta Apple, cuentas del negocio y tablet. Registrar acuerdos, próximos pasos de la sesión de cuentas y el alcance acordado (#37). [ADR-001](../08-architecture-decision.md).

**Piloto (diciembre):** uso real con su catálogo y una revisión corta a mitad del piloto.

**Entregable:** guion de prueba, hoja de registro y `E-0xx` con los resultados.

## Plan 11 — Datos de demostración y catálogo real

- **Demostración:** un catálogo ficticio que se vea como MACA (ramos con foto, nombres inventados y precios redondos) para las capturas, la prueba de pasillo y la sesión. Las fotos se generan o se toman de bancos con licencia libre; nunca son de MACA en el repositorio.
- **Catálogo real:** cargo sus ramos, recetas, fotos y precios en sus cuentas después del ensayo de restauración (D-039, #43).

## Plan 12 — Documentación para la tesis

Cada plan deja un documento en `docs/residencia/ux/`, y cada change deja su evidencia `E-0xx` con capturas de antes y después. Las capturas del 14 de noviembre quedan como el «antes» y como una lección aprendida del proceso: cómo se detectó la desviación y cómo se corrigió. Cuando llegue la plantilla de la tesis, se acomoda este material en sus secciones.

## Calendario

Ajustado el 27 de noviembre de 2026 con el flujo de #112 y las pruebas necesarias para la sesión. [Backlog y horas](../05-backlog-and-hours.md#plan-de-cierre-d-043).

| Semana | Qué se termina |
|---|---|
| 14 – 26 nov | Plan aprobado; capítulo I de la tesis; dos direcciones de diseño; Ignacio elige la B |
| 26 nov | Sistema de diseño B, catálogo con fotos y receta con − y + (#110) |
| 27 nov – 1 dic | Cotizador #112 y catálogo ficticio. QA ya verificó dos cuentas en la API y la CPU del Worker. Completar el ensayo autenticado con navegador y Galaxy S21 |
| 2 o 3 dic | [Cinco encargos desde un ramo](#plan-10--validación-con-maca), con la hoja y la app, y revisión de los valores precargados con las floristas |
| 3 – 10 dic | Pedidos, seguimiento, pagos, comprobante y agenda |
| 8 – 18 dic | Despliegue, carga real, piloto, manual, capacitación y entrega |

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Rediseñar cuesta tiempo que el calendario no tiene | La lógica se reutiliza; el sistema de diseño acelera cada pantalla siguiente. Se ordena por valor (D-024): cotizar primero |
| El diseño elegido no convence a MACA | Pregunta opcional por WhatsApp antes de construir y prueba de pasillo en cada change |
| Volver a desviarse del deck | Verdad visual, prueba de vocabulario y revisión con mirada de florista como requisitos de terminado |
| Fotos pesadas en el teléfono | Fotos comprimidas, con límite por ramo (ya previsto en D-044) |
| El dorado y el azul del logo tienen poco contraste | Reglas de uso del plan 5 |

## Lo que necesito de ti

1. Aprobar este plan, o decirme qué cambiarías.
2. El logo original en PNG o SVG, si lo tienes. Si no, trabajo con el JPG.
3. Elegir la dirección de diseño cuando te mande las pantallas (plan 6).
4. Tener el S21 a la mano para las pruebas de pasillo.
