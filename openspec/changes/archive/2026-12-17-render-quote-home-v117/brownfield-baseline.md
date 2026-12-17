# Base de trabajo

Hoy y el inicio de cotización actuales no reúnen los accesos, el resumen y el catálogo como en el HTML v1.17 elegido. #472 preparó la navegación. #474 prepara el lector por flor y tamaño. #253 y #356 describen decisiones de diseño anteriores.

[Navigator](../../../../product/app/src/nav/Navigator.tsx) conserva las rutas distribuidas. [Marco](../../../../product/app/src/ui/WorkshopFrame117.tsx) recibe destino y peticiones de navegación. [Flujos](../../../../docs/residencia/ux/10-flujos.md) F-01 y F-15. [Catálogo](../../../../product/shared/src/domain/catalog.ts) y [#474](https://github.com/IgnacioBarEsp/maca-cotizador/issues/474) definen la lectura. La integración del filtro requiere la entrada de ese cambio. El [laboratorio](../../../../product/app/scripts/web-route-fixture.mjs) conserva el aislamiento.
