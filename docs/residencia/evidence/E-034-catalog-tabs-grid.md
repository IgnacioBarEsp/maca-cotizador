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
| Consultar foto del insumo | Lista de texto | Foto existente o respaldo ilustrado en la cuadrícula |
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
| Recorrido de Catálogo B en Edge (8 dic 2026) | PASS, 2 WARN | Pasa completo fuera del sandbox. Los 2 WARN son la cuadrícula al 36 % en 320 × 560 con texto al 200 %, en Ramos y en Insumos. Ese tamaño queda como señal de #190 y 360 × 800 sigue como compuerta. |

El modo habitual de Vitest falla al iniciar sus procesos por el mismo `spawn EPERM`. Se verificaron App y Shared con `--pool=threads`. Para Node y la comprobación de paridad se capturó la salida de los subprocesos mediante archivos temporales, con las mismas aserciones y el mismo constructor local.

## Capturas y recorrido

El [recorrido de Catálogo](../../../product/app/scripts/test-catalog-tabs.mjs) prepara el [fixture de datos ficticios](../../../product/app/scripts/fixtures/catalog-tabs.tsx), bloquea la red saliente y admite `MACA_CATALOG_CAPTURE_DIR` para guardar las cinco vistas. Comprueba el gesto táctil horizontal en ambos sentidos, los puntos y la acción de «+», el foco por Tab, la posición al volver de una ficha y cambiar de columnas, el precio cero y el texto al 200 % en los dos tamaños. El 8 de diciembre de 2026 se regeneraron las cinco capturas de `E-034/` con las fotos demo versionadas. Las dos de Ramos salieron idénticas byte a byte y las tres de Insumos cambiaron. En 320 × 560 al 200 %, el recorrido registra el área útil de la cuadrícula como WARN de #190 en lugar de detenerse. El 5 de diciembre de 2026 el recorrido pasó en Edge hasta el texto al 200 % en 320 × 560. Ahí falla solo el área útil de la cuadrícula, y sigue en #190. Con esa aserción tratada como señal, el resto del recorrido pasa. `vitest run`: 48 archivos, 518 pruebas PASS.

## Autoauditoría del paso 5

| Comprobación | Resultado observado |
|---|---|
| Elementos visibles (máximo 12) | **PASS**: 8 en Ramos y en Insumos a 360 × 800 (capturas del 5 dic 2026). Son el título, «+», las dos pestañas, el buscador, la cuadrícula (cuatro tarjetas completas; cuenta como un elemento que se repite), los puntos y la barra inferior. Al pie de Insumos se suman «Cargar desde Excel» y el interruptor, y quedan en 10. |
| Líneas de ayuda y propósito | El título «Catálogo» nombra el lugar. La pantalla conserva cero líneas de ayuda. |
| Momentos dorados | Cero acentos dorados en Catálogo B. Las fotos sobre crema dan identidad. |
| Tarjetas blancas, píldoras, chips y eyebrows | Cero en la cuadrícula y su cabecera, cubierto por `designContract.test.ts`. |
| Datos repetidos | Cada tarjeta muestra foto, nombre y una línea informativa. Las pestañas y los puntos indican la vista activa según la variante aprobada. |
| Prueba del recién llegado | Ramos a 360 px: **PASA**, nombró los ramos, los materiales y el «+». Insumos a 360 px: nombró el inventario y los precios por unidad, pero no el «+». Gemma 4 12B local con la captura, no una florista (5 dic 2026). |
| ¿Se arregla con el dato? | El modelo mental de la ronda 4 identifica la foto, la presentación y el alta por tipo como parte de la tarea. |
| Prueba en frío | Señal. Ramos a 360 px: **PASA** («Es el listado de todos los ramos y materiales…»; acción: el «+» agrega un producto). Insumos a 360 px: **FALLA**, porque el «+» aparece como duda y no como la acción. Es el mismo «+» que pasó en Ramos, en la variante de Catálogo B que eligió Ignacio. FALLA aceptada por Ignacio según el protocolo 08. Registros `.frio.json` junto a las capturas privadas. |
| Primer vistazo | Señal. **PASA** en Ramos y en Insumos a 360 px: primero las fotos, luego el buscador, y el «+» no se ve antes de lo que importa. |
| Tamaños de texto | Título 28/33, nombre 17/21, precio 16/20, pestañas y ambas utilidades del pie 14/20, nota 12/17 y buscador 15. Texto al 200 %: **PASS** en 360 × 800 y **FAIL** en 320 × 560. En 320 × 560, «Catálogo» se parte en dos líneas y la cuadrícula queda en 200 px, el 36 % de la altura frente al 45 % pedido. Es la misma falla de palabras partidas de #190, y su arreglo visible lo decide Ignacio en ese issue. |
| Contraste | Borde en reposo `#7D8A96` ≥ 3:1 contra crema y papel, cubierto por `designContract.test.ts`. Texto sobre crema con tinta 8.20:1, gris 5.04:1 y azul 4.84:1. |
| Objetivos de 48 px | **PASS** en Edge (5 dic 2026). El recorrido mide 48 px o más de alto en las pestañas, «+», el buscador, el interruptor de disponibilidad y «Cargar desde Excel». |

## Correcciones de revisión

| Hallazgo | Estado |
|---|---|
| D-01 | Retirado el bloque de foto de la ficha. Se conserva el diseño de `main` y la llave de una foto existente al editar. El control de foto queda para la ronda de Ignacio. |
| D-02 | Catálogo abre con la cabecera de #171. El spec refleja el diseño sin barra de marca. |
| D-03 | Contorno en reposo con contraste ≥ 3:1 y marco de foco en web. |
| D-04 | Subrayado debajo del texto, título flexible, «+» de 48 px y cuadrícula de una columna cuando lo requiere la escala de texto. Recorrido ampliado, ejecución pendiente. |
| D-05 | Hecho (5 dic 2026). Prueba en frío y primer vistazo sobre las capturas del recorrido: ver la autoauditoría. |
| D-06 | Pendiente de la ronda de diseño. El respaldo actual de insumos sin foto y las fotos demo del fixture se conservan. |
| D-07 | Retirado «a su precio» de la tarjeta. El aviso se anuncia dentro del scroll y los vacíos sin búsqueda usan el patrón existente de la casa. |
| D-08 | Pie en 14/20, interruptor activo en tinta y buscador en 15. Una línea separa la cuadrícula del bloque de utilidades. |
| D-09 | Decidido. Cero acentos dorados, fotos sobre crema e importes con centavos. |
| R-01 | Añadido el manejo del fin de arrastre sin inercia. Pendiente el dispositivo Android. |
| R-02 | Recorrido ampliado con arrastre táctil real y regreso de ficha a la pestaña y posición previas. **PASS** en Edge (5 dic 2026). |
| R-03 | El precio cero se muestra y anuncia como `$0.00`. |
| R-04 | Retirada la vista previa del borrador al resolver D-01. |
| R-05 | Búsqueda medida con 200 ramos y 500 insumos en Vitest (5 dic 2026), en 300 teclazos: mediana de 0.31 ms, p95 de 0.56 ms y máximo de 1.05 ms por tecla. Queda muy debajo de un cuadro de 16 ms, así que no se optimiza. Queda pendiente el render de la cuadrícula con ese volumen en el Galaxy S21. |
| R-06 | Pendiente. Medir la preparación inicial de fotos y la actividad de la pestaña oculta. |
| R-07 | El recorrido amplía la cobertura de foco, cambio de pestaña, regreso y posición. **PASS** en Edge (5 dic 2026). La cobertura física sigue pendiente. |
| R-08 | Pendiente. Precisar mutaciones visuales de tarjetas y proporción fotográfica. |
| R-09 | Estado vacío de la casa y acceso a Excel al pie. El estado sin catálogo cargado queda pendiente. |
| R-10 | **PASS** en Edge (5 dic 2026), en tres corridas seguidas. Las comprobaciones son la vuelta de una ficha y el paso de 360 a 620 px y de vuelta en ambos lados. Una cuadrícula oculta o que aún mide sus tarjetas recorta la posición; ese desplazamiento ya no sobrescribe la posición guardada. Durante un segundo, cada lado reintenta cuando crece su contenido. |
| R-11 | «Desde un ramo» usa la tarjeta anterior. Catálogo renderiza su propia tarjeta. |
| R-12 | El contrato de importación comprueba el pie de ambos paneles. |
| R-13 | Los paneles conservan un ancho explícito. Pendiente la comprobación en Galaxy S21. |
| R-14 | Decidido (8 dic 2026): se conservan. `CatalogMenu.tsx` solo lo citan las pruebas de contrato, y `describeInsumo` no tiene llamadas en producción. La regla del repositorio prohíbe borrar código muerto sin decisión propia, así que su retirada queda como candidata para después de la entrega, fuera de este change. |
| R-15 | Panel web inactivo con `inert`. El recorrido comprueba Tab en ambos sentidos. **PASS** en Edge (5 dic 2026). |

## Verificación física y cierre

### Galaxy S21, 8 de diciembre de 2026

Se usó el APK de QA `com.residencia.maca.settingsqa` 0.5.0, versionCode 7, commit `983cbd4`, arm64. Tiene la firma de QA, está alineado a 16 KB y apunta al destino QA, con protocolo 3, igual que el servidor. Ignacio desbloqueó la app. La cuenta QA trae el catálogo real, así que las capturas quedan en `private/catalogo-120/` y aquí no se registran importes.

| Comprobación | Resultado |
|---|---|
| R-01 · gesto horizontal lento, sin inercia (900 ms) | **PASS**. Cambia a Insumos y vuelve a Ramos; la pestaña queda `selected` y el «+» anuncia el lado activo. |
| R-13 · ancho de los paneles | **PASS**. Cada panel ocupa todo el ancho, con dos columnas de 462 px a 1080 px. |
| R-02 y R-07 · posición al volver de una ficha | **PASS**. Se bajó en Ramos, se abrió una ficha y, al volver, las mismas cuatro tarjetas siguen arriba. |
| Posición al cambiar de pestaña | **PASS**. Ramos conserva su posición tras ir a Insumos y volver. |
| Búsqueda y pie | **PASS**. «girasol» filtra Ramos; el pie muestra «Cargar desde Excel» y «Mostrar lo que no está disponible». |
| R-05 · cuadrícula con el catálogo real | Ramos: 679 cuadros, 2.2 % lentos, p95 de 9 ms y p99 de 14 ms. Insumos: 653 cuadros, 5.4 % lentos, p95 de 26 ms y p99 de 40 ms. |
| R-06 · abrir Catálogo | Antes: un cuadro de 77–81 ms, frente a 13–18 ms en Clientes, Pedidos y Cotizar. Con el montaje diferido (`761627b`), los primeros cuadros bajan a 14, 15 y 8 ms. El lado oculto cuesta luego un cuadro de 115 ms, porque cada insumo sin foto dibuja el ramo SVG completo. Se vuelve a medir con el respaldo de material de D-06. |
| `logcat -b crash` | Vacío. |

- **SKIP** — TalkBack y VoiceOver, porque adb no sirve para TalkBack (véase la nota de pruebas del S21). Tampoco se probó la sincronización de una foto de insumo entre dos dispositivos vinculados.
- El cierre de la revisión y del change queda pendiente de las comprobaciones registradas arriba.
