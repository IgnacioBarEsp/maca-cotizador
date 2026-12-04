# E-034 — Catálogo B con pestañas y cuadrícula de fotos (#120)

Fecha: 4 de diciembre de 2026  
Issue: [#120](https://github.com/IgnacioBarEsp/maca-cotizador/issues/120)  
Change OpenSpec: [`openspec/changes/catalog-tabs-grid/`](../../../openspec/changes/catalog-tabs-grid/proposal.md)  
Diseño aprobado: alternativa B de la ronda 4 («B Me gusto mas», Ignacio, 2 de diciembre de 2026).  
Datos y fotos: **solo datos ficticios** y fotos demo versionadas (`landing/assets/fotos/demo-*.webp`); **ninguna** foto ni dato de `docs/residencia/private/`.

## 1. Resumen de lo implementado

- **Catálogo B (`product/app/src/ui/CatalogScreen.tsx`):**
  - Cabecera fija fuera de la cuadrícula con título fijo «Catálogo», botón «+» directo (48 × 48 px) que abre «Agregar un ramo» o «Agregar flor o insumo» según el lado activo, pestañas accesibles «Ramos» e «Insumos» (`accessibilityRole="tablist"` / `accessibilityRole="tab"`, `aria-selected`, navegación por flechas, `Home` y `End` en web) y buscador compartido («Ramo, flor o insumo»).
  - Paginador horizontal (`ScrollView` horizontal con `pagingEnabled`, `directionalLockEnabled`, `nestedScrollEnabled` y `scroll-snap` en web) con dos `FlatList` permanentes de columnas medidas (2 en teléfono, 3 desde 600 px, 4 desde 900 px) y proporción de foto 4 : 4.4 (`height = Math.round(cardWidth * 1.1)`).
  - Conservación de la posición vertical propia de cada lado al cambiar por toque, teclado o gesto horizontal, y al regresar de una ficha (`RamoScreen`, `InsumoScreen`, `ImportScreen`).
  - Al final de la cuadrícula en ambos lados: «Cargar desde Excel ›» y «Mostrar lo que no está disponible».
  - Al pie sobre la barra de navegación: dos puntos indicadores decorativos (`aria-hidden`).
  - Sin chips, píldoras, eyebrows, tarjetas blancas, segmentos ni líneas de ayuda; el único momento dorado de la pantalla es la marca en `BrandBar`.
- **Foto opcional por insumo (`product/shared/src/domain/dictionary.ts`, `product/app/src/catalog/repository.ts`, `product/app/src/ui/InsumoScreen.tsx`):**
  - `material.photoKey` opcional en el diccionario compartido y en `MaterialRecord` / `MaterialInput`; registros previos sin `photoKey` siguen siendo legibles como `null`.
  - `InsumoScreen` reutiliza `takePhoto`, `keepImage`, `newImageKey`, `rememberImage` y `useImage` (límite de 400 KB y canal privado `product/server/src/images.ts` sin nuevos endpoints). Los insumos sin foto muestran el respaldo visual ilustrado (`bouquetFor`).

## 2. Inventario de acciones (antes y después)

| Acción | Antes | Después | Estado |
|---|---|---|---|
| Cambiar entre Ramos e Insumos | `Segmented` («Ramos» / «Flores e insumos») | Pestañas «Ramos» e «Insumos» arriba + gesto horizontal + teclado | Conservada y ampliada |
| Buscar ramo, flor o insumo (con sinónimos) | `SearchBox` | `SearchBox` compartido («Ramo, flor o insumo»), reinicia scroll | Conservada |
| Agregar un ramo | Menú «⋯» → «Agregar un ramo» | Botón «+» directo en cabecera cuando Ramos está activo | Conservada (directa) |
| Agregar flor o insumo | Menú «⋯» → «Agregar flor o insumo» | Botón «+» directo en cabecera cuando Insumos está activo | Conservada (directa) |
| Abrir ficha de ramo | Tocar `RamoCard` | Tocar tarjeta fotográfica de ramo | Conservada |
| Abrir ficha de insumo | Tocar `ListItem` | Tocar tarjeta fotográfica de insumo | Conservada |
| Foto en insumo | No existía | Tomar, elegir o quitar foto en `InsumoScreen` | Agregada |
| Ver no disponibles / no se ofrecen | `Toggle` al pie | `Toggle` al final de la cuadrícula en ambos lados | Conservada |
| Cargar desde Excel | Menú «⋯» → «Cargar desde Excel» | Fila «Cargar desde Excel ›» al final de la cuadrícula | Conservada |

## 3. Validaciones automáticas

| Comprobación | Resultado | Detalle |
|---|---|---|
| `openspec validate catalog-tabs-grid --strict` | PASS | `Change 'catalog-tabs-grid' is valid` |
| App typecheck (`product/app`, `npm run typecheck`) | PASS | `tsc --noEmit` sin errores |
| App Vitest (`product/app`, `npm test`) | PASS | 47 archivos, 486 pruebas (incluye `designContract.test.ts` con 90 pruebas y mutaciones negativas para Catálogo B, `vocabulary.test.ts` con 86 pruebas y `CatalogScreen.test.ts` con 3 pruebas) |
| App Node (`product/app`, `npm test`) | PASS | 9 pruebas de scripts (`check-web-export-env.test.mjs`, `audit-orders-dom.test.mjs`) |
| Shared (`product/shared`, `npm run typecheck` + `npm test`) | PASS | `tsc --noEmit` + 11 archivos, 107 pruebas (incluye validación de `material.photoKey` en `dictionary.test.ts`) |
| Worker (`product/server`, `npm run typecheck` + `npm test`) | PASS | `tsc --noEmit` + 14 archivos, 123 pruebas |
| Recorrido Edge (`product/app/scripts/test-catalog-tabs.mjs`) | PASS | 360 × 800 y 320 × 560, 0 `pageerror` |

## 4. Recorrido en Edge y capturas

El [recorrido reproducible](../../../product/app/scripts/test-catalog-tabs.mjs) con el fixture offline [`catalog-tabs.tsx`](../../../product/app/scripts/fixtures/catalog-tabs.tsx) (datos ficticios y solo fotos `landing/assets/fotos/demo-*.webp`, con la red saliente bloqueada) comprobó:

- **360 × 800:** cabecera fija, pestañas «Ramos» e «Insumos» con `role="tab"`, `aria-selected`, ancho ≥ 140 px y alto ≥ 48 px, botón «+» ≥ 48 px, cuadrícula de dos columnas parejas, desplazamiento vertical independiente al cambiar por toque y por teclado (`ArrowLeft` / `ArrowRight`), alta directa con «+» en ambos lados, búsqueda por sinónimo (`follaje` → «Eucalipto»), interruptor «Mostrar lo que no está disponible» («Papel mate»), apertura de ficha y «Cargar desde Excel».
- **320 × 560:** sin desbordamiento horizontal (`scrollWidth <= 320`), cambio de pestaña y dos columnas equilibradas.

| Vista | Captura |
|---|---|
| Ramos (360 × 800) | ![Catálogo B — Ramos 360×800](E-034/catalogo-ramos-360.png) |
| Insumos (360 × 800) | ![Catálogo B — Insumos 360×800](E-034/catalogo-insumos-360.png) |
| Insumos al pie con Excel y disponibilidad (360 × 800) | ![Catálogo B — Pie de Insumos 360×800](E-034/catalogo-insumos-pie-360.png) |
| Ramos (320 × 560) | ![Catálogo B — Ramos 320×560](E-034/catalogo-ramos-320.png) |
| Insumos (320 × 560) | ![Catálogo B — Insumos 320×560](E-034/catalogo-insumos-320.png) |

Diferencia registrada frente al prototipo de ronda 4: `BrandBar` permanece arriba en la app real porque su retirada se coordina con #171 (según #120).

## 5. Autoauditoría (paso 5 del protocolo de diseño)

| Medida | Límite | Resultado observado |
|---|---|---|
| Elementos visibles (360 × 800) | ≤ 12 | 9 grupos (marca, título «Catálogo», «+», pestañas «Ramos»/«Insumos», buscador, cuadrícula de datos propios, utilidades al pie al desplazar y dos puntos; la barra inferior no cuenta). **PASA** |
| Líneas de ayuda | 0, o una justificada | 0. **PASA** |
| Momentos dorados | 1 | 1 (la marca MACA en `BrandBar`; 0 dorados en `CatalogScreen.tsx`). **PASA** |
| Tarjetas o fondos blancos sin interacción | 0 | 0 (fotos directo sobre crema `#F5F1EA`). **PASA** |
| Píldoras, chips, badges o eyebrows | 0 | 0 (verificado por `designContract.test.ts` con mutaciones negativas). **PASA** |
| Datos repetidos | 0 | 0. **PASA** |
| Prueba del recién llegado (nombrar en 5 s qué hace cada cosa) | Pasa | Registrada en ronda 4; sin controles nuevos inventados. **PASA** |
| ¿Se arregla con el dato? (paso 0) | Respondido por escrito | Respondido en ronda 4: cambiar un rótulo no unifica insumos en cuadrícula fotográfica ni habilita cambio por gesto horizontal ni fotos por insumo. **PASA** |
| Prueba en frío: una florista del taller ve solo la captura y dice para qué sirve y qué hace la acción principal | Registrada con su respuesta; si falla, aceptada por Ignacio | **FALLA (aceptado por Ignacio):** en ronda 4 el modelo local mencionó «+» y el inventario y solo en la pregunta dirigida nombró el cambio de pestaña; Ignacio eligió B explícitamente el 2 de diciembre de 2026 («B Me gusto mas»). |
| Línea de propósito | 0, o 1 si el título no alcanza | 0 («Catálogo» basta). **PASA** |
| Primer vistazo (captura desenfocada): la acción no se ve antes que lo importante | Registrado con su respuesta; si falla, aceptado por Ignacio | **PASA:** en ronda 4 las fotos y el título se vieron antes que los controles. |
| Tamaños de texto | Los de la pantalla aprobada más parecida; ninguno inventado | Copiados del prototipo aprobado de ronda 4 B (`28/33` título, `17/21` nombre serif, `16/20` precio serif, `14/20` pestañas/Excel, `12/17` nota). **PASA** |
| Contraste del texto 4.5:1 y de los indicadores de control 3:1 | Pasa | Tinta `#2E4A63` 8.20:1, gris `#5E6873` 5.04:1, azul `#4A6D8C` 4.84:1 sobre crema `#F5F1EA`; pista apagada `#6F7C89` ≥ 3:1 (cubierto en `designContract.test.ts`). **PASA** |
| Objetivos de 48 px | Pasa | Pestañas, «+», buscador, «Cargar desde Excel» e interruptor miden ≥ 48 px (verificado en Edge). **PASA** |

## 6. Pendientes / fuera de este entorno

- **SKIP — Dispositivo físico (Galaxy S21 / Android) y lectores de pantalla (TalkBack / VoiceOver):** no hay teléfono ni emulador Android conectado en este entorno; el gesto horizontal táctil en Android y la lectura con TalkBack/VoiceOver quedan pendientes para el lote de verificación física.
- **SKIP — Sincronización de foto de insumo entre dos dispositivos de prueba contra Worker remoto:** se validó localmente `material.photoKey` en diccionario, repositorio y pruebas del Worker (`images.test.ts`), pero no se ejecutó una prueba en vivo con dos cuentas en QA remoto.
- **Pendiente de cierre:** revisión adversarial (código y diseño), archivo del change y PR quedan a cargo de Claude según las instrucciones de la tarea.

## 7. Preguntas para Ignacio

1. **Retirada de `BrandBar` en Catálogo:** por #120 mantuvimos `BrandBar` arriba coordinado con #171 (con 20 px de aire superior para que no toque el título «Catálogo»). ¿Se queda así hasta #171 o prefieres retirarla ya en esta pantalla?
2. **Formato de precios en las tarjetas (`$520.00` vs `$520`):** `formatMoney` de la app muestra siempre dos decimales (`$520.00`), mientras que en el prototipo de ronda 4 aparecían enteros (`$520`). ¿Conservamos el `formatMoney` actual con centavos o preferirías omitir `.00` en Catálogo?
3. **`CatalogMenu.tsx` sin uso:** se conservó el archivo sin eliminarlo automáticamente por regla de no borrar código muerto. ¿Confirmas retirarlo al archivar #120?
