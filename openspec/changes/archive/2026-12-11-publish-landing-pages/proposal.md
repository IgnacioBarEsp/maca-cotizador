## Why
La landing cerrada en #195 necesita una entrega pública comprobable y una ruta para conectar el dominio. El trabajo se sigue en [#230](https://github.com/IgnacioBarEsp/maca-cotizador/issues/230), dependiente de la autorización de publicación registrada en #227.

## What Changes
- Documentar y verificar la distribución estática, sus cabeceras, recursos y errores.
- Resolver Range, medir Lighthouse móvil y auditar accesibilidad antes del cierre.
- Preparar las guías de dominio y de verificación por archivo en Search Console.

## Capabilities
### Modified Capabilities
- `landing-sound-cues`: la distribución debe permitir recuperar rangos para reanudar audio.

## Impact
Superficies: documentation, ui e infra-deploy. La landing y Pages son los límites afectados; no se modifica la app. Dependencias: paquete completo de recursos autorizados, acceso a Pages y titularidad del dominio. Riesgos: Range falla en el despliegue observado, activos móviles ausentes y métricas o accesibilidad insuficientes. Revertir el PR y volver al despliegue anterior de Pages si hay regresión. No incluye comprar dominio, aceptar términos, cambiar diseño ni conectar servicios sin sus gates.
