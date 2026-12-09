# Línea base brownfield: Catálogo B (#120)

Corte de partida: `a9e95a9` (`main`, tras fusionar #181). Pre-propose con DoR 13/13 PASS en #120.

## Estado previo en el código

1. **Catálogo (`product/app/src/ui/CatalogScreen.tsx`):**
   - Los ramos van en `BouquetGrid`, con tarjetas blancas y `<Tag>`.
   - Los insumos van en una lista agrupada con `ListItem`, eyebrows (`type.label`) y un control `Segmented`.
   - Agregar e importar desde Excel se abre desde `CatalogMenu` («⋯»).
2. **Diccionario y repositorio (`product/shared/src/domain/dictionary.ts`, `product/app/src/catalog/repository.ts`):**
   - `photoKey` opcional solo existe en `model`.
   - `validateRecord` rechaza cualquier campo desconocido, tanto en la app como en el Worker (`product/server/src/sync.ts`).
3. **Ficha del insumo (`product/app/src/ui/InsumoScreen.tsx`):**
   - No permite tomar, elegir ni quitar una foto.
   - El control de foto solo existe en `RamoScreen.tsx`.
4. **Fotos (`product/server/src/images.ts`, `product/app/src/catalog/images.ts`):**
   - El Worker guarda y sirve imágenes por llave hexadecimal de 32 caracteres, de hasta 400 KB y escritas una sola vez, solo a dispositivos vinculados.
   - Se reutiliza sin cambios de API.
5. **Respaldo sin foto (`product/app/src/ui/kit.tsx`, `art.tsx`):**
   - `Photo` dibuja el ramo SVG completo con `bouquetFor`.
   - No existe un dibujo de material suelto.
