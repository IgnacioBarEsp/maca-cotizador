# Diseño técnico: Catálogo B con pestañas y cuadrícula de fotos (`catalog-tabs-grid`)

## Referencia visual aprobada

- Prototipo aprobado: `docs/residencia/private/auditoria-pantallas/catalogo/prototipo-catalogo-ronda4.html` (variante B, `data-control="arriba"`).
- Elección de Ignacio el 2 de diciembre de 2026 en #120: «B Me gusto mas».
- Protocolo aplicado: `docs/residencia/ux/08-protocolo-de-diseno.md` y `docs/residencia/ux/09-aprendizajes-121.md`.

## Decisiones de diseño

### D1. Estructura fija y paginador horizontal de dos paneles permanentes

- La cabecera fija empieza con «Catálogo» y «+», seguida por las pestañas y el buscador. Conserva la retirada de `BrandBar` de #171. El título puede envolver dentro de su espacio y el botón mantiene 48 × 48 px con texto al 200 %.
- El cuerpo usa un `ScrollView` horizontal con `pagingEnabled`, `directionalLockEnabled` y `nestedScrollEnabled` (en web, además `scrollSnapType: 'x mandatory'` y `overscrollBehaviorX: 'contain'`).
- Cada panel tiene su propia `FlatList` vertical, con columnas medidas según el ancho y la escala de texto. En tamaño estándar usa dos columnas en teléfono, tres desde 600 px y cuatro desde 900 px.
- Cada panel conserva su posición vertical al cambiar de pestaña y la restaura al volver de una ficha o cambiar de columnas, hasta el límite disponible del nuevo contenido. En nativo también se actualiza la pestaña al soltar un arrastre sin inercia.
- El panel inactivo usa `importantForAccessibility="no-hide-descendants"` y, en web, `aria-hidden` e `inert`. El teclado recorre el panel activo.

### D2. Pestañas accesibles y puntos indicadores

- Las pestañas «Ramos» e «Insumos» viven en un contenedor `accessibilityRole="tablist"` con `accessibilityLabel="Vistas del catálogo"`.
- Cada pestaña usa `Tap` con `accessibilityRole="tab"`, `selected={active}`, `tabIndex={active ? 0 : -1}` en web y soporte de teclado (`ArrowLeft`, `ArrowRight`, `Home`, `End`) que cambia la vista y mueve el foco a la pestaña destino.
- El indicador visual de pestaña activa combina texto en `color.ink` con peso `sansBold` y una barra de 28 × 2 px debajo del texto, separada en el flujo aun al ampliar la letra.
- Los dos puntos sobre la barra inferior (`minHeight: 21`, 5 px en `color.muted` y 7 px en `color.ink`) son puramente visuales (`aria-hidden` / `importantForAccessibility="no-hide-descendants"`).

### D3. Tarjetas fotográficas sin cajas blancas ni píldoras

- Tanto ramos como insumos usan exactamente la misma proporción de foto (`height = Math.round(columnWidth * 1.1)`, relación 4 : 4.4) con `borderRadius: radius.lg` (14 px) sobre `color.photo` (`#EFE5D8`), sin fondo blanco, sin borde ni sombra.
- Debajo de la foto: nombre en `LibreCaslonText` 17/21 px (`color.ink`), y una nota en `PlusJakartaSans` 12/17 px (`color.muted`) con el precio en `LibreCaslonText` 16/20 px (`color.ink`), seguido de detalle y estado («No se ofrece» / «No disponible») como texto corrido, o aviso en `color.danger` («Revisa la receta» / «Falta precio»).
- Catálogo B conserva cero acentos dorados. Las fotos sobre crema dan identidad a la pantalla y los importes incluyen centavos, incluido `$0.00`.
- Al usar `FlatList` con ventanas (`initialNumToRender`, `maxToRenderPerBatch`, `windowSize`), `useImage` solo prepara las fotos cercanas al área visible.

### D4. Alta directa con «+» y utilidades al final

- El botón «+» de la fila del título (48 × 48 px) tiene `accessibilityLabel` dinámico («Agregar un ramo» o «Agregar flor o insumo») y abre directamente la ficha nueva del lado activo sin menú intermedio.
- Al final de la `FlatList` de cada lado va el bloque de utilidades separado por una línea `color.line`:
  1. Fila táctil «Cargar desde Excel» (48 px mínimo, texto en `color.blue`, chevron derecho) que abre `ImportScreen`.
  2. «Mostrar lo que no está disponible», separado por espacio. Ambas etiquetas usan 14/20 px.
- `CatalogMenu.tsx` se conserva sin borrar código muerto automáticamente, pero deja de usarse en `CatalogScreen.tsx`.

### D5. Foto opcional por insumo

- `product/shared/src/domain/dictionary.ts` añade `photoKey: opt(text(200))` a `RULES.material`, igual que `RULES.model`.
- `product/app/src/catalog/repository.ts` agrega `photoKey: string | null` a `MaterialRecord` y `photoKey?: string | null` a `MaterialInput`. Registros sin `photoKey` se leen como `null` sin migración.
- La cuadrícula usa `useImage` para leer fotos existentes. Sin foto, `Photo` recibe `fallback={{ material: kind }}` y dibuja `MaterialArt` (`art.tsx`): una flor, follaje, un moño o una etiqueta según el tipo, en lugar del ramo SVG completo (D-06, 8 dic 2026). El dibujo suelto también baja el costo de montar Insumos en el Galaxy S21.
- `InsumoScreen.tsx` usa el mismo control de foto que `RamoScreen.tsx` (alternativa A de D-01, elegida por Ignacio el 8 dic 2026): `Photo` de 172 px, «Tomar foto» discreto y opciones «Tomar foto», «Elegir de tus fotos», «Quitar la foto» y «Cerrar opciones de foto». La foto elegida se guarda con `keepImage` y `rememberImage` al guardar la ficha, y «Guardar» espera a que termine de prepararse.
- `CatalogScreen.tsx` monta el lado oculto 400 ms después de abrir Catálogo, o antes si la florista cambia de pestaña o arrastra (R-06).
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
| Consultar foto de un insumo | Lista de texto | Foto existente o respaldo ilustrado en la tarjeta |
| Ver no disponibles / no se ofrecen | `Toggle` al pie | `Toggle` al final de la cuadrícula en ambos lados |
| Cargar desde Excel | Menú «⋯» → «Cargar desde Excel» | Fila «Cargar desde Excel ›» al final de la cuadrícula en ambos lados |
