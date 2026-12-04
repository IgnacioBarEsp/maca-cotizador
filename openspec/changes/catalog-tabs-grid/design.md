# Diseño técnico: Catálogo B con pestañas y cuadrícula de fotos (`catalog-tabs-grid`)

## Referencia visual aprobada

- Prototipo aprobado: `docs/residencia/private/auditoria-pantallas/catalogo/prototipo-catalogo-ronda4.html` (variante B, `data-control="arriba"`).
- Elección de Ignacio el 2 de diciembre de 2026 en #120: «B Me gusto mas».
- Protocolo aplicado: `docs/residencia/ux/08-protocolo-de-diseno.md` y `docs/residencia/ux/09-aprendizajes-121.md`.

## Decisiones de diseño

### D1. Estructura fija y paginador horizontal de dos paneles permanentes

- La cabecera (`Catálogo` + `+`, pestañas `Ramos` / `Insumos`, y `SearchBox`) permanece fija fuera del área desplazable. `BrandBar` se mantiene arriba hasta coordinar su retirada con #171.
- El cuerpo usa un `ScrollView` horizontal con `pagingEnabled`, `directionalLockEnabled` y `nestedScrollEnabled` (en web, además `scrollSnapType: 'x mandatory'` y `overscrollBehaviorX: 'contain'`).
- Dentro del paginador viven dos paneles permanentes (`Ramos` e `Insumos`), cada uno con su propia `FlatList` vertical de columnas medidas (`numColumns`: 2 en teléfono, 3 a partir de 600 px, 4 a partir de 900 px).
- Cada panel guarda su posición de desplazamiento en una referencia por pestaña y la restaura al volver de una ficha (`RamoScreen`, `InsumoScreen`, `ImportScreen`), además de conservarla intacta al cambiar de pestaña porque ambos paneles permanecen montados.
- El panel inactivo se marca con `importantForAccessibility="no-hide-descendants"` y `aria-hidden` en web para que teclado y lectores de pantalla solo recorran el panel activo.

### D2. Pestañas accesibles y puntos indicadores

- Las pestañas «Ramos» e «Insumos» viven en un contenedor `accessibilityRole="tablist"` con `accessibilityLabel="Vistas del catálogo"`.
- Cada pestaña usa `Tap` con `accessibilityRole="tab"`, `selected={active}`, `tabIndex={active ? 0 : -1}` en web y soporte de teclado (`ArrowLeft`, `ArrowRight`, `Home`, `End`) que cambia la vista y mueve el foco a la pestaña destino.
- El indicador visual de pestaña activa es texto en `color.ink` con peso `sansBold` y una barra inferior de 28 × 2 px en `color.ink`.
- Los dos puntos sobre la barra inferior (`minHeight: 21`, 5 px en `color.muted` y 7 px en `color.ink`) son puramente visuales (`aria-hidden` / `importantForAccessibility="no-hide-descendants"`).

### D3. Tarjetas fotográficas sin cajas blancas ni píldoras

- Tanto ramos como insumos usan exactamente la misma proporción de foto (`height = Math.round(columnWidth * 1.1)`, relación 4 : 4.4) con `borderRadius: radius.lg` (14 px) sobre `color.photo` (`#EFE5D8`), sin fondo blanco, sin borde ni sombra.
- Debajo de la foto: nombre en `LibreCaslonText` 17/21 px (`color.ink`), y una nota en `PlusJakartaSans` 12/17 px (`color.muted`) con el precio en `LibreCaslonText` 16/20 px (`color.ink`), seguido de detalle y estado («No se ofrece» / «No disponible») como texto corrido, o aviso en `color.danger` («Revisa la receta» / «Falta precio»).
- Cero `<Tag>`, `<Chips>`, `<Segmented>`, `<Card>`, `<Eyebrow>`, `type.label`, `type.eyebrow` ni acentos dorados en `CatalogScreen.tsx`; el único momento dorado de la pantalla sigue siendo la marca en `BrandBar`.
- Al usar `FlatList` con ventanas (`initialNumToRender`, `maxToRenderPerBatch`, `windowSize`), `useImage` solo prepara las fotos cercanas al área visible.

### D4. Alta directa con «+» y utilidades al final

- El botón «+» de la fila del título (48 × 48 px) tiene `accessibilityLabel` dinámico («Agregar un ramo» o «Agregar flor o insumo») y abre directamente la ficha nueva del lado activo sin menú intermedio.
- Al final de la `FlatList` de cada lado va el bloque de utilidades separado por una línea `color.line`:
  1. Fila táctil «Cargar desde Excel» (48 px mínimo, texto en `color.blue`, chevron derecho) que abre `ImportScreen`.
  2. Separador y `<Toggle label="Mostrar lo que no está disponible" ... />`.
- `CatalogMenu.tsx` se conserva sin borrar código muerto automáticamente, pero deja de usarse en `CatalogScreen.tsx`.

### D5. Foto opcional por insumo

- `product/shared/src/domain/dictionary.ts` añade `photoKey: opt(text(200))` a `RULES.material`, igual que `RULES.model`.
- `product/app/src/catalog/repository.ts` agrega `photoKey: string | null` a `MaterialRecord` y `photoKey?: string | null` a `MaterialInput`. Registros sin `photoKey` se leen como `null` sin migración.
- `product/app/src/ui/InsumoScreen.tsx` agrega el bloque de foto (vista previa con respaldo `bouquetFor`, «Tomar foto» / «Cambiar foto», «Elegir de tus fotos», «Quitar la foto» y aviso si la foto fue rechazada) reutilizando `takePhoto`, `keepImage`, `newImageKey`, `rememberImage` y `useImage`.
- `product/server/src/images.ts` ya sirve y almacena cualquier llave válida de 32 hexadecimales por cuenta vinculada; no requiere cambios de endpoints.

## Inventario de acciones (antes y después)

| Acción | Antes | Después |
|---|---|---|
| Cambiar entre Ramos e Insumos | `Segmented` («Ramos» / «Flores e insumos») | Pestañas accesibles «Ramos» / «Insumos» arriba + gesto horizontal + flechas de teclado |
| Buscar ramo, flor o insumo (con sinónimos) | `SearchBox` | `SearchBox` compartido («Ramo, flor o insumo»), filtra ambos lados y reinicia scroll |
| Agregar un ramo | Menú «⋯» → «Agregar un ramo» | Botón «+» directo en la fila del título cuando Ramos está activo |
| Agregar flor o insumo | Menú «⋯» → «Agregar flor o insumo» | Botón «+» directo en la fila del título cuando Insumos está activo |
| Abrir ficha de ramo | Tocar `RamoCard` | Tocar tarjeta de foto de ramo |
| Abrir ficha de insumo | Tocar `ListItem` | Tocar tarjeta de foto de insumo |
| Foto en insumo | No existía | Tomar, elegir o quitar foto en `InsumoScreen` con respaldo visual |
| Ver no disponibles / no se ofrecen | `Toggle` al pie | `Toggle` al final de la cuadrícula en ambos lados |
| Cargar desde Excel | Menú «⋯» → «Cargar desde Excel» | Fila «Cargar desde Excel ›» al final de la cuadrícula en ambos lados |
