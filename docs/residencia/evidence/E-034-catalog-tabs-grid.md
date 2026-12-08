# E-034 — Catálogo B con pestañas y cuadrícula de fotos (#120)

- Fecha: 4 de diciembre de 2026.
- Issue: [#120](https://github.com/IgnacioBarEsp/maca-cotizador/issues/120).
- Change OpenSpec: [catalog-tabs-grid](../../../openspec/changes/catalog-tabs-grid/proposal.md).
- Diseño aprobado: alternativa B de la ronda 4 («B Me gusto mas», Ignacio, 2 de diciembre de 2026).
- Datos: fixture ficticio y fotos demo versionadas de `landing/assets/fotos/`.

## Modelo mental y alcance

La florista entra a Catálogo para encontrar un ramo listo o consultar qué compra y cuánto cuesta su presentación. Busca por nombre, reconoce el producto por la foto y usa «+» para crear una ficha del tipo que está viendo. Cambiar el nombre de un control dejaría pendientes la cuadrícula fotográfica común, el alta directa y el cambio de vista por gesto. Fuentes: propuesta de Ignacio y ronda 4 de [#120](https://github.com/IgnacioBarEsp/maca-cotizador/issues/120).

| Acción | Antes | Catálogo B |
|---|---|---|
| Cambiar de vista | Control segmentado | Pestañas arriba, flechas en web y gesto horizontal, con posición propia |
| Buscar ramo, flor o insumo | Buscador | Buscador compartido por nombre o sinónimo, reinicia la posición |
| Agregar ramo o insumo | Menú «⋯» | «+» abre la ficha del lado activo |
| Abrir ficha | Tarjeta de ramo o fila de insumo | Tarjeta de foto, nombre e importe con detalle |
| Consultar foto del insumo | Lista de texto | Foto o material dibujado suelto en la cuadrícula |
| Poner foto al insumo | Sin control | Control de foto del ramo en su ficha: tomar, elegir de tus fotos o quitar |
| Mostrar productos no disponibles | Interruptor al pie | Interruptor al pie de cada cuadrícula |
| Cargar desde Excel | Menú «⋯» | Fila al pie de cada cuadrícula |

## Validaciones

| Comprobación | Resultado | Evidencia |
|---|---|---|
| `npm run -s openspec:validate` | PASS | 18 elementos válidos en modo estricto |
| `npm run -s debt:check` | PASS | Plan activo en 4/5 |
| `npx --no-install project-os sync --target . --check` | PASS | `IN_SYNC`, estado estable |
| App Vitest y Node | PASS | 48 archivos, 512 pruebas de Vitest y 9 de Node |
| App `npx tsc --noEmit -p .` | PASS | Sin errores |
| Shared Vitest | PASS | 11 archivos, 110 pruebas |
| Recorridos de navegador | SKIP | Los 11 comandos se detuvieron al lanzar Expo (`spawn EPERM`). La exportación del fixture de Catálogo funcionó mediante salida en archivos. Edge se detuvo por un error de acceso en el canal Mojo antes de abrir el fixture. |
| Integración de `main` (8 dic 2026) | PASS | Tras integrar #196, #142 y la v0.5.0: App Vitest con 50 archivos y 530 pruebas, y `tsc` sin errores |
| D-01 y D-06 (8 dic 2026, `014fb31` y `bf67825`) | PASS | App Vitest con 50 archivos y 531 pruebas, y `tsc` sin errores. El contrato de diseño comprueba el control de 172 px, sus cinco etiquetas y el respaldo de material, con tres mutaciones. |
| Recorrido de Catálogo B en Edge (8 dic 2026) | PASS, 2 WARN | Pasa completo fuera del sandbox, también tras D-01 y D-06. En la ficha de insumo abre las opciones de foto, comprueba que miden 48 px o más y que «Quitar la foto» no aparece sin foto, y las cierra. Los 2 WARN son la cuadrícula al 36 % en 320 × 560 con texto al 200 %, en Ramos y en Insumos. Ese tamaño queda como señal de #190 y 360 × 800 sigue como compuerta. |
| Ficha del insumo en el lugar y foto que se toca (8 dic 2026, `17424bb` y `e49ead4`) | PASS, 2 WARN | App Vitest con 50 archivos y 531 pruebas, y `tsc` sin errores. El contrato exige en la ficha `PhotoPicker` de 172 px, las filas de la ronda 3 y «Guardar insumo», sin `Button`, `Chips`, `Choice`, `Field`, `Card` ni `Tag`. En `PhotoPicker` exige la cámara de la esquina con borde editable, las tres opciones con sus íconos, el `Modal` medido con `measureInWindow`, el origen del crecimiento en la cámara y la ventana en papel, sin `Button`. Seis mutaciones lo rompen. El recorrido de Edge abre el alta, mide las filas (48 px o más), toca la foto, comprueba que la ventana sale debajo de la cámara y alineada con ella, la cierra tocando fuera (el foco vuelve a la foto), cambia a «Por paquete», intenta salir con cambios y descarta: Catálogo sigue en Insumos. En un ramo con foto abre la ventana con «Quitar la foto» y la cierra con Escape. Mismos 2 WARN de #190. |
| Worker y Shared con la foto del insumo (8 dic 2026) | PASS | Worker con 15 archivos y 128 pruebas, y `tsc` sin errores; Shared con 111 pruebas y `tsc` sin errores. `product/server/test/material-photo.test.ts` usa dos teléfonos ficticios de una cuenta. El primero sube una foto y crea un insumo con su llave. El segundo sincroniza, recibe la llave y descarga la misma foto. Al editar el precio desde el segundo, la llave se conserva. Un insumo sin llave sigue válido, y al quitar la foto el registro queda sin llave. Una llave vacía, de más de 200 caracteres o que no es texto se rechaza con `bad_fields:photoKey:texto`, y el insumo queda como estaba. |
| Ensayo de compatibilidad con `main` (`22a09d3`, 8 dic 2026) | PASS | Prueba temporal, no versionada, con el diccionario de `main` y el de la rama. Los dos aceptan un insumo sin llave. Solo la rama acepta `photoKey`; `main` responde `bad_fields:photoKey:desconocido`. La app valida el registro completo al editar, así que una app de `main` no puede editar un insumo que ya tenga foto. |

El modo habitual de Vitest falla al iniciar sus procesos por el mismo `spawn EPERM`. Se verificaron App y Shared con `--pool=threads`. Para Node y la comprobación de paridad se capturó la salida de los subprocesos mediante archivos temporales, con las mismas aserciones y el mismo constructor local.

## Capturas y recorrido

El [recorrido de Catálogo](../../../product/app/scripts/test-catalog-tabs.mjs) prepara el [fixture de datos ficticios](../../../product/app/scripts/fixtures/catalog-tabs.tsx), bloquea la red saliente y admite `MACA_CATALOG_CAPTURE_DIR` para guardar las cinco vistas. Comprueba el gesto táctil horizontal en ambos sentidos, los puntos y la acción de «+», el foco por Tab, la posición al volver de una ficha y cambiar de columnas, el precio cero y el texto al 200 % en los dos tamaños. El 8 de diciembre de 2026 se regeneraron las cinco capturas de `E-034/` con las fotos demo versionadas. Las dos de Ramos salieron idénticas byte a byte y las tres de Insumos cambiaron. Tras D-06, el fixture deja los insumos sin foto para mostrar el respaldo de material, y se sumó `insumo-foto-opciones-360.png`. Con la ficha en el lugar se sumaron `insumo-alta-360.png` e `insumo-alta-paquete-360.png`, y se regeneró `insumo-foto-opciones-360.png` con la ventana que nace de la cámara. `ramo-foto-opciones-360.png` muestra la misma ventana en un ramo con foto. En 320 × 560 al 200 %, el recorrido registra el área útil de la cuadrícula como WARN de #190 en lugar de detenerse. El 5 de diciembre de 2026 el recorrido pasó en Edge hasta el texto al 200 % en 320 × 560. Ahí falla solo el área útil de la cuadrícula, y sigue en #190. Con esa aserción tratada como señal, el resto del recorrido pasa. `vitest run`: 48 archivos, 518 pruebas PASS.

## Autoauditoría del paso 5

| Comprobación | Resultado observado |
|---|---|
| Elementos visibles (máximo 12) | **PASS**: 8 en Ramos y en Insumos a 360 × 800 (capturas del 5 dic 2026). Son el título, «+», las dos pestañas, el buscador, la cuadrícula (cuatro tarjetas completas; cuenta como un elemento que se repite), los puntos y la barra inferior. Al pie de Insumos se suman «Cargar desde Excel» y el interruptor, y quedan en 10. Ficha nueva del insumo a 360 × 800, contada de nuevo tras D-10 por la revisión final: 10 a la vista (regreso, foto con su cámara, nombre, precio, Compra, Unidad en la receta, Tipo, Precio de temporada, «Guardar insumo» y barra inferior). La ventana de la foto es una tarea aparte sobre la ficha velada: suma dos filas sin foto (12 en total) y tres con foto (13). Mientras está abierta, la ficha no responde; tocarla cierra la ventana. «Se cobra con ganancia» y «Más detalles» quedan al bajar, como en los cuadros de la ronda 3. |
| Líneas de ayuda y propósito | El título «Catálogo» nombra el lugar. La pantalla conserva cero líneas de ayuda. |
| Momentos dorados | Cero acentos dorados en Catálogo B. Las fotos sobre crema dan identidad. |
| Tarjetas blancas, píldoras, chips y eyebrows | Cero en la cuadrícula y su cabecera, cubierto por `designContract.test.ts`. |
| Datos repetidos | Cada tarjeta muestra foto, nombre y una línea informativa. Las pestañas y los puntos indican la vista activa según la variante aprobada. |
| Prueba del recién llegado | Ramos a 360 px: **PASA**, nombró los ramos, los materiales y el «+». Insumos a 360 px: nombró el inventario y los precios por unidad, pero no el «+» (5 dic 2026). Tras D-06 (8 dic 2026), Insumos nombra el «+» como la forma de agregar productos. Gemma 4 12B local con la captura, no una florista. |
| ¿Se arregla con el dato? | El modelo mental de la ronda 4 identifica la foto, la presentación y el alta por tipo como parte de la tarea. |
| Prueba en frío | Señal. Ramos a 360 px: **PASA** («Es el listado de todos los ramos y materiales…»; acción: el «+» agrega un producto). Insumos a 360 px: **FALLA**, porque el «+» aparece como duda y no como la acción. Es el mismo «+» que pasó en Ramos, en la variante de Catálogo B que eligió Ignacio. FALLA aceptada por Ignacio según el protocolo 08. Tras D-06 (8 dic 2026): Insumos a 360 px **PASA** y las opciones de foto de la ficha **PASA** («registrar un nuevo producto con su foto»). Ficha del insumo en el lugar (8 dic 2026): el alta **PASA** («registrar una nueva flor o material en mi catálogo») y las opciones de foto con ícono **PASA**. Duda que se repite en las dos: si el precio es lo que cuesta o lo que se cobra. Queda como señal para Ignacio; el diseño de la ronda 3 lo eligió él. Ronda 2 de la foto, sobre el prototipo: A, B y C cerradas **PASA**; abiertas, B **PASA** y A y C **FALLA**, porque el modelo describe la ficha de atrás y no la ventana. La A anclada a la cámara también **FALLA** por lo mismo. Ignacio eligió la A sin título: FALLA aceptada por Ignacio según el protocolo 08. Registros `.frio.json` en las carpetas privadas de #120. |
| Primer vistazo | Señal. **PASA** en Ramos y en Insumos a 360 px: primero las fotos, luego el buscador, y el «+» no se ve antes de lo que importa. Tras D-06, **PASA** en Insumos (primero los materiales) y en las opciones de foto (primero la foto). Ficha en el lugar: **PASA** en el alta (foto, nombre y barra) y en las opciones de foto (foto, nombre y precio); «Guardar insumo» no se ve antes que el nombre. |
| Tamaños de texto | Título 28/33, nombre 17/21, precio 16/20, pestañas y ambas utilidades del pie 14/20, nota 12/17 y buscador 15. Texto al 200 %: **PASS** en 360 × 800 y **FAIL** en 320 × 560. En 320 × 560, «Catálogo» se parte en dos líneas y la cuadrícula queda en 200 px, el 36 % de la altura frente al 45 % pedido. Es la misma falla de palabras partidas de #190, y su arreglo visible lo decide Ignacio en ese issue. |
| Contraste | Borde en reposo `#7D8A96` ≥ 3:1 contra crema y papel, cubierto por `designContract.test.ts`. Texto sobre crema con tinta 8.20:1, gris 5.04:1 y azul 4.84:1. |
| Objetivos de 48 px | **PASS** en Edge (5 dic 2026). El recorrido mide 48 px o más de alto en las pestañas, «+», el buscador, el interruptor de disponibilidad y «Cargar desde Excel». Desde el 8 dic 2026 también en las opciones de foto del insumo, y en el S21 miden 144 px (48 dp). La ficha en el lugar mide 48 px o más en Compra, Unidad en la receta, Tipo, Precio de temporada, Más detalles y las tres acciones de foto. |

## Correcciones de revisión

| Hallazgo | Estado |
|---|---|
| D-01 | Hecho (8 dic 2026, `014fb31` y `17424bb`). Ignacio eligió la alternativa A: la ficha del insumo usa el mismo control de foto que la del ramo, con foto de 172 px, «Tomar foto» discreto y opciones para tomar, elegir de tus fotos o quitar. La foto se guarda junto con la ficha. `014fb31` solo llevó el control de foto y dejó el formulario anterior. Ignacio lo notó y pidió rediseñarlo: `17424bb` aplica la ficha de la ronda 3 que él aprobó, con nombre y precio subrayados con lápiz, filas que se abren en el lugar, «Más detalles», pregunta al salir con cambios y «Guardar insumo» en texto. |
| D-10 | Hecho (8 dic 2026, `17424bb` y `e49ead4`). Regla de Ignacio: lo que no sigue el diseño de la casa se rediseña, sin píldoras ni cajas blancas genéricas. Primero eligió «B · Acciones con ícono» bajo la foto (`17424bb`). Luego pidió tocar la foto misma y se hizo una ronda 2 con tres alternativas: A, ventana de la casa; B, aviso de Android; C, lo programado. Eligió la A y pidió que la ventana naciera de la cámara (`e49ead4`, en el insumo y en el ramo). Ahora la foto es el botón, con una cámara chica en la esquina, y la ventana de «Canal de contacto» crece desde la cámara, anclada debajo, con «Tomar foto», «Elegir de tus fotos» y «Quitar la foto». «Elegir de tus fotos» usa un ícono nuevo de imagen con el mismo trazo, porque ningún ícono existente significaba fotos. Prototipo y crítica en `private/auditoria-pantallas/ficha-insumo/`. Quedan fuera de este change otras cajas blancas de la casa: «Otras opciones» y la barra de salida del ramo, el aviso de foto rechazada y los botones secundarios de otras pantallas. |
| D-11 | Hecho (8 dic 2026, `17424bb`). Con la ficha abierta, en web el paginador oculto reporta desplazamiento 0 y Catálogo cambiaba de Insumos a Ramos. Ahora el paginador ignora sus eventos mientras una ficha cubre el catálogo. El recorrido comprueba que, al descartar el alta, Insumos sigue activo. |
| D-02 | Catálogo abre con la cabecera de #171. El spec refleja el diseño sin barra de marca. |
| D-03 | Contorno en reposo con contraste ≥ 3:1 y marco de foco en web. |
| D-04 | Subrayado debajo del texto, título flexible, «+» de 48 px y cuadrícula de una columna cuando lo requiere la escala de texto. Recorrido ampliado, ejecución pendiente. |
| D-05 | Hecho (5 dic 2026). Prueba en frío y primer vistazo sobre las capturas del recorrido: ver la autoauditoría. |
| D-06 | Hecho (8 dic 2026, `014fb31` y `bf67825`). Un insumo sin foto se dibuja como su material suelto: flor, follaje, moño o etiqueta, en lugar del ramo completo. Así se ve mejor y cuesta menos dibujarlo (véase R-06). Los ramos del fixture conservan sus fotos demo. |
| D-07 | Retirado «a su precio» de la tarjeta. El aviso se anuncia dentro del scroll y los vacíos sin búsqueda usan el patrón existente de la casa. |
| D-08 | Pie en 14/20, interruptor activo en tinta y buscador en 15. Una línea separa la cuadrícula del bloque de utilidades. |
| D-09 | Decidido. Cero acentos dorados, fotos sobre crema e importes con centavos. |
| R-01 | Añadido el manejo del fin de arrastre sin inercia. **PASS** en el Galaxy S21 (8 dic 2026). |
| R-02 | Recorrido ampliado con arrastre táctil real y regreso de ficha a la pestaña y posición previas. **PASS** en Edge (5 dic 2026). |
| R-03 | El precio cero se muestra y anuncia como `$0.00`. |
| R-04 | Retirada la vista previa del borrador al resolver D-01. |
| R-05 | Búsqueda medida con 200 ramos y 500 insumos en Vitest (5 dic 2026), en 300 teclazos: mediana de 0.31 ms, p95 de 0.56 ms y máximo de 1.05 ms por tecla. Queda muy debajo de un cuadro de 16 ms, así que no se optimiza. La cuadrícula con el catálogo real se midió en el Galaxy S21: **PASS** (8 dic 2026). |
| R-06 | Hecho (8 dic 2026, `761627b` y `014fb31`). El lado oculto se monta 400 ms después, o antes si la florista cambia de pestaña o arrastra. En el S21, abrir Catálogo pasó de un cuadro de 77–81 ms a cuadros de 5–17 ms, más un cuadro de unos 40 ms al montar el lado oculto. |
| R-07 | El recorrido amplía la cobertura de foco, cambio de pestaña, regreso y posición. **PASS** en Edge (5 dic 2026) y en el Galaxy S21 (8 dic 2026), salvo el lector de pantalla (SKIP). |
| R-08 | Diferido. El contrato ya cubre tarjetas, borde, foto de 172 px y respaldo con mutaciones. Las mutaciones de proporción fotográfica por ancho quedan como mejora de pruebas fuera de este change. |
| R-09 | Estado vacío de la casa y acceso a Excel al pie. Diferido: el estado sin catálogo cargado sigue con el patrón de carga existente de `main`, sin cambio visible en este change. |
| R-10 | **PASS** en Edge (5 dic 2026), en tres corridas seguidas. Las comprobaciones son la vuelta de una ficha y el paso de 360 a 620 px y de vuelta en ambos lados. Una cuadrícula oculta o que aún mide sus tarjetas recorta la posición; ese desplazamiento ya no sobrescribe la posición guardada. Durante un segundo, cada lado reintenta cuando crece su contenido. |
| R-11 | «Desde un ramo» usa la tarjeta anterior. Catálogo renderiza su propia tarjeta. |
| R-12 | El contrato de importación comprueba el pie de ambos paneles. |
| R-13 | Los paneles conservan un ancho explícito. **PASS** en el Galaxy S21 (8 dic 2026). |
| R-14 | Decidido (8 dic 2026): se conservan. `CatalogMenu.tsx` solo lo citan las pruebas de contrato, y `describeInsumo` no tiene llamadas en producción. La regla del repositorio prohíbe borrar código muerto sin decisión propia, así que su retirada queda como candidata para después de la entrega, fuera de este change. |
| R-15 | Panel web inactivo con `inert`. El recorrido comprueba Tab en ambos sentidos. **PASS** en Edge (5 dic 2026). |

### Revisión adversarial final (8 dic 2026)

OpenCode (`big-pickle`) revisó `1753746..HEAD` y el árbol de trabajo en solo lectura y sin abrir imágenes. Revisó las dos mitades, código y diseño. No hubo Blockers. Veredicto: el código no aprobaba con tres Major abiertos; el diseño aprobaba con la reserva de la cuenta de elementos.

| Hallazgo | Clase | Estado |
|---|---|---|
| F-01 · la prueba de dos teléfonos del Worker no estaba en el commit | Major | Hecho: `material-photo.test.ts` entra en el commit de cierre, con las 128 pruebas del Worker. |
| F-02 · teclado y tecnología de apoyo marcados `verified` con TalkBack en SKIP | Major | Hecho: la evidencia se acota a lo que sí se probó en Edge (teclado, foco, Escape, regreso del foco y nombres accesibles). TalkBack y VoiceOver siguen en **SKIP** y en la deuda; no cuentan como PASS. |
| F-03 · la ventana de la foto se medía una sola vez y no tenía respaldo | Major | Hecho: vuelve a medir la cámara al cambiar el tamaño de la pantalla. Si la medida no llega en 300 ms, la ventana abre centrada, sin la copia de la cámara. El anclaje en el S21 de borde a borde sigue en **SKIP** hasta el próximo lote de APK. |
| F-04 · un deslizamiento que se asentaba podía cambiar el lado bajo una ficha recién abierta | Minor | Hecho: abrir una ficha cancela el temporizador y fija el lado al que pertenece la ficha (`openSheet`). |
| F-05 · la ventana no se anunciaba como diálogo | Minor | Hecho: `role="dialog"`, `aria-modal` y `aria-label="Foto"`. En Android, el `Modal` abre su propia ventana; falta oírlo con TalkBack (SKIP). |
| F-06 · doble toque en «Sí, borrar» | Minor | Hecho: el borrado usa `saving` igual que «Dejar de ofrecer». Venía de `main`. Un fallo de escritura ya lo muestra el aviso general de la sesión. |
| F-07 · no hay prueba de comportamiento del ancla, el velo y el foco | Minor | Diferido a la deuda. Hoy lo cubren el recorrido de Edge (anclaje a ±8 px, cierre al tocar fuera, Escape y regreso del foco) y el contrato de fuente. |
| F-08 · la cuenta de elementos de la ficha era anterior a D-10 | Minor · diseño | Hecho: se volvió a contar en la autoauditoría. |

Después de las correcciones, en la app pasan 531 pruebas, `tsc` queda limpio y el recorrido de Edge da **PASS**.

## Verificación física y cierre

### Galaxy S21, 8 de diciembre de 2026

Se usó el APK de QA `com.residencia.maca.settingsqa` 0.5.0, arm64: versionCode 7 (`983cbd4`), luego 8 (`761627b`) y 9 (`014fb31`). Tiene la firma de QA, está alineado a 16 KB y apunta al destino QA, con protocolo 3, igual que el servidor. Ignacio desbloqueó la app. La cuenta QA trae el catálogo real, así que las capturas quedan en `private/catalogo-120/` y aquí no se registran importes.

| Comprobación | Resultado |
|---|---|
| R-01 · gesto horizontal lento, sin inercia (900 ms) | **PASS**. Cambia a Insumos y vuelve a Ramos; la pestaña queda `selected` y el «+» anuncia el lado activo. |
| R-13 · ancho de los paneles | **PASS**. Cada panel ocupa todo el ancho, con dos columnas de 462 px a 1080 px. |
| R-02 y R-07 · posición al volver de una ficha | **PASS**. Se bajó en Ramos, se abrió una ficha y, al volver, las mismas cuatro tarjetas siguen arriba. |
| Posición al cambiar de pestaña | **PASS**. Ramos conserva su posición tras ir a Insumos y volver. |
| Búsqueda y pie | **PASS**. «girasol» filtra Ramos; el pie muestra «Cargar desde Excel» y «Mostrar lo que no está disponible». |
| R-05 · cuadrícula con el catálogo real | Ramos: 679 cuadros, 2.2 % lentos, p95 de 9 ms y p99 de 14 ms. Insumos antes de D-06: 653 cuadros, 5.4 % lentos, p95 de 26 ms y p99 de 40 ms. Insumos con el respaldo de material (versionCode 9): 699 cuadros, 0.9 % lentos, p95 de 8 ms y p99 de 10 ms. **PASS**. |
| R-06 · abrir Catálogo | Antes: un cuadro de 77–81 ms, frente a 13–18 ms en Clientes, Pedidos y Cotizar. Con el montaje diferido (`761627b`), los primeros cuadros bajan a 14, 15 y 8 ms. El lado oculto cuesta luego un cuadro de 115 ms, porque cada insumo sin foto dibuja el ramo SVG completo. Con el respaldo de material de D-06 (versionCode 9, `014fb31`): cuadros de 14, 17, 10 y 5 ms, y el lado oculto se monta hacia los 470 ms en un cuadro de 37–42 ms. **PASS**. |
| D-01 · opciones de foto del insumo | **PASS** (versionCode 9). «Tomar foto» abre «Tomar foto», «Elegir de tus fotos» y «Cerrar opciones de foto», de 144 px de alto (48 dp). «Quitar la foto» no aparece sin foto, y al cerrar vuelve el toque discreto. No se tomó ni eligió foto, y se salió sin guardar. |
| `logcat -b crash` | Vacío en las tres compilaciones. |
| Ficha del insumo en el lugar y foto que se toca | **SKIP**. Pasa en Edge; entra en el siguiente lote de APK con otras pantallas rediseñadas. El anclaje bajo la cámara depende de `measureInWindow` con la pantalla de borde a borde, corregido en RN 0.86; falta verlo en el S21. |

- **SKIP** — TalkBack y VoiceOver, porque adb no sirve para TalkBack (véase la nota de pruebas del S21). Tampoco se probó con dos teléfonos reales la sincronización de una foto de insumo; la prueba del Worker la cubre con dos dispositivos ficticios.
- **Compatibilidad**: el Worker de `main` rechaza `material.photoKey` (`bad_fields:photoKey:desconocido`). Primero se despliega el Worker y después la app, y los dos teléfonos se actualizan juntos: un teléfono con la app anterior ve los insumos con foto, pero no puede editarlos. Para volver atrás se revierte la interfaz y se conserva `photoKey` en el diccionario de la app y del Worker; volver la app entera a `main` bloquearía la edición de los insumos con foto.
- **Worker de QA desplegado desde esta rama (8 dic 2026, con aprobación de Ignacio)**: la versión activa anterior era `c8469b20`, que el workflow «Desplegar QA» publicó al fusionar #198. Antes del corte se guardaron en privado la copia de D1 con su sha256 y la lista de despliegues, y no había migraciones pendientes. La versión `e920df96` salió con una copia vieja de la configuración ignorada, sin `/health` en `run_worker_first`. La versión `91e21bb4` la regeneró desde `wrangler.app.jsonc`, como hace el workflow. Comprobaciones sin sesión: `/health` responde `ok`, `pull` y `push` responden 401, y la web y una ruta de la app responden 200. La prueba con sesión es de Ignacio en el S21 (SKIP aquí). Rollback: `wrangler rollback c8469b20…`. Al fusionar esta rama, el workflow vuelve a desplegar `main`.
- **Saneamiento de la deuda (8 dic 2026, aprobado por Ignacio con «Sí, reclasifica»)**: tras la captura de #120, el plan `product-roadmap` quedó en 8 de 5 unidades y el check advisory falló en CI. En el flujo `catalog-tabs-grid-saneamiento` se hicieron tres cambios:
  - D-10 pasa al issue #201 como excepción aceptada hasta el 8 mar 2027.
  - R-14 queda como excepción aceptada por su decisión de conservar el código.
  - F-07 se reclasifica como mejora opcional, igual que R-08, porque el recorrido de Edge cubre el comportamiento.

  El plan vuelve a 4 de 5 unidades. La revisión en el S21 con TalkBack sigue abierta.
- La revisión adversarial de ambas mitades, código y diseño, se hizo el 8 dic 2026 (ver «Revisión adversarial final»). Los tres Major quedaron corregidos o acotados, y lo que se difiere está en la deuda.
