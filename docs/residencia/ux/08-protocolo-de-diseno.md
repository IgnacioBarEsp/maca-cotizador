# Sistema de diseño de MACA

> **v2, 14 dic:** auditoría adversarial (14 hallazgos). Los mínimos se corrigen antes de elegir y las excepciones
> compiten; anchos de P-42; contraste por par; roles semánticos; proceso proporcional; crítica independiente; pruebas
> de conducta frente a pruebas de forma; lugar de la acción por complejidad; secciones nuevas de estados, acceso,
> íconos e imágenes, movimiento y temas.

Es la única fuente para diseñar o cambiar algo visible de la app. El contrato visual ([07](07-contrato-visual.md)),
los aprendizajes de #121 ([09](09-aprendizajes-121.md)) y las reglas de calibración R1 a R28 son historia: explican
cómo se llegó aquí y no se leen para diseñar. La landing está cerrada (#195) y sus notas viven en `landing/README.md`.

**Alcance v1.18 (21 diciembre de 2026).** El HTML final v1.18, elegido por Ignacio el 21 de diciembre de 2026, es la
referencia visual y de comportamiento de la **Web** y manda sobre lo desplegado, v1.17, las guías y las alternativas
en alcance WEB (D-064). D-046 queda sustituida para WEB, no es una mera precisión. El HTML v1.17 es la línea base de
lo ya construido; las piezas en tránsito entre ambos no son canon nuevo. El diseño vencedor es el HTML final: no se
abren variantes para revisar el canon ahora; cada cambio visible posterior conserva su revisión de diseño de 08. Este
documento registra los recados de producto resumidos en #596 sin duplicar el canon completo ni adjuntar entregables
privados. El canon de folio de la landing rige la consulta pública, no el talón ni el folio interno.

**Gana la mejor variante, no la más obediente (#227).** Estas reglas son el punto de partida, no un techo. Se elige la
variante que mejor resuelve la tarea según:
- las cuatro preguntas;
- cómo lo resuelven los mejores de la industria (Apple, Material y apps premiadas);
- las críticas externas, que pesan más que la costumbre de la casa: otras IAs y expertos.

Si la variante de la casa es la mejor, se elige esa. Si la mejor rompe una de las diez reglas o un patrón, es una
**excepción justificada** y compite igual: su fila de la galería dice alcance, motivo y evidencia, y si vale para toda la
app la regla se reescribe (`[Global]`). Si una prueba de forma de `designContract.test.ts` fijaba la costumbre, se
sustituye en el mismo change (paso 6). Dos cosas no compiten: **los mínimos y las cuatro preguntas se corrigen siempre
antes de elegir.** Margen, objetivo táctil, contraste y texto al 200 % son accesibilidad; una variante que falla uno se
corrige y se captura otra vez antes de compararla. Una justificación solo responde a la pregunta de alcance (un patrón
fuera de su sitio): nunca vale para dejar un hueco muerto, una acción lejos del dato, un símbolo ambiguo ni una pieza
ajena a la familia. **Ninguna excepción quita la reversión de un borrado o de un pago ni la confirmación de lo
irreversible** (regla 9). Un borrado nuevo necesita reversión: la confirmación sola se acepta solo para lo irreversible
por naturaleza, y se anota como deuda. Deuda heredada, exclusiva de «Borrar de este teléfono y entrar» (P-43): no tiene
Deshacer cuando no hay copia, y la mitiga su confirmación en la ventana de la casa, que nombra lo que se borra; no es
precedente. Las reglas de forma, los patrones y las pantallas de referencia admiten excepción justificada. En cambio,
sí detienen el trabajo los mínimos, las cuatro preguntas, la reversión y la confirmación, la evidencia y la fila de la
galería antes de programar, y un Blocker o un Major abierto.

## 1. Roles, tokens y mínimos

Los valores viven en `product/app/src/ui/theme.ts`. Un prototipo usa esos tokens por su **rol**, no por su color. Puede
proponer un rol nuevo junto con su variante, con su valor en cada tema implementado (§9) y sus pares medidos; si se elige, entra a
`theme.ts` en el mismo change.

| Rol | Token (Día) | Uso |
|---|---|---|
| Superficie | `cream` `#F5F1EA` | Toda pantalla, hoja o globo |
| Papel | `paper` `#FFFDF9` | La tarjeta que recibe la clienta y la barra de pestañas |
| Tinta | `ink` `#2E4A63` | Títulos, nombres, cifras y acciones |
| Acción que conserva | `blue` `#4A6D8C` | «Conservar», «Cancelar» y las acciones de texto sobre la superficie |
| Contenido / secundario | `text` `#4A4A4A` / `muted` `#5E6873` | Contenido / dato secundario |
| Divisor | `line` `#D9DAD7` | Divisor fino y trazo de la cinta |
| Campo | `fieldLine` `#7D8A96` | La línea bajo un campo |
| Editable | `clientEditable` `#7D8A96` | El lápiz de lo editable (regla 7) |
| Selección | `priceSelected` `#F1E5C3` | La fila elegida de Precios y descuentos; su texto y sus acciones van en `ink` |
| Acento | `gold` `#C9A227` / `goldText` `#755B00` | Elegido, pagado o hecho (regla 5); `goldText` cuando es texto |
| Foto | `photo` `#EFE5D8` | El marco de una foto mientras no está |
| Carga | `skeleton` `#E3D6C4` | El bloque del skeleton sobre el marco (P-14) |
| Interruptor apagado | `switchOff` `#6F7C89` | La pista de un interruptor apagado |
| Peligro | `danger` `#9B2C2C` | Errores y cancelaciones |
| Tonal | `tonal` `#EAE3D6` | El relleno de un botón apagado y de una opción sin elegir |
| Hecho | `sage` `#2F6B4F` | La palomita de «Guardado» y las palabras «Pagado», «Quedará saldo» y «ganas» |
| Cifra | `figure` `#1C2630` | Toda cifra de dinero. En Oscuro es la tinta |
| Filete | `rule`, el de la línea del campo, `#8E8474` | Los dos filetes de la fila que lleva a otro lugar |

En el sistema base (`src/ui/system/tokens.ts`) `sage` se llama `salvia`; la etiqueta del botón apagado es `offLabel`.

La serif es Libre Caslon Text 400. La sans es Libre Franklin en 400, 500 y 600 (SIL OFL 1.1); sustituye a Plus Jakarta Sans en la app, y la landing conserva la suya.

| Letra | Tamaño | Papel |
|---|---|---|
| Serif `display` | 28/33 | El nombre de lo que se ve: el título |
| Serif `bigPrice` | 32/38 | La cifra protagonista |
| Serif `title` | 22/28 | Una cifra dentro de una hoja o de una fila de pagos |
| Serif `heading` | 18/24 | Un nombre en una fila, o el paso que avanza |
| Sans `body` | 15/22 | Contenido, opciones y datos |
| Sans `small` | 13/19 | Dato secundario bajo una fila |
| Sans `strong` | 15, peso 600 | «‹ Atrás», las filas de acción y el nombre de un interruptor |
| Serif `button` | 17/22, peso 400 | La etiqueta de un botón lleno: principal, destructivo, apagado y ocupado |
| Sans `action` | 16, peso 500 | El botón secundario, con su raya, y la acción de texto suelta |
| Sans `state` | 13, peso 600 | La palabra del estado de un pedido, junto a su glifo |

**Un dato, una letra.** La serif con cifras tabulares es para la cifra que va sola: el dinero, «× 2.60» y la columna de horas de la agenda. Toda cifra dentro de un texto va en la letra de ese texto: «Al 100 %», «D1-0002», «4 tallos», «hoy 11:20 a. m.». Libre Franklin no trae cifras tabulares: ninguna cifra en sans se alinea en columna ni cambia en vivo. El peso 700 deja de cargarse.

**El color va en la palabra, nunca en la cifra.** La cifra de dinero usa `figure`. «Falta» y «por cobrar» van en `goldText`; «Pagado», «Quedará saldo» y «ganas», en `sage`.

La escala es de partida: un papel nuevo se propone igual que un rol de color.

**Mínimos** (se miden en cada variante, antes de elegir):
- **Margen:** 20 en el contenido.
- **Objetivo táctil:** 48.
- **Radios:** en el kit v1.18 los radios efectivos son control 10, botón 14, tarjeta/superficie 18 y hoja 24 (solo esquinas de arriba). El espaciado usa la rejilla de 4 px y el radio de control de 4 px pertenece al legado v1.17, no al kit v1.18.
- **Espaciado y tipografía:** rejilla de espaciado en 8 pasos de 4, 8, 12, 16, 20, 24, 32 y 40 px y escala tipográfica de 9 pasos de 32, 28, 22, 20, 17, 16, 15, 13 y 12 px. La cápsula queda solo en la pestaña elegida de la barra; **sin píldoras en la web del taller**, con excepción explícita para la consulta pública temática de la landing.
- **Selección (v1.18):** trazo dorado en lo elegido; en listas, el círculo pasa a estrella solo al elegir, como señal de selección independiente del indicador visual de estado. El dorado refuerza y nunca sustituye el texto, la leyenda ni el contraste.
- **Contraste por par.** Cada par de primer plano y fondo se valida sobre su fondo real (superficie, papel, selección,
  foto) en cada tema implementado (hoy, Día): texto ≥4.5:1; indicador, borde de control o ícono que lleva un estado ≥3:1. Medidos en Día:
  `gold` sobre crema 2.15:1, nunca solo; `fieldLine` sobre crema 3.14:1; sobre `priceSelected`, `ink` 7.35:1, `muted`
  4.52:1 y `blue` 4.34:1 (no pasa: ahí se usa `ink`). El dorado sobre la selección solo refuerza. Del sistema base (P-53): etiqueta del botón lleno, `paper` sobre `ink`, 9.08:1, y sobre `danger`, 7.41:1; glifo de estado en `ink` 8.2:1; `goldText` 5.73:1, `danger` 6.68:1 y `sage` 5.59:1 sobre crema. Sobre `tonal`, `muted` da 4.44:1 y no pasa: la etiqueta del botón apagado usa `#525C66`, que da 5.34:1. `figure` da 13.62:1 sobre crema y 15.1:1 sobre papel; sobre el extremo oscuro del fondo (`#F0EADF`), el peor texto da 5.26:1; el filete da 3.27:1.
- **Texto al 200 % efectivo** (escala del sistema o del navegador): nada se corta. La barra inferior y el riel también se
  prueban así: se permite reflujo, más altura o una navegación adaptada, siempre con los rótulos completos, el foco
  visible y objetivos de 48. **Incumplimiento conocido:** la barra y el riel limitan hoy sus rótulos a 1.2×
  (`ONE_LINE_MAX_SCALE` en `kit.tsx`); seguimiento en #392 y en la fila P-42 de la galería.
- **Anchos (P-42; v1.18).** En la Web v1.18, desde 851 px hay barra superior única de escritorio. Clientes se muestra con lista y ficha lado a lado desde 1100 px; a 1024 px se compone dentro del ancho, sin constituir un nuevo breakpoint de navegación. El efecto visual es el mismo en escritorio. Mientras un change no aplique v1.18, la base P-42 conserva su medida (barra inferior bajo 1024 px; desde 1024 px, riel a la izquierda con margen exterior 16, columna de 720 px y centrada desde 1160 px) y los mínimos de esta sección.

Detalles de la casa (`product-experience`): fecha «8 de diciembre», con el año solo si no es el actual; hora «11:17 p. m.»;
comillas «»; singular con 1; ninguna cifra sola en su línea.

## 2. Diez reglas

Son diez como máximo. Una regla nueva reemplaza a otra o se funde con ella.

1. **Una tarea y un protagonista.** El título nombra lo que se ve. Lo más grande es el dato que responde «¿qué es?» o «¿cómo va?».
2. **Papel con luz.** Se agrupa con aire. Sin cajas ni fondos tenues. El fondo es papel: un degradado vertical leve y un grano fijo, sin movimiento. La sombra es solo de lo que flota sobre el contenido (hoja, barra inferior, pie de acción, botón lleno y foto), teñida de tinta y con una sola luz desde arriba; en Oscuro no hay sombra ni cambio de tono, hay un filete. El contenido nunca lleva sombra. Divisores solo entre 4 filas iguales o más; la excepción es la fila que lleva a otro lugar, entre dos filetes (P-53).
3. **Dos letras, dos papeles.** La serif nombra: títulos, ramos, clientas, cifras y el paso o la fila que lleva a otro lugar por su nombre. La sans dice todo lo demás: lo que la florista escribió, los datos y las acciones de texto. La etiqueta de un botón lleno va en serif (P-53, elegido por Ignacio). Sin negritas en el contenido.
4. **La acción pesa menos que el dato y vive junto a lo que mueve.** Texto, o texto con una raya fina debajo. El contorno ya no se usa en botones. Lleno en la acción principal de una hoja o de una pantalla, una sola a la vista. Nunca sola al fondo, después de un hueco.
5. **Un dorado, con significado:** elegido, pagado o hecho. El moño es la firma de la casa: corona Ajustes y marca un logro o una relación (tabla 3). Nunca adorna una pantalla de trabajo.
6. **Un símbolo, un significado.** En una pantalla, cada forma dice una sola cosa (§7).
7. **Editable es el lápiz al final, sin subrayado,** solo en lo que se cambia seguido. La raya fina bajo un texto significa botón secundario (P-53). Se edita ahí mismo, con su misma letra.
8. **Palabras de florista, pocas.** Una idea por línea, ninguna línea de ayuda y nada repetido. Se explica con un dato.
9. **Cada acción en su lugar, por complejidad, espacio y recuperación,** no por número de campos. Sobre el dato: un cambio corto y reversible, o expandir en contexto. En una hoja: una captura breve que cabe con el teclado abierto y el texto al 200 %. En otra pantalla: trabajo largo, que pide espacio o que cuesta rehacer. Deshacer antes que confirmar, con lo usual ya puesto: un borrado nuevo se revierte; se puede confirmar además lo grave y reversible (como cancelar un pedido), y lo irreversible por naturaleza se confirma sin Deshacer, anotado como deuda. Se verifica teclado, foco, cierre y retorno al control de origen.
10. **Mostrar no mueve el esqueleto.** Lo que se abre va encima y se cierra de forma obvia: un globo anclado a su control para leer algo breve, una hoja para capturar y la ventana de la casa, nacida de su control, para confirmar. Solo expandir en contexto, a pedido de la florista, empuja lo de abajo.

## 3. Patrones y su alcance

Un patrón se usa donde dice «Sí». Usarlo en otro lugar es una excepción justificada: compite con las demás variantes y su
fila de la galería dice alcance, motivo y evidencia. Parecerse a otra pantalla no es razón para copiarle una pieza.

| Patrón | Sí | No |
|---|---|---|
| Cinta de pie con etapas | El detalle de algo que avanza (pedido, cotización) | Listas y formularios |
| Paso-acción (círculo de tinta y nombre en serif) | Avanzar una etapa dentro de la cinta | Confirmar una hoja o un formulario |
| Círculo que se llena (vacío, un cuarto, medio, tres cuartos, lleno; punteado si se canceló) con su palabra | El estado de un pedido: agenda, detalle, comprobante y escritorio | Pagado y falta (lo dice el texto), elegir una opción, o un punto suelto de adorno o de aviso |
| Fila con check de tinta | Elegir una entre pocas opciones | Mostrar un estado |
| Fila en selección (`priceSelected`, texto en `ink`) | La fila elegida de Precios y descuentos | Cualquier otra selección |
| Fila de íconos Escribir, Llamar, Cotizar | La ficha de la clienta | Pedidos y cotizaciones |
| Globo anclado | Leer algo breve, como la nota de la tarjeta | Capturar datos |
| Hoja corta | Una captura breve sin salir, como un pago (regla 9) | Leer o navegar; nunca una sobre otra |
| Ventana de la casa | Confirmar salir sin guardar o algo irreversible, nacida del control que la abrió | Capturar datos o leer |
| Botón lleno a lo ancho (radio 4, etiqueta en serif) | La acción principal de una hoja o de una pantalla de trabajo, en su pie | Dos llenos a la vista |
| Botón secundario: texto con raya fina de 1 px en tinta | La segunda acción, junto al lleno o sola en una fila; también el atajo «Completar anticipo» bajo el campo del importe | Enlaces, datos editables y títulos |
| Botón apagado: relleno tonal, etiqueta secundaria y su causa escrita debajo | Una acción que todavía no se puede hacer | Datos de solo lectura; nunca sin su causa |
| Indicador de guardado: glifo de trazo y texto, sin fondo | La cabecera de las raíces, el riel, Ajustes y «Guardado y avisos» | Cápsulas, puntos de color y fondos tenues |
| Fila entre filetes: sin relleno, un filete arriba y otro abajo, flecha a la derecha | Una fila sola que lleva a otro lugar: la ficha del ramo en el editor y el aviso «N cotización aceptada por apartar» | Filas de una lista, datos sin destino; nunca con punto ni con franja de color a un lado |
| Sombra de lo que flota | Hoja, barra inferior, pie de acción, botón lleno y foto de ramo | Tarjetas, filas, campos y cualquier contenido |
| «+» al final de la lista | Agregar una fila igual a las demás | Otra acción |
| Regla graduada | Elegir el porcentaje en Calcular porcentaje | Otros números |
| Listón de conversión | La ficha de la clienta: cuántas cotizaciones se volvieron pedido | Otra cifra o adorno |
| Foto del ramo arriba | El detalle de un ramo o de un pedido | Adorno en otras pantallas |
| Menú ⋮ arriba a la derecha (P-33) | Las acciones raras de toda una ficha, como dejar de ofrecer o borrar un ramo; cada una abre la ventana de la casa nacida del ⋮ | La acción principal o frecuente, guardar, la acción de una sola fila, listas y pantallas de utilidad |
| Moño | Bajo el título de Ajustes, Ayuda, Preferencias y Reglas; al cerrar la cinta de un pedido convertido; junto a «Clienta de casa» | Divisor o adorno en pantallas de trabajo |

**Piezas v1.18.** En la web del taller no se usan píldoras; la excepción explícita es la consulta pública temática de
la landing. La selección se marca con trazo dorado y, en listas, con el círculo que pasa a estrella solo al elegir,
independiente del indicador visual de estado. Toda hoja nace del control que la abre y, al cerrarse, devuelve el foco
a ese control.

## 4. Cómo se diseña

**Proceso proporcional.** Un **ajuste** cambia un valor, un texto o una alineación, sin tocar flujo, alcance ni riesgo:
lleva revisión breve, con captura de antes y después a 360 × 800 (y al 200 % si toca texto), las cuatro preguntas, cada una
en su fila de la «Revisión visual» (el gate lo exige), y los mínimos medidos. Un cambio **estructural** (dónde vive un dato o una acción, un flujo, un patrón fuera de su
alcance, un estado nuevo, un rol nuevo) sigue los pasos 0 a 6. Ante la duda, es estructural.

0. **Antes de dibujar:** ¿se arregla con un dato o un nombre? Después, el modelo mental de las floristas en 3 líneas, con su fuente.
   - La pantalla se ubica primero en su flujo de [10 Flujos](10-flujos.md); si el flujo no existe, se escribe antes (#219).
1. **Ronda 1, estructura.** Dos o tres soluciones distintas para esta tarea: dónde vive cada dato y dónde pasa la acción. Sin clones de otra pantalla y sin versiones malas a propósito.
2. **Mirar antes de mostrar.** Se captura a 360 × 800 y se mira la imagen junto a las pantallas de referencia. Cuatro preguntas:
   - ¿Hay huecos muertos o acciones lejos de lo que mueven?
   - ¿Algún patrón está fuera de su alcance, y si lo está, se justificó?
   - ¿Algún símbolo significa dos cosas?
   - ¿Se siente de la misma familia que Clientes y Precios y descuentos?
   Lo que falle en las cuatro preguntas, y cualquier mínimo de §1, se corrige siempre y se captura de nuevo antes de
   elegir. Una justificación solo pasa la pregunta de alcance; las otras tres no admiten excepción.
3. **Se elige y queda a la vista.** Por defecto elige el agente, por delegación: la recomendada, después de las cuatro
   preguntas y, si el cambio es estructural, de una **crítica independiente** (otra IA o un experto, en contexto limpio, sin la recomendación del
   agente); un ajuste lleva la revisión breve de arriba. Sus hallazgos quedan registrados con su clase (Blocker, Major, Minor, Question) y lo que se hizo con cada uno.
   Toda elección entra en la [galería](11-galeria.md) con su número fijo (P-NN), sus variantes, las críticas y el porqué;
   la fila nombra **exactamente** la variante elegida (letra y ronda, como «A′» o «B-R2») y enlaza su evidencia. El gate
   de archivo (`residency:state:check`) solo comprueba que la «Revisión visual» tenga una fila por pregunta con celdas no
   vacías (acepta «—»), diga quién eligió y, en las delegadas, cite un P-NN con fila en la galería; la calidad de las
   respuestas, la ronda, la evidencia y la crítica las juzga el revisor. Ignacio la cambia cuando quiera («P-05: la C»); si ya eligió, manda su elección.
4. **Ronda 2, pulido.** Lo que pidió la crítica y lo que falló, con cambios que se notan, hasta resolver los Blocker y
   Major; los Minor se registran. **No se programa con un Blocker o un Major abierto:** si el pulido no los cierra, se vuelve a la ronda 1 o se
   elige la variante más simple, que también pasa su crítica y cierra los Blocker y Major que le apliquen; la otra
   queda de respaldo en la galería.
5. **Cada corrección lleva etiqueta.** `[Local]` se anota en el archivo de esa pantalla. `[Global]` reemplaza a una de las diez reglas. Ante la duda, es local.
6. **Se programa solo lo elegido.** La revisión adversarial lleva sus dos mitades; la de diseño usa las cuatro
   preguntas y los mínimos. La evidencia de un change `ui` lleva una fila «Revisión visual» con las cuatro preguntas
   respondidas y «Elegido por Ignacio» o «Elegido por delegación» con su número de galería (P-NN).
   `designContract.test.ts` tiene dos clases de pruebas. Los **invariantes** de accesibilidad y conducta (objetivos,
   contraste, texto sin cortes, fechas, foco, reversión) no se quitan. Las **regresiones de forma**, ligadas a una
   P-NN, fijan una elección: si gana otra variante, se sustituyen en el mismo change, con su P-NN, y la cobertura de
   conducta se conserva.

`npm run design:cold-open` es un diagnóstico opcional. No bloquea un turno ni un archivo.

## 5. Estados

Todo lo que carga, se vacía o falla se diseña con su pantalla, no después.

- **Vacío, en tres casos distintos.** Vacío inicial: qué va aquí y cómo empezar, con la acción junto. Sin resultados: qué
  se buscó y cómo quitar el filtro. Sin cuenta: qué vive en la cuenta, con «Entrar» y la forma de seguir aquí (P-31).
  En v1.18 los vacíos se dibujan además de explicar qué va y cómo empezar.
- **Carga.** Reserva el espacio final: nada salta cuando llega. Skeleton solo si anticipa la forma del contenido (P-14:
  marco quieto primero, pulso solo en esperas largas); si no, una línea de estado. Sin spinners repetidos.
- **Error.** Dice qué pasó y qué hacer, junto a lo que falló, y conserva lo escrito.
- **Avisos breves.** Un aviso que pide actuar va junto al dato que lo provoca. Los demás son de baja prioridad: no tapan la acción, no llevan lo único que importa y el lector de pantalla los anuncia.
- **Deshacer y confirmación.** Deshacer se ofrece para borrados y acciones que mueven dinero, junto al dato, de preferencia, o en un snackbar con tiempo suficiente y alcanzable con teclado; lo irreversible pide confirmación antes de ejecutarse. Deshacer y confirmación no son sustitutos intercambiables.
- **Estado del pedido.** En el legado P-53 es glifo más palabra, sin caja: un círculo de 16 que se llena por cuartos y la palabra en tinta; «Cancelado» lleva el trazo punteado. En v1.18 los estados se leen con texto o leyenda: amarillo apartado, azul armando, verde listo, lila en camino y crema entregado; el color nunca es la única señal. La palabra lleva el significado; el glifo es decorativo para el lector de pantalla. El círculo→estrella de las listas es selección al elegir, no el indicador visual de estado.
- **Guardado y dinero.** El indicador usa una lista cerrada de textos, cada uno con su glifo y sin fondo: neutro si no hay nada pendiente, ocre si algo espera y `danger` si pide resolver. «Sin anticipo» es texto en ocre. Ningún glifo del indicador es un círculo.

## 6. Acceso

Entrar, recuperar la cuenta y seguir sin cuenta son tres caminos con nombre propio; ninguno se esconde en otro. «Entrar»
puede ir lleno como primario (P-32). Lo de este teléfono se lleva a la cuenta solo con una elección clara (P-43). Se
comprueba con teclado, autocompletado de correo y contraseña, «Mostrar» y recuperación, con el texto al 200 %. Aquí se permite la ayuda necesaria (qué pasa con lo de este teléfono, cómo recuperar),
aunque la regla 8 pida pocas palabras.

## 7. Íconos, fotos e ilustraciones

- **Íconos.** Con rótulo visible, salvo el ⋮ (P-33), que lleva nombre accesible, y los decorativos, que se ocultan
  al lector de pantalla. Relleno o contorno solo si aclara la selección (relleno = elegido) o el avance de un pedido (el círculo de estado, P-53 legado), no como adorno. En v1.18 todo detalle iconográfico que comunica algo lleva nombre accesible; los decorativos se ocultan al lector de pantalla.
- **Fotos e ilustraciones.** Cada una tiene un propósito, un texto alternativo (o se marca decorativa), un respaldo si no
  carga y cuidado de privacidad: sin datos de clientas ni caras sin permiso. En zonas de trabajo, fotos reales del
  taller antes que imágenes generadas por IA.

## 8. Movimiento

El movimiento responde a un toque o explica un cambio de lugar; nunca adorna. En la Web v1.18 usa los tiempos de
120, 180, 220, 260, 400 y 800 ms y las curvas de `motion` en `theme.ts` cuando existan. Con movimiento reducido se
mantienen señales estáticas y se limitan los efectos; nunca se quitan las salvaguardas de la regla 9: Deshacer para
borrados y acciones que mueven dinero, y confirmación antes de lo irreversible. Los mínimos accesibles de §1 se
preservan también con movimiento reducido. La háptica es opcional y siempre va con una señal visible.

## 9. Temas

Se declaran dos temas: **Día** (los valores de §1) y **Noche** (el «Oscuro» de documentos anteriores). Cada rol tiene
un valor semántico por tema, y cada par se verifica sobre los fondos reales de ese tema; los mínimos de contraste de §1
se cumplen en ambos. El change que programe un tema define cada rol en `theme.ts` y adjunta la medición de sus pares.
Solo se miden los temas implementados: un cambio en Día no obliga a inventar valores de Noche.

## Pantallas de referencia

Ayuda, Preferencias, Calcular porcentaje, Precios y descuentos, Clientes, la ficha de la clienta y el detalle del pedido
(pantalla 1). Son ejemplos del ambiente, no reglas: se pueden criticar y mejorar, igual que las 6 capturas de ejemplo de Ignacio.

## Notas locales

Una nota local vale solo para su pantalla. Si un caso se repite en 3 pantallas, entra como regla y sale otra.

- **Ficha de la clienta:** la nota que escribió la florista va en sans (#216, decisión 5; en la app desde #250).
