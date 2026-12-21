## Why

La auditoría de producción v1.17 encontró el directorio conectado y la reunión de fichas pendiente. Una florista debe poder comparar duplicados, usar una ficha principal y recuperar las originales sin tocar cobros ni documentos.

## What Changes

- Comparar duplicados por teléfono normalizado. Mostrar ficha principal, notas, folios, pedidos, cotizaciones y sellos. Mantener separadas descarta la sugerencia con Deshacer.
- Reunir y separar con un recibo exacto, confirmación del taller y continuidad entre dispositivos. Conservar las referencias originales al proyectar el historial.
- Enseñar las uniones desde Clientes y desde la ficha. Ofrecer Deshacer tras el acuse; conservar quién y cuándo reunió o separó.
- Resolver el alias histórico de #91 y conservar la atribución del Club #566. Proteger carreras con canje, Papelera y recambio de sesión.

## Capabilities

### Modified Capabilities

- `product-experience`: comparación, resultado, historial y separación en F-10.
- `release-pipeline`: lector de fichas previo a activar y recuperación con las membresías intactas.

## Impact

Web móvil y escritorio, directorio, selector de cliente, Club, API autenticada, sincronización, retención y respaldo. [#636](https://github.com/IgnacioBarEsp/maca-cotizador/issues/636) entregó retrato y contacto. Las fichas legadas ya vaciadas por #91 mantienen su alias histórico. Fuera de alcance rediseño, edición de importes y reconstrucción de datos que #91 ya eliminó.

Encargo [#629](https://github.com/IgnacioBarEsp/maca-cotizador/issues/629).
