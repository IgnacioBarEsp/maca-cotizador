# TL;DR: preparar el despliegue de producción de MACA

## Intención
Dejar listo, sin ejecutarlo, un despliegue manual a producción separado de QA: Worker, web, APK firmado, vigilancia del respaldo y alta y baja de cuentas, con las correcciones de la segunda revisión del Orquestador ([#65](https://github.com/IgnacioBarEsp/maca-cotizador/issues/65), [E-069](../../../docs/residencia/evidence/E-069-produccion-segunda-revision.md)).

## Límite
Sin desplegar, sin crear secretos, entornos ni recursos, y sin PR. Ignacio crea el entorno `produccion`, sus secretos y la etiqueta `v0.6.0` después de fusionar (guía 07, sección 10 para el piloto del 16 de diciembre). Con el repositorio público (D-060), las Releases de APK salen en borrador.
