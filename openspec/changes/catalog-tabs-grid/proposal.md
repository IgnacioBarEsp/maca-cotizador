Issue de origen: [#120, «Catálogo más vivo: flores e insumos con foto en cuadrícula y acciones al mantener presionado»](https://github.com/IgnacioBarEsp/maca-cotizador/issues/120). **Advances:** #120 con Catálogo B y fotos opcionales para insumos; las acciones por pulsación larga y la animación de edición quedan fuera de este change.

Diseño aprobado: alternativa B de la ronda 4 (`docs/residencia/private/auditoria-pantallas/catalogo/prototipo-catalogo-ronda4.html` y `ronda4-catalogo-con-scroll.md`), elegida por Ignacio el 2 de diciembre de 2026 («B Me gusto mas»). Las capturas públicas usan únicamente datos ficticios y fotos demo versionadas (`landing/assets/fotos/demo-*.webp`).

## TLDR

Catálogo adopta la alternativa B aprobada: cabecera fija con título «Catálogo», botón «+» directo para el lado activo, pestañas accesibles «Ramos» e «Insumos» arriba, buscador compartido, dos cuadrículas fotográficas de dos columnas en un paginador horizontal con posición vertical independiente, «Cargar desde Excel» y «Mostrar lo que no está disponible» al final de la cuadrícula, y dos puntos indicadores al pie. Además, los insumos admiten una foto opcional usando el mismo canal privado de fotos de ramos.

## Base actual (brownfield)

- `product/app/src/ui/CatalogScreen.tsx` muestra los ramos en `BouquetGrid` dentro de tarjetas blancas con `<Tag>` y los insumos en una lista agrupada con `ListItem`, `type.label` (eyebrows) y `Segmented`, además de `CatalogMenu` («⋯») para agregar e importar desde Excel.
- `product/shared/src/domain/dictionary.ts` y `product/app/src/catalog/repository.ts` solo declaran `photoKey` opcional en `model`, no en `material`.
- `product/app/src/ui/InsumoScreen.tsx` no permite tomar, elegir ni quitar foto del insumo.
- `product/server/src/images.ts` ya almacena y sirve imágenes por llave hexadecimal de 32 caracteres (máx. 400 KB, write-once, solo dispositivos vinculados), por lo que se reutiliza sin cambios de API.

## Why

La lista actual separa visualmente los insumos de los ramos y obliga a reconocer flores y materiales solo por texto. Además, la cabecera actual usa un control segmentado, tarjetas blancas, chips/etiquetas y un menú «⋯» extra para llegar al alta. Ignacio aprobó Catálogo B para unificar ambos lados en la misma cuadrícula fotográfica, dar acceso directo con «+» al alta del lado activo y permitir cambiar de vista por toque, teclado o gesto horizontal sin perder la posición de desplazamiento.

## What Changes

- **Cabecera fija y pestañas accesibles:** título fijo «Catálogo», botón «+» directo (48 × 48 px) que abre «Agregar un ramo» o «Agregar flor o insumo» según el lado activo, pestañas «Ramos» e «Insumos» (`accessibilityRole="tab"`, `aria-selected`, navegación por teclado en web) y buscador compartido que busca por nombre y sinónimos.
- **Paginador horizontal y cuadrícula unificada:** ambos lados usan la misma cuadrícula de fotos con relación 4 : 4.4 directamente sobre crema. Las fotos dan identidad a Catálogo, con cero acentos dorados. La cuadrícula usa dos columnas en teléfono a tamaño estándar, tres o cuatro en pantallas anchas y una cuando el texto ampliado necesita espacio. Cada lado conserva su posición vertical al cambiar de vista, volver de una ficha o cambiar de columnas.
- **Utilidades al final e indicador al pie:** «Cargar desde Excel» y el interruptor «Mostrar lo que no está disponible» van al final de la cuadrícula en ambos lados; dos puntos decorativos al pie indican la vista activa.
- **Foto opcional para insumos:** `material.photoKey` en el diccionario compartido y repositorio, lectura en la cuadrícula por el canal privado existente y dibujo del material suelto para registros sin foto. La ficha del insumo usa el mismo control de foto que la del ramo para tomar, elegir o quitar la foto (D-01 y D-06, alternativa A elegida por Ignacio el 8 de diciembre de 2026).
- **Contrato visual y pruebas:** `designContract.test.ts` verifica que Catálogo no vuelva a usar chips, píldoras, eyebrows, tarjetas blancas, textos cortados ni acentos dorados extra; pruebas en Vitest/Node/Shared/Server y recorrido en Edge a 360 × 800 y 320 × 560.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `product-catalog`: agrega foto opcional para flores e insumos (`material.photoKey`) con el mismo canal privado, límites y respaldo visual que los ramos, y define la cuadrícula fotográfica unificada de Ramos e Insumos con búsqueda por sinónimos y disponibilidad.
- `product-experience`: actualiza el destino de «Cargar desde Excel» al final de la cuadrícula de Catálogo, incorpora Catálogo B al contrato visual anti-slop y define el comportamiento de pestañas, gesto horizontal, conservación de desplazamiento y alta directa con «+».

## Non-Goals

- Acciones al mantener presionado (duplicar, ocultar, archivar, eliminar en lote) ni animación tipo iPhone.
- Variantes de color o tamaño, precios por presentación o precarga de datos reales del taller.
- Limpieza automática de fotos reemplazadas en KV (deuda `debt-bd132967e1a2`), inventario o compras.
- Un control de foto distinto del de la ficha del ramo. Catálogo abre con la cabecera de #171.

## Risks & Dependencies

- **Interferencia de gestos:** el paginador horizontal puede competir con el desplazamiento vertical; se mitiga con bloqueo direccional, `scroll-snap` en web y verificación táctil y por teclado.
- **Pérdida de accesos:** mover «Cargar desde Excel» del menú «⋯» al pie de la cuadrícula se verifica con inventario antes/después y prueba en Edge hasta el final de listas largas.
- **Compatibilidad de datos:** `material.photoKey` es opcional para mantener legibles registros previos. Un Worker anterior rechaza el campo como desconocido. Por eso el Worker se despliega con el diccionario nuevo antes de publicar la app. Si no, guardar o quitar la foto de un insumo vuelve la ficha al estado del servidor con un aviso. Los dos teléfonos se actualizan juntos, porque una app anterior no puede editar un insumo que ya tiene foto.
- **Crecimiento de KV:** reutiliza el límite de 400 KB y el canal existente; la limpieza automática sigue en `debt-bd132967e1a2`.

## Rollback

- **Estrategia:** revertir la interfaz de Catálogo y conservar el soporte opcional de `material.photoKey` en `dictionary.ts` y el Worker mientras existan registros o dispositivos que lo usen.
- **Disparador:** pérdida de navegación, imposibilidad de abrir Excel o fallos de lectura/sincronización de fotos en dispositivos previos.
- **Recuperación:** restaurar la versión previa de `CatalogScreen.tsx` en la app reteniendo las llaves de foto y sus archivos en KV para una corrección posterior.
