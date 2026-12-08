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
- `InsumoScreen.tsx` y `RamoScreen.tsx` comparten `PhotoPicker` (`kit.tsx`). La foto de 172 px es el botón y una cámara chica en la esquina lo avisa. Al tocarla, un `Modal` transparente vela la pantalla y la ventana de la casa («Canal de contacto» de la ficha de la clienta) crece desde la cámara en 200 ms. Queda anclada justo debajo, medida con `measureInWindow`, o arriba si no cabe. Tiene «Tomar foto», «Elegir de tus fotos» y «Quitar la foto». Es la alternativa A de la ronda 2 de la foto, elegida por Ignacio el 8 dic 2026. Antes, la alternativa A de D-01 había copiado el enlace «Cambiar foto» del ramo. La foto elegida se guarda con `keepImage` y `rememberImage` al guardar la ficha, y «Guardar» espera a que termine de prepararse.
- `CatalogScreen.tsx` monta el lado oculto 400 ms después de abrir Catálogo, o antes si la florista cambia de pestaña o arrastra (R-06).
- `product/server/src/images.ts` ya sirve y almacena cualquier llave válida de 32 hexadecimales por cuenta vinculada; no requiere cambios de endpoints.

### D6. Ficha del insumo en el lugar

- `InsumoScreen.tsx` sigue la ficha de la ronda 3 que aprobó Ignacio (`prototipo-ficha-insumo-ronda3.html`, cuadros fin-A1 a fin-A10). Nombre y precio subrayados con lápiz se vuelven campos en el lugar; cada campo mide su texto con una copia oculta, como el precio del editor de cotizaciones. Compra, Cuántos trae, Unidad en la receta, Tipo y Precio de temporada son filas que se abren en el lugar; «Más detalles» guarda los otros nombres, la nota, la disponibilidad y el borrado; «Guardar insumo» es una acción de texto.
- Al salir con cambios pregunta «¿Salir sin guardar los cambios?». El paginador de Catálogo ignora sus eventos mientras una ficha lo cubre, porque en web el paginador oculto reporta desplazamiento 0.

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
| Poner, cambiar o quitar la foto de un insumo | Sin foto en el formulario | Tocar la foto: la ventana de la casa nace de la cámara con «Tomar foto», «Elegir de tus fotos» y «Quitar la foto» |
| Cambiar la foto de un ramo | Enlace «Cambiar foto» bajo la foto | La misma foto que se toca y la misma ventana |
| Editar un insumo | Formulario con campos en cajas | Ficha en el lugar: valores subrayados con lápiz, filas que se abren y «Guardar insumo» |
| Ver no disponibles / no se ofrecen | `Toggle` al pie | `Toggle` al final de la cuadrícula en ambos lados |
| Cargar desde Excel | Menú «⋯» → «Cargar desde Excel» | Fila «Cargar desde Excel ›» al final de la cuadrícula en ambos lados |
