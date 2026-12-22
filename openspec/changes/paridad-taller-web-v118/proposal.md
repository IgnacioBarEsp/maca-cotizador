## Why

La web del taller conserva diferencias visibles y de recorrido frente al canon P-134 aprobado en #596. La corrección #677 completa esa transición y se rige por el plan de la residencia y el registro de flujos.

## What Changes

- Sustituir las vistas web por el marco, las pantallas y las hojas del canon v1.18. Conservar la navegación y las operaciones reales del taller.
- Verificar cada grupo con capturas y mediciones privadas en móvil y escritorio, de día y de noche. Acreditar funcionamiento, accesibilidad y conservación de datos antes de aprobar el siguiente grupo.
- Permitir temporada y descuento por borrador con precios de catálogo, motivo de descuento opcional y Deshacer al quitarlo. Conservar importes históricos de enviadas y pedidos.
- Entregar una sola especificación para la corrección. La aprobación del cambio en main y el disparo de producción son decisiones separadas.

## Capabilities

### New Capabilities

### Modified Capabilities

- `product-quoting`: reúne el contrato de paridad del taller web, el cálculo y la recuperación de borradores y los recorridos que consumen su cotización.

## Impact

La app web cambia sus vistas y hojas. El protocolo de guardado puede acompañar una cotización con su descuento separado y una escritura atómica. Se conservan los datos sincronizados, los permisos, las rutas públicas y los artefactos de los clientes anteriores.

Depende del canon P-134 elegido en #596 y de los recorridos ya conectados en #674. Los riesgos son una sustitución visual incompleta, un precio incorrecto al recuperar un borrador y la incompatibilidad entre clientes. Se mitigan con comparación por grupo, pruebas de dinero y datos y lectura con el cliente anterior.

El rollback revierte el código sin purgar datos. La recuperación verifica que los borradores se abren y las versiones enviadas conservan sus importes. Este cambio no publica el sitio, no contrata servicios y no versiona las fuentes ni las capturas privadas.
