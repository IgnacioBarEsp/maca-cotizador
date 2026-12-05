# E-024. Convertir en pedido en una sola pantalla

Cambio asociado a [#166](https://github.com/IgnacioBarEsp/maca-cotizador/issues/166) (`order-conversion-single-screen`). Corte anterior a la implementación: `68bd5d5` (`sdd/issue-165-order-detail-in-place`, 483 pruebas Vitest y 9 Node de App, 107 de Shared; DoR pendiente únicamente de cerrar #165 con PR #181 verde). La alternativa A y P1–P6 se aprobaron el 1 de diciembre de 2026 junto con las correcciones de la crítica externa. Todas las capturas y recorridos usan datos ficticios y la [foto demo de rosas rojas](../../../landing/assets/fotos/demo-rosas-rojas.webp).

## Inventario de acciones antes y después

| Acción | Entrada en el corte | Entrada después del cambio |
| --- | --- | --- |
| Identificar ramo, clienta y foto | Cabecera con `Eyebrow` y `GoldRibbon` | Título único con ramo y clienta y foto de 64 × 64 px |
| Elegir fecha y hora | Paso 1 del asistente | Fila «Fecha y hora» desplegable en el lugar |
| Elegir modalidad (envío o recolección) | `PaperSegments` en paso 1 | Fila «Entrega» con opciones en `PaperRow plain` y check de tinta (P2) |
| Elegir turno de envío | Lista tras fecha | Fila «Turno» en el lugar (oculta en recolección) |
| Anotar domicilio, zona, costo y teléfono | Paso 2 / campos apilados | Fila «Dirección» en el lugar con zonas plegadas a 3 + «Ver N zonas más» (oculta en recolección) |
| Anotar quién recibe o si recoge otra persona | Campos en paso de entrega | Fila «Recibe» en el lugar |
| Incluir tarjeta y mensaje | Switch y campo en paso aparte | Fila «Tarjeta» en el lugar (limpia el mensaje al apagar el switch) |
| Capturar anticipo y forma de pago | Paso final con `softGold` (`AmountPanel`), `PaperSegments` y línea de ayuda | Fila «Anticipo» (pliega entrega en una fila resumen al abrir), importe `amount` sobre crema (P1), atajos y `PaperRow plain` |
| Continuar sin anticipo | Botón en paso aparte | «Continuar sin anticipo» con motivo en el lugar, conservando visible el total del pedido |
| Confirmar pedido o guardar venta | Botón principal y «Continuar» | Acción de texto tranquila «Confirmar pedido» / «Guardar venta» (P3) con bloqueo de doble envío y Atrás |

## Verificación automática y en Edge

El [recorrido reproducible](../../../product/app/scripts/test-order-conversion.mjs) ejecuta las pantallas reales con catálogo y cotizaciones ficticias en memoria y la red saliente bloqueada.

| Validación | Resultado |
| --- | --- |
| App | PASS · 46 archivos, 485 pruebas de Vitest y 9 de Node, `typecheck` PASS y `export:web:local` PASS |
| Shared | PASS · 11 archivos, 107 pruebas y `typecheck` PASS |
| OpenSpec local estricto | PASS · 18 de 18 |
| Project OS y residencia | PASS · `project-os:check` y `residency:state:check` |
| Contrato visual (`designContract.test.ts`) | PASS · prohíbe `GoldRibbon`, `PaperSegments`, `AmountPanel`, `Eyebrow`, `Tag`, `Chips`, `Card` y `color.softGold` en `OrderWizard` (con controles negativos) |
| Edge a 360 × 800 y 320 × 560 | PASS · 0 errores de consola; pantalla única sin «Continuar» ni línea de ayuda, validación de fecha calendario real (`2026-02-31` bloqueada), retorno de foco con teclado (`Enter` y `Espacio`), envío con dirección y tarjeta, plegado en anticipo con fila resumen, Atrás protegido durante guardado lento con importe conservado tras fallo, recolección sin dirección/teléfono/mensaje residuales, venta en tienda con total visible sin anticipo y confirmación P6 al salir con cambios, y 320 px sin desborde horizontal |
| Lote Android en emulador (#165 + #166) | PASS · Android 15, 16 KB, datos ficticios; ver «Lote Android» abajo |

Capturas de 360 × 800 con datos ficticios: [en reposo](E-024/conversion-reposo.png), [con envío](E-024/conversion-envio.png), [en anticipo](E-024/conversion-anticipo.png), [saneamiento en recolección](E-024/conversion-recoleccion.png) y [venta en tienda sin anticipo](E-024/conversion-mostrador.png).

## Revisión adversarial (código y diseño)

La revisión independiente de Codex (`gpt-6.2-sol`, sandbox `read-only`, excluyendo `docs/residencia/private/`) cubrió ambas mitades antes del cierre (`0` Blockers):

- **Código, validaciones y accesibilidad:**
  1. *Major (fecha calendario imposible):* `2026-02-31` pasaba la expresión regular previa y se mostraba como `mar 3 de mar`. Se agregó `isValidCalendarDate` para rechazar fechas inexistentes en formato y resumen y deshabilitar la confirmación con aviso explícito.
  2. *Major (retorno del foco en teclado):* al cerrar o elegir modalidad o turno desde teclado se perdía el foco al desmontar la opción. Se agregaron referencias (`refOf`, `closeSection`, `useLayoutEffect`) verificadas en Edge con `Enter` + `Espacio`.
  3. *Minor (turno obsoleto tras actualización del catálogo):* `validShipping` ahora exige `selectedShift` vigente dentro de `availableShifts`, no solo un ID previo.
  4. *Major (cobertura unitaria de saneamiento):* se extrajo y exportó `buildCleanDeliveryInput` junto con `isValidCalendarDate`, probados directamente en `OrdersComponents.test.ts` además del recorrido real en Edge.
- **Diseño UX (`08-protocolo-de-diseno.md`):**
  1. *Major P6 (Atrás con cambios sin guardar):* `OrderWizard` ahora detecta edición pendiente (`dirty`) y muestra confirmación en el lugar («¿Salir sin guardar este pedido?» con «Descartar» y «Seguir aquí») sin perder el bloqueo prioritario cuando `saving.current` está activo.
  2. *Major P1 (total ausente al elegir «Continuar sin anticipo»):* la fila `Anticipo` (`Sin anticipo · de $520.00`) permanece visible en todo momento para conservar el total de referencia antes de guardar.
  3. *Major (presupuesto de zonas largas en Dirección):* las zonas de envío se pliegan a 3 visibles con «Ver N zonas más» cuando hay más de 4. Respecto al gesto dorado del prototipo A aprobado, el ramo lleva su fotografía en cabecera y el énfasis dorado queda acotado a `color.goldText` en la unidad `MXN` y foco activo sin superficies doradas (P1).
  4. *Minors (aviso sin turnos y resumen largo de Tarjeta):* se cambió el aviso sin turnos a un estado neutral («No hay turnos de envío para esta fecha.») y se compactó el resumen plegado de tarjeta (`summarizeCard`, hasta 60 caracteres).

## Autoauditoría del paso 5

| Medida | Observación a 360 × 800 |
| --- | --- |
| Paso 0 (`¿Se arregla con el dato?`) | No: cambiar un rótulo no elimina los pasos, `GoldRibbon`, `PaperSegments` ni el recuadro dorado. Modelo mental (E-017, #123): al apartar una cotización aceptada o vender en tienda, la florista ve qué ramo y clienta es, completa fecha, entrega, tarjeta y anticipo en una sola pantalla y confirma. |
| Elementos visibles | 8 bloques en reposo: regreso, título con foto, 5 filas en el lugar (Fecha y hora, Entrega, Recibe, Tarjeta, Anticipo), «Continuar sin anticipo» y acción final. Al abrir `Anticipo`, las filas de entrega se pliegan en una sola fila resumen (`Entrega · …`) para mantenerse en ≤ 12 elementos. |
| Líneas de ayuda y de propósito | 0 líneas de ayuda («Escribe lo que recibiste.» eliminada) y 0 líneas de propósito. |
| Momentos dorados | 0 superficies `softGold` (P1); acento dorado en tinta (`#755B00`, contraste 5.73:1) en `MXN` y foco de escritura, junto con la foto del ramo. |
| Tarjetas, píldoras, eyebrows o datos repetidos | 0 tarjetas sin interacción, 0 píldoras, chips, segmentos ni eyebrows (P2 con check de tinta) y 0 datos repetidos. |
| Prueba del recién llegado | SKIP · pendiente de sesión presencial con florista de MACA. |
| Prueba en frío (`google/gemma-4-12b-qat`) | PASA en [reposo](E-024/conversion-reposo.png.frio.json) (`sha256: 0a57841e87c70de7c4272afd1a4bad752f160637163a097d25ba175d49cc6d6e`, reconoció pantalla para revisar detalles y guardar pedido) y PASA en [anticipo](E-024/conversion-anticipo.png.frio.json) (`sha256: 4ea475e4ae9b1beb9e1373561979ecbb007852fe10fc3d658e4ffb18d5db7118`, reconoció registro de pago y confirmación del pedido). LM Studio descargado al terminar (`lms unload --all`). |
| Primer vistazo (`google/gemma-4-12b-qat`) | PASA en [reposo](E-024/conversion-reposo.png.frio.json) (`zonas: [1, 1, 2]`: título, foto y filas antes que «Confirmar pedido») y PASA en [anticipo](E-024/conversion-anticipo.png.frio.json) (`zonas: [2, 1, 3]`: importe `150` y título antes de la acción al pie). |
| Tamaños de texto | Tokens aprobados: título 28/33 (`display`), encabezados de panel 18/24 (`heading`), importe 37/46 (`amountInput`), resumen de anticipo 22/28 serif, cuerpo 15/22 (`body`), etiquetas 13/19 (`small`), acción 15.5 (`button`). Ninguno inventado. |
| Contraste 4.5:1 y 3:1 | Sobre crema `#F5F1EA`: tinta `#2E4A63` 8.20:1, azul `#4A6D8C` 4.84:1, gris `#5E6873` 5.04:1, dorado `#755B00` 5.73:1, peligro `#9B2C2C` 6.68:1 y subrayado `#7D8A96` (`clientEditable`) ≥ 3:1. |
| Objetivos de 48 px | PASS · medidos en Edge en `Confirmar pedido`, `Guardar venta`, filas en el lugar y radios `PaperRow plain`. |

## Lote Android de #165 y #166 (4 de diciembre)

Se probó en el emulador Android 15 de 16 KB con el APK de QA x86_64 y datos ficticios, sin cuenta real. Resultados:

- **Conversión:**
  - pantalla única con cada dato en el lugar;
  - el primer Atrás cierra el teclado, el segundo pregunta antes de salir y el tercero conserva el borrador ([captura](E-024/android-atras-salir.png)).
- **Detalle del pedido (#165):**
  - D1-0001 muestra el ramo, la clienta, el saldo y los movimientos ([captura](E-024/android-detalle-165.png));
  - «Anotar pago» abre el teclado numérico, y Atrás lo cierra antes de salir;
  - la agenda muestra el pedido nuevo.
- **Texto grande:**
  - a 320 px con texto al 200 % las etiquetas partían palabras a la mitad;
  - con la corrección (`fontScale` ≥ 1.5), cada fila pone la etiqueta arriba y el valor debajo ([captura](E-024/android-conversion-texto-200.png));
  - PASS con el APK `d72776708fa4b00e…`.

Capturas adicionales: [conversión en reposo](E-024/android-conversion.png).

Este lote cierra la deuda `debt-e5d6cff77a90` de #165.

Fuera de este cambio, con texto al 200 % aparecieron cortes previos en el inicio de Cotizar («Por presupuesto»), en la tarjeta de la vista previa («TOTAL» y la vigencia) y en las etiquetas de la barra inferior. Quedan en el issue #190.
