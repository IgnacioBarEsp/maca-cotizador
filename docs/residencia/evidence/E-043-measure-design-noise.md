# E-043 — La vara medida: el ruido de cada pantalla contra las 6 del S21 (#214)

- **Fecha:** 9 de diciembre de 2026.
- **Issue:** [#214](https://github.com/IgnacioBarEsp/maca-cotizador/issues/214).
- **Change OpenSpec:** [2026-12-09-measure-design-noise](../../../openspec/changes/archive/2026-12-09-measure-design-noise/proposal.md).
- **Origen:** el 9 de diciembre de 2026 Ignacio comparó la ficha de la clienta (buena) con el detalle del pedido (mala) y pidió arreglar el arnés, los contratos y las instrucciones para que una pantalla así no vuelva a pasar.
- **Datos:** las medidas del recorrido de la ola 1 de #208, a 360 × 800, sobre fixtures ficticios. Las capturas de la vara y del recorrido son privadas y no se versionan; aquí solo van sus cifras.

## Modelo mental y alcance

**Paso 0:** no se arregla con un dato ni con un nombre. El detalle del pedido no tiene un valor equivocado: lo que falla es la composición, y el arnés no la medía.

**Lo que comparten las 6 pantallas de la vara**, según Ignacio y según la medida: un solo título, pocos estilos de letra, pocas líneas y acciones que se explican solas.

| Pieza | Antes | Ahora |
|---|---|---|
| Medida del ruido | Privada, en el arnés de la ola 1 | `npm run design:noise` en `scripts/design/`: parte pura en `noise.mjs` y medida en la página en `noise-page.mjs` |
| Protocolo 08, paso 1 | 12 elementos contados a ojo | El presupuesto se mide con la vara |
| Protocolo 08, paso 2 | «Una pantalla que muestra datos propios suele pasar sola» la prueba en frío | En esas pantallas la prueba en frío no basta y manda la vara. Señal nueva «La vara» |
| Protocolo 08, paso 5 | Sin medida de ruido | Fila «Vara (ruido medido)» |
| Revisión adversarial | Major: prueba en frío o primer vistazo en FALLA sin revisar con Ignacio | También una vara en FALLA |
| Hook de Claude Code | Recordaba la prueba en frío | También la vara |
| Gate de archivo | Filas «Prueba en frío» y «Primer vistazo» en los changes `ui` | También «Vara» en los changes `ui` creados desde el 10 de diciembre de 2026 |
| Aprendizajes | — | «Las piezas de la casa no hacen una pantalla de la casa» |

## Calibración

Umbral = la mayor de cada medida en la vara. Una pantalla que lo pasa en 2 medidas o más sale FALLA.

| Pantalla | Estilos | Líneas | Acciones | Textos | Títulos | Veredicto |
|---|---|---|---|---|---|---|
| Ayuda (vara) | 5 | 0 | 2 | 6 | 1 | PASA |
| Preferencias (vara) | 3 | 0 | 5 | 10 | 1 | PASA |
| Calcular porcentaje (vara) | 4 | 3 | 3 | 10 | 1 | PASA |
| Precios y descuentos (vara) | 5 | 4 | 2 | 21 | 1 | PASA |
| Clientes (vara) | 3 | 1 | 3 | 3 | 1 | PASA |
| Ficha de la clienta (vara) | 4 | 0 | 11 | 21 | 1 | PASA |
| **Umbral** | **5** | **4** | **11** | **21** | **1** | |
| Detalle del pedido (la mala) | **6** | **8** | 8 | 19 | **3** | **FALLA** en 3 medidas |

## Validaciones

| Comprobación | Resultado | Evidencia |
|---|---|---|
| DoR de #214 (`sdd:ready:propose`) | PASS | 13 de 13 |
| `npm run -s design:test` | PASS | 36 pruebas, 19 de la vara: umbral y veredicto, bandas, nulos y textos que no pasan por números, reconocimiento de la vara por sufijo y con barras de Windows, repetidas, página en blanco como SKIP, códigos de salida en subproceso, un Edge falso que se cierra al arrancar, y con Edge una página fija a 360 × 800 y una navegación fallida que sale limpia; sin Edge esas dos quedan SKIP |
| `npm run -s residency:state:test` | PASS | 28 pruebas: las del gate de la vara cubren FALLA sin aceptar, fila vaga, fila ausente, fila sin las 5 medidas, la vara solo en prosa, plural «Varas», change del 9 de diciembre exento, change del 10 de diciembre, change sin fecha y fecha imposible (2026-02-30) |
| Los 94 pasos de la ola 1 con el comando versionado | PASS | `npm run design:noise -- --pasos <pasos.json>` da 57 de 94 FALLA, los mismos 57 pasos que el arnés privado, también después de las correcciones de la revisión. Por flujo, igual que en #208: Clientes (F-10) 0 de 8, pagos (F-07) 5 de 5, preparar y entregar (F-09) 7 de 7. Otros 15 pasos salen PASA con una sola medida sobre el umbral y el reporte los marca. La vara medida hoy coincide con el umbral versionado |
| Paridad en una pantalla real | PASS | Exportación web de `main` servida en local, bienvenida a 360 × 800. La medida privada, `measureNoise` por Playwright y `design:noise` por DevTools dan lo mismo: 4, 4, 3, 5 y 1, como F-13/01 en la ola 1 |
| Comando | PASS | PASA y FALLA salen con código 0 (es una señal); SKIP (sin Edge, página en blanco, recorrido sin filas) y sin argumentos, código 2; un archivo que no existe o una opción desconocida, código 1. El SKIP va a stderr y al campo `skip` del JSON. Si Edge se cierra antes de abrir DevTools, el error se dice y no se espera el límite |
| Changes en curso | PASS | Los changes `ui` en curso en otras ramas se crearon antes del 10 de diciembre o ya están archivados: el gate no les pide la vara |

## Autoauditoría del paso 5

No cambia ninguna pantalla de la app ni de la landing, así que no hay captura que auditar. El change cambia el arnés con el que se auditan las pantallas desde ahora.

## Revisión adversarial

Las dos mitades, código y diseño, sobre `9b27a1d` y el borrador de entonces. La hizo OpenCode con `opencode-go/muse-ember-1.1-free` desde un contexto limpio, porque Codex, kimi y big-pickle no tenían cuota ese día; la tarea prohibía abrir imágenes, `docs/residencia/private/` y `landing/`. Resultado: 0 Blockers, 10 Majors (7 de código y 3 de diseño), 5 Minors y 3 Questions.

| ID | Mitad | Severidad | Hallazgo | Resolución |
|---|---|---|---|---|
| C-01 | Código | Major | Una navegación fallida dejaba pendiente la espera de carga y el proceso moría a los 60 s | Corregido: `once()` se cancela y limpia su temporizador, `close()` limpia todos, y sin `loaderId` no se espera la carga. Prueba con Edge de navegación fallida sin rechazos sueltos |
| C-02 | Código | Major | Si Edge no arrancaba se esperaba el límite entero; un borrado fallido del perfil tapaba el resultado | Corregido: la salida de Edge corre contra la espera del puerto, el error se dice al instante, y el borrado fallido solo avisa en stderr. Prueba con un Edge falso |
| C-03 | Código | Major | Sin Edge, `--pasos` con páginas salía 0 y el aviso rompía el JSON | Corregido: SKIP sale 2, va a stderr y queda en el campo `skip` |
| C-04 | Código | Major | `null`, `''` y `false` pasaban a 0 en silencio | Corregido: cada medida exige un entero; `listaEstilos` exige una lista de textos. Pruebas negativas |
| C-05 | Código | Major → Minor | La medida no mira la opacidad ni el eje horizontal; una página en blanco salía PASA | La página en blanco ahora es SKIP (código 2). La opacidad y el eje horizontal se dejan como están porque cambiarlos obliga a recalibrar la vara: queda escrito como límite en el código, el protocolo y el diseño, y como pregunta para Ignacio |
| C-06 | Código | Major | La vara solo se reconocía con la ruta exacta; 6 repetidas la «completaban» | Corregido: reconoce por sufijo y con barras de Windows; una repetida cuenta una vez y no completa la vara |
| C-07 | Código | Minor | `--ancho 360.5` fallaba tarde; un recorrido vacío salía 0 | Corregido: ancho y alto enteros desde 1; sin filas, código 2 |
| C-08 | Código | Major | El gate aceptaba la vara en prosa o sin medidas y no reconocía «Varas» | Corregido: la fila tiene que estar en la tabla, su primera celda dice «vara» o «varas» y trae 5 números; la prosa no cuenta ni bloquea |
| C-09 | Código | Question | Una fecha imposible como 2026-02-99 eximía del gate | Corregido: solo cuenta una fecha real de calendario; sin fecha válida se pide la vara. Redacción de D6 ajustada |
| C-10 | Código | Minor | Faltaban pruebas de proceso y de la función autocontenida | Corregido: pruebas de subproceso con códigos 1 y 2, del Edge falso y de la medida en Edge |
| D-01 | Diseño | Major | Dos presupuestos con unidades distintas sin precedencia | Corregido en el paso 1: los 12 elementos se cuentan con su regla y la vara mide las piezas; son dos comprobaciones y ninguna sustituye a la otra |
| D-02 | Diseño | Major → Question | Un exceso grande en una sola medida sale PASA | Atendido el mínimo que pidió la revisión: el reporte marca con «!» las pantallas PASA con una medida sobre el umbral (15 en la ola 1). Si eso debe ser FALLA lo decide Ignacio |
| D-03 | Diseño | Major | El código cuenta todos los encabezados y el protocolo decía «títulos de sección» | Corregido el texto, sin recalibrar: la medida es «títulos: el de la pantalla y los de sección»; en la vara solo está el de la pantalla |
| D-04 | Diseño | Question | La calibración no se comparó con un juicio humano | Escrito como límite en 09 y en este documento; 57 de 94 se llaman «FALLA, sobre el umbral». La revisión de flujos de la fase C de #127 lo comparará con el juicio de Ignacio |
| D-05 | Diseño | Minor | «Manda la vara» exageraba lo que mide | Corregido: el paso 2 dice lo que la vara no ve y que pasar no hace buena una pantalla; «no se recorta para pasar» |
| D-06 | Diseño | Minor | Umbrales repetidos en varios documentos | Corregido: la fuente del umbral es `VARA` en `noise.mjs` y el comando lo imprime; los documentos lo citan |
| D-07 | Diseño | Question | El hook nombra la vara pero solo frena por la prueba en frío | Corregido: el protocolo dice que la vara no frena el turno y que el gate de archivo la pide en la evidencia |
| D-08 | Diseño | Minor | La fecha del índice de UX estaba vieja | Corregida al 9 de diciembre de 2026 con #214 |

Después de las correcciones quedan 0 Blockers y 0 Majors abiertos. C-05 y D-02 bajan de severidad porque cambiar la medida o el criterio obliga a recalibrar con Ignacio; quedan como preguntas para él junto con D-04.

**Preguntas para Ignacio:**
1. ¿Una pantalla que se pasa mucho en una sola medida (por ejemplo, 8 líneas con todo lo demás bajo el umbral) debe salir FALLA? Hoy sale PASA marcada con «!».
2. ¿Revisamos juntos una muestra de pantallas FALLA y PASA de la ola 1 para ver si la vara acierta como tu ojo?
3. ¿La medida debe dejar de contar lo que tiene opacidad 0 o está fuera de la pantalla hacia un lado? Cambiarlo obliga a recalibrar.

## Decisiones y límites

- **D1. Fecha de corte.** El gate pide la vara a los changes creados desde el 10 de diciembre de 2026 (`created` de `.openspec.yaml`), o sin una fecha real de calendario. Los archivados no se vuelven a leer y los que ya estaban en curso con una fecha anterior legible siguen con la regla anterior.
- **D2. Peso en el estilo.** La familia de la app ya trae el peso en su nombre; sumar el peso CSS no cambia la calibración y distingue los pesos en un prototipo HTML.
- **D3. Recalibrar es una decisión.** El umbral sale de las 6 medidas versionadas. Si un recorrido trae la vara y ya no coincide, el comando avisa, pero no cambia el umbral solo.
- **Límite:** la vara mide ruido, no claridad. Una pantalla que pasa no es buena solo por eso.
- **Límite:** la calibración es de una sola exportación web, a 360 × 800, sobre fixtures ficticios. No se midió en el Galaxy S21.
- **Límite:** la medida no mira la opacidad ni el eje horizontal, y solo exime la barra de pestañas con `role="tablist"` pegada abajo.
- **Límite:** la vara todavía no se comparó con el juicio de Ignacio pantalla por pantalla.
- **Límite:** el gate comprueba que la fila «Vara» esté en la tabla con 5 números y PASA, o FALLA aceptada; no comprueba que los números salgan del comando.
- **Deriva registrada:** la sección «Design gate» de `AGENTS.md` y sus espejos sigue nombrando solo la prueba en frío y el primer vistazo. Remite al protocolo 08, que ya pide la vara, y el hook de Claude Code la recuerda. Cambiar esa sección toca los cinco espejos de `.project-os/` y queda fuera de este change, de superficie `documentation`.

## Rollback

Revertir el PR. No hay datos, servicios ni dependencias que migrar.
