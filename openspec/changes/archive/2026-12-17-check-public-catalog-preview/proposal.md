## Why

[#439](https://github.com/IgnacioBarEsp/maca-cotizador/issues/439) · Corte de contrato de #118. La página publicada y el taller son superficies distintas. Hace falta comprobar en aislamiento qué información podrá incluir una revisión y qué sucede si cambia la autorización. La interfaz y la publicación de #118 quedan abiertas.

## What Changes

Prueba de contrato ejecutable con datos sintéticos en product/shared/test. Sin altas de módulos productivos, rutas ni despliegue. Proyectar solo los campos públicos autorizados y mantener orden e identificadores públicos. Rechazar un catálogo vacío, campos privados y claves duplicadas. No admitir precios sin autorización o vencidos, imágenes retiradas o referencias GLB inválidas. Confirmar exactamente la vista previa sobre la revisión vigente y rechazar concurrencia. Una reversión genera otra revisión con permisos actuales y nunca restaura un medio retirado.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

public-florist-showcase · Contrato local de catálogo público

## Impact

Confundir una prueba de contrato con la implementación del publicador o exponer metadatos privados. Revertir la prueba y su documentación. Comprobar la suite base y las huellas del sitio sin activar ningún escritor. Fuera del alcance. Publicar, cambiar landing o interfaz, conectar datos, gestionar permisos reales, generar 3D, servir el seguimiento de pedidos o cerrar #118. Ver [diseño](design.md) y [línea base](brownfield-baseline.md).
