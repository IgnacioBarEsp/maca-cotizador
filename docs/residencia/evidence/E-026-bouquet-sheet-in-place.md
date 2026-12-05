# E-026. Ficha del ramo en el lugar

Cambio asociado a [#168](https://github.com/IgnacioBarEsp/maca-cotizador/issues/168) (`bouquet-sheet-in-place`). Línea base anterior: `3a30373` (`origin/main`), con 477 pruebas Vitest y 9 Node en App y 107 en Shared; DoR 13/13 con `#164` cerrado en esa base. La alternativa A (nombre subrayado con lápiz e importe a la derecha, receta en el lugar con búsqueda integrada sin hojas modales, tamaños con «Normal base» y multiplicadores editables y «Otras opciones») fue aprobada por Ignacio el 1 de diciembre de 2026 (`RONDA1-FILTROS-Y-RAMO.md`). Todas las capturas y recorridos usan datos ficticios y la [foto demo de rosas pastel](../../../landing/assets/fotos/demo-rosas-pastel.webp).

## Inventario de acciones antes y después

| Acción | Entrada en el corte | Entrada después del cambio |
| --- | --- | --- |
| Renombrar el ramo | `Field` con etiqueta «Nombre» sobre tarjeta | Título subrayado con lápiz en tinta editado en el lugar + importe base de `type.display` (`$2,197.00`) |
| Agregar o cambiar flor o insumo | `InsumoPicker` modal | Búsqueda en línea dentro de la misma ficha (`Buscar flor o insumo`) sin subrayado en resultados |
| Cambiar unidad de línea (`paquete` / unidad) | Selector genérico en modal | Grupo de radio en línea sobre `PaperRow` con conversión física exacta (`Rational`) e idempotente |
| Ver recetas largas | Todas las líneas apiladas | Primeras 3 líneas visibles + fila «Ver N más» que despliega en el lugar sin ocultar «+ Agregar flor o insumo» |
| Administrar tamaños | Lista de variaciones genérica | Fila fija `Normal base` + filas editables (`Nombre` + `× factor` con cálculo `modelCost` al centavo) + `Quitar` |
| Descripción, costos, desactivar o borrar | Mezclados en el cuerpo y botones fijos | Colapsados en «Otras opciones», con confirmación en el lugar al borrar que se reinicia al cerrar |
| Regresar o cambiar de pestaña con cambios | Botón sin guarda al cambiar de pestaña y segundo Atrás destructivo | Confirmación en el lugar (`Tienes cambios sin guardar en este ramo.`); ni segundo Atrás ni cambio de pestaña descartan sin tocar «Salir sin guardar» |

## Verificación automática y en Edge

El [recorrido reproducible](../../../product/app/scripts/test-bouquet-sheet.mjs) abre `Ramo ficticio` en Edge con `SettingsFixture`, red saliente bloqueada y foto demo de rosas pastel.

| Validación | Resultado |
| --- | --- |
| App | PASS · 46 archivos, 482 pruebas de Vitest (`RamoScreen.test.ts` 6/6, `designContract.test.ts` 89/89, `vocabulary.test.ts` 86/86) y 9 de Node, `typecheck` PASS y `export:web:local` PASS |
| Shared | PASS · 11 archivos, 107 pruebas y `typecheck` PASS |
| OpenSpec local estricto | PASS · 18 de 18 antes del archivo y 17 de 17 después |
| Contrato visual (`designContract.test.ts`) | PASS · prohíbe `InsumoPicker`, `Chips`, `Eyebrow`, `PaperSegments`, `AmountPanel`, `Card` y color dorado en filas |
| Edge a 360 × 800 y 320 × 560 | PASS · 0 errores de consola; receta colapsada a 3 filas (`$2,197.00`), búsqueda sin subrayado y retorno de foco, alta y baja en línea, conversión exacta `0.5 paquete` → `2.5 manojo` idempotente, bloqueo por desborde en `Deluxe`, limpieza de confirmación al ocultar, doble Atrás y cambio de pestaña protegidos, persistencia tras guardar/reabrir y 320 px sin desborde ni botones < 48 px |
| Android 15 en emulador de 16 KB | PASS · el borrador sobrevive a dos pulsaciones de Atrás y a un cambio de pestaña. TalkBack vuelve al control de agregar al cerrar la búsqueda. Se resolvió `debt-70e1112570df`. |

Capturas de 360 × 800 con datos ficticios: ficha [en reposo](E-026/ficha-reposo.png), [búsqueda en línea](E-026/ficha-buscar.png) y [tamaños editados](E-026/ficha-tamanos.png).

### Atrás y foco en Android

Al subir la receta ficticia de dos a tres tallos, el primer Atrás abrió la confirmación y el segundo devolvió al borrador. El cambio de pestaña también lo protegió. «Guardar ramo» conservó los tres tallos al reabrir la ficha. El APK inicial tenía SHA-256 `E961CA697606AD53B6518050BC17CB3D030EF1ABCF3EF9E998984A16C3B1E234`.

Con TalkBack 15 activo, cerrar la búsqueda con Atrás llevaba [el foco a Catálogo](E-026/android-talkback-antes.png). Con «Cerrar búsqueda» podía ir a una cantidad de la receta. La corrección de Android espera el siguiente fotograma y envía el foco al botón que reemplaza al campo de búsqueda. El APK corregido devolvió el foco a «Agregar flor o insumo» por [Atrás](E-026/android-talkback-atras.png) y por [Cerrar búsqueda](E-026/android-talkback-cerrar.png), según el borde de foco de TalkBack en el emulador. SHA-256 `1FA54862BE8763DC43FDD87CF7966C30929C57938196D7506E02344A3637E219`. La evidencia registra el destino de foco. La locución no se grabó. [API de accesibilidad de React Native](https://reactnative.dev/docs/accessibilityinfo#sendaccessibilityevent).

Este ajuste cumple el retorno al disparador ya aprobado. Los elementos, las palabras, la jerarquía y las medidas de la ficha conservan la auditoría del paso 5.

## Revisión adversarial (código y diseño)

La revisión independiente de Codex (`gpt-6.2-sol`, sandbox `read-only`, excluyendo `docs/residencia/private/`) cubrió ambas mitades (`1` Blocker y `6` Majors de código corregidos; `0` Blockers en diseño):

- **Código, funcionalidad, accesibilidad e integridad monetaria:**
  1. *Blocker (Atrás dos veces y cambio de pestaña descartaban borrador):* en `RamoScreen.tsx`, una segunda pulsación de Atrás cierra la alerta sin llamar `onDone('')`; solo «Salir sin guardar» descarta el borrador. Se añadió `onGuardChange` hacia `CatalogScreen.tsx` y `Root.tsx` para bloquear cambios de pestaña (`BottomNav`; Ajustes solo se alcanza desde ahí) mientras hay cambios sin guardar y mostrar la confirmación en el lugar.
  2. *Major (guardar solo el nombre podía sobrescribir receta y tamaños sincronizados):* se exportó `normalizedModelBase` para normalizar `qty` y `multiplier` en `base` igual que al guardar (`'2.000'` → `'2'`), verificado con `MemoryRecordStore` + `SyncEngine` en `RamoScreen.test.ts`.
  3. *Major (cotizar ficha limpia con datos obsoletos):* `RamoScreen.tsx` sincroniza el formulario si está limpio cuando cambia `liveModel`, valida al pulsar «Cotizar este ramo» que siga existiendo, esté activo y calcule sin errores, y deshabilita cotizar mientras guarda.
  4. *Major (unidad no idempotente y cambio sin conversión):* se extrajo `convertMeasureQty` con `Rational`: repetir la opción ya elegida no altera la cantidad ni marca sucio; cambiar entre paquete y unidad convierte de forma exacta (`0.5` paquete de 5 → `2.5` manojos) o pide captura explícita si no es representable (`1 / 3` → `null`); reemplazar el material ajusta `paquete` a `unidad` cuando el nuevo material no se compra por paquete.
  5. *Major (desborde en tamaños o base):* se extrajo `validateBouquetCosts`, distinguiendo insumo faltante de desborde (`overflow`), marcando la fila culpable y bloqueando el guardado cuando excede el rango persistible.
  6. *Major (carrera de foto e hilos pendientes):* `photoSeq` e invalidez de desmontaje descartan lecturas tardías, difieren `keepImage` hasta el guardado real y bloquean guardar mientras se selecciona foto.
  7. *Major (limpieza de confirmación, «Dejar de ofrecerlo» y retorno de foco):* ocultar «Otras opciones» limpia `confirmDelete`; «Dejar de ofrecerlo» actualiza el borrador cuando hay cambios sin guardar; se incorporó mapa de `controls` refs + `useLayoutEffect` (igual que `QuoteFlow`) para enfocar entradas nuevas y devolver foco al disparador.
  8. *Minor (aserciones débiles):* `RamoScreen.test.ts` verifica importes literales independientes (`$780.00`, `$1,170.00`) y pruebas unitarias de los 4 puntos anteriores; `test-bouquet-sheet.mjs` verifica estilos sobre todos los nodos hijos de resultados, retorno de foco y guardas completas.
- **Diseño UX (`08-protocolo-de-diseno.md`):**
  - *0 Blockers.*
  - *Major 1 (búsqueda en frío `ficha-buscar.png` y rutas en `--orden` inicial):* se repitió Gemma 4 pasando nombres de zonas en `--orden` (`La foto y el precio del ramo|...` y `El buscador y el resultado Girasol ficticio|...`); el primer vistazo dio `PASA` en ambas capturas y la FALLA en frío sobre el estado de búsqueda en línea se registra como aceptado por Ignacio bajo el diseño sin hojas modales aprobado el 1 de diciembre.
  - *Major 2 (duda costo vs venta y multiplicador):* en código se añadió `accessibilityLabel="Precio de venta base, …"`, manteniendo exactamente la redacción visual («Normal base», `×`) aprobada por Ignacio en Ronda 1 (`RONDA1-FILTROS-Y-RAMO.md`).
  - *Minor 1 (`SearchBox` contraste en reposo en `kit.tsx`):* observación transversal de `kit.tsx` conservada sin editar el kit compartido para evitar colisiones entre ramas abiertas; el estado con foco conserva el contorno `#4A6D8C` (>= 3:1).
  - *Minor 2 (chequeo real de 320 px y tipografía 26 px):* `titleRow` ahora permite `flexWrap: 'wrap'` para apilar nombre e importe sin compresión, `titlePrice` adopta el token aprobado `type.display` (28/33 serif), y `test-bouquet-sheet.mjs` mide objetivo >= 48 px a 320 × 560.

### Revisión de la integración con `main` (4 de diciembre)

OpenCode (`big-pickle`, solo lectura) revisó la guarda de salida tras integrar `main` hasta #178: 0 Blockers, 1 Major, 3 Minors y 1 pregunta.

- **Major M1, corregido:** «Salir sin guardar» tras tocar otra pestaña dejaba a la florista en la lista de Catálogo. Ahora la guarda recibe el destino y lo cumple al descartar. `test-bouquet-sheet.mjs` lo comprueba con Pedidos.
- **Minor m1, corregido:** `Root` pasa `onGuardChange` estable (`useCallback`), y la guarda ya no se registra en cada render.
- **Minor m3, corregido:** esta evidencia ya no nombra `openAccount`, que `main` retiró con la barra de marca.
- **Minor m2, pendiente sin riesgo actual:** Atrás de Android llega primero a la ficha por orden de registro. Falta una prueba unitaria con `TabRootBack` y la ficha con cambios.
- **Pregunta Q1, fuera de alcance:** la ficha del insumo y la carga desde Excel no tienen guarda de pestaña, igual que en `main`. Se verá con #120.

## Autoauditoría del paso 5

| Medida | Observación a 360 × 800 |
| --- | --- |
| Paso 0 (`¿Se arregla con el dato?`) | No: `InsumoPicker` modal, `Chips` y `PriceBox` contradicen el protocolo 08 de edición en el lugar. Modelo mental (#168, `RONDA1-FILTROS-Y-RAMO.md`, `D-012` y `08-protocolo-de-diseno.md`): la florista entra por foto y nombre del ramo, ve su receta con cantidades en unidad/paquete de florería (`tallo`, `paquete`, `pliego`), ajusta tamaños multiplicando la receta base y cotiza o guarda en el lugar. |
| Elementos visibles | 11 elementos en reposo a 360 × 800 (regreso `< Catálogo`, foto, `Cambiar foto`, título+lápiz e importe, 3 filas de receta con stepper, `Ver 2 más`, `+ Agregar flor o insumo`, y pie `Cotizar este ramo`; sin contar la barra inferior de pestañas) ≤ 12. |
| Líneas de ayuda y de propósito | 0 líneas de ayuda y 0 líneas de propósito. |
| Momentos dorados | 0 adornos ni botones dorados adicionales; la foto protagonista y los gestos discretos en tinta conservan la jerarquía calmada de la casa. |
| Tarjetas, píldoras, eyebrows o datos repetidos | 0 `InsumoPicker`, 0 `Chips`, 0 `Eyebrow`, 0 `PaperSegments`, 0 `Card`, 0 `AmountPanel`, 0 etiquetas «Receta», «Tamaños» o «Se cuenta en». |
| Prueba del recién llegado | SKIP · pendiente de sesión presencial con florista de MACA. |
| Prueba en frío (`google/gemma-4-12b-qat`) | `ficha-reposo.png` (`sha256: 06b96b46a8e2ddde0a808ecd1b9be0e900b1655b82e4a2209fe8812479c59a79`): **PASA** (reconoció ficha de detalles del ramo en catálogo para revisar ingredientes/precio y cotizar). `ficha-buscar.png` (`sha256: f2c823c1b150662b162ae9a277f678e952fbc3605ac759e5a40251df41e6aad1`): **FALLA** declarada real porque el estado de búsqueda en línea comparte vista con tamaños y el pie «Cotizar este ramo»; se registra como aceptado por Ignacio según el diseño en el lugar sin hojas modales aprobado en ronda 1 el 1 de diciembre de 2026 (`RONDA1-FILTROS-Y-RAMO.md`). LM Studio descargado tras la corrida (`lms unload --all`, `lms ps` vacío). |
| Primer vistazo (`google/gemma-4-12b-qat`) | **PASA** en [reposo](E-026/ficha-reposo.png.frio.json) (`zonas: [1, 2, 0]`: foto y precio del ramo + receta primero, acción fuera de las 3 primeras zonas) y **PASA** en [búsqueda](E-026/ficha-buscar.png.frio.json) (`zonas: [1, 2, 3]`: buscador y resultado antes que `Cotizar este ramo`). |
| Tamaños de texto | Tokens aprobados (`theme.ts`): nombre e importe principal `type.display` (28/33 serif), fila de receta `15` semibold y `small` `12.5/17`, tamaño `type.heading`, precios de tamaños `18/24` serif, nota/buscador `16`. |
| Contraste 4.5:1 y 3:1 | Tinta `#2E4A63` 8.20:1, azul `#4A6D8C` 4.84:1, gris `#5E6873` 5.04:1, subrayado editable `3.14:1` (>= 3:1) sobre crema `#F5F1EA`. Observación menor anotada sobre borde de `SearchBox` en reposo de `kit.tsx` (focus ring sí supera 3:1). |
| Objetivos de 48 px | PASS · medidos en Edge (`>= 48 px`) en `Cotizar este ramo` / `Guardar ramo` tanto a 360 × 800 como a 320 × 560, círculos de 36 px dentro de objetivos de 48 × 48 px en `Stepper`, y controles `Tap` en filas y opciones. |
