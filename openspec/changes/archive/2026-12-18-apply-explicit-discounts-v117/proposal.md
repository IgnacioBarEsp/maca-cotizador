## Why

El editor ya conserva precios manuales, referencias y motivos privados. El contraste de #494 interpretó el motivo opcional del precio libre como aplicable también al gesto «Aplicar descuento». En v1.17 la hoja de descuento sí exige un motivo y la promoción vigente lo añade. El importe fijo y los borradores antiguos siguen siendo legibles. Falta el contrato puro del gesto, sin modificar el editor anterior.

## What Changes

- Aplicar una rebaja en pesos al precio que se muestra o una promoción vigente al primer precio regular. Trabajar en centavos y conservar el precio fijo de la opción activa y un motivo privado.
- Verificar el motivo en el gesto explícito y al preparar la revisión del descuento. El precio escrito manualmente, el guardado privado y la recuperación de registros anteriores conservan el motivo opcional. Registrar la discrepancia con #494 y D-013/D-044.

## Capabilities

### Modified Capabilities

- `product-quoting` · Descuento explícito, promoción y ajuste libre.

## Impact

[#514](https://github.com/IgnacioBarEsp/maca-cotizador/issues/514). El contrato de la acción explícita y la revisión se separa del lector de precio y del guardado privado. Los registros existentes siguen siendo legibles. Queda fuera del alcance Cambiar pantallas, crear promociones del taller, cargar un catálogo privado, modificar la base histórica o activar el envío y la publicación.
