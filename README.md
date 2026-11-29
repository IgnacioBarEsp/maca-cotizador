# MACA Cotizador

Aplicación web y Android para mantener un catálogo floral, calcular precios y preparar cotizaciones para clientes. Guarda cambios en el dispositivo y, con una cuenta vinculada, sincroniza el trabajo mediante el Worker.

## Estado por módulo

| Módulo | Estado y evidencia |
| --- | --- |
| Base, catálogo e insumos | Implementado. [E-012](docs/residencia/evidence/E-012-product-base-and-catalog.md) |
| Cálculo de costos y precios | Implementado y contrastado con casos de validación. [E-013](docs/residencia/evidence/E-013-calculation-validation-cases.md) |
| Experiencia de florista | Navegación, catálogo y ajustes de precio. [E-014](docs/residencia/evidence/E-014-maca-experience.md) |
| Cotizador, clientes y sincronización | Flujo de borrador, envío y seguimiento. [E-015](docs/residencia/evidence/E-015-build-quoter.md) |
| Carga del catálogo completo | Importación de insumos, ramos y fotos. [E-016](docs/residencia/evidence/E-016-load-real-catalog.md) |

Pedidos queda fuera de los módulos implementados en esta base. El [índice de residencia](docs/residencia/README.md) reúne el plan y la evidencia.

## Desarrollo local

Usa Node.js 24 y npm. Desde la raíz:

```sh
npm ci
npm --prefix product/shared ci
npm --prefix product/app ci
npm --prefix product/server ci
```

| Paquete | Qué contiene | Cómo correrlo |
| --- | --- | --- |
| [product/shared](product/shared) | Tipos, reglas de negocio y protocolo compartido | Se ejecuta desde las pruebas de cada consumidor y su propia suite |
| [product/app](product/app) | Interfaz Expo para web y Android | `npm --prefix product/app run web` o `npm --prefix product/app run android` con SDK y dispositivo o emulador |
| [product/server](product/server) | Worker y persistencia de sincronización | `npm --prefix product/server run dev:app` aplica migraciones locales y sirve la web exportada y la API en el puerto 8788 |

Para servir la web desde el mismo origen que la API, ejecuta primero `npm --prefix product/app run export:web:local`. La compilación publicable usa `npm --prefix product/app run export:web` y requiere la configuración indicada en la guía de activación.

```sh
npm --prefix product/shared run typecheck
npm --prefix product/shared test
npm --prefix product/app run typecheck
npm --prefix product/app test
npm --prefix product/server run typecheck
npm --prefix product/server test
```

## Cambios y entregas

[OpenSpec](openspec) conserva las propuestas, especificaciones, tareas y evidencias. El flujo SDD parte de un issue con alcance y criterios claros. Pasa por la compuerta de propuesta, implementación, QA, revisión adversarial y compuerta de archivo. El PR integra el cambio cuando cumple sus criterios. El [índice de ingeniería](docs/engineering/README.md) explica las compuertas.

La [CI de producto](.github/workflows/product.yml) comprueba tipos y pruebas. [Deploy QA](.github/workflows/deploy-qa.yml) prepara y comprueba el Worker y la web cuando entran cambios de producto a main. [Release APK](.github/workflows/release-apk.yml) publica una pre-release privada con APK Android arm64 firmado, SHA-256 y notas. Consulta la sección Releases del repositorio para descargarla después de su publicación.

[Activar el despliegue y las Releases](docs/engineering/ACTIVAR_DESPLIEGUE_Y_RELEASES.md) describe la configuración y el primer ensayo.
