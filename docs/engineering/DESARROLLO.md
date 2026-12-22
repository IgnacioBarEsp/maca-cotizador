# Desarrollo de MACA Cotizador

Guía técnica del repositorio: estado por módulo, carpetas, cómo correr el proyecto, pruebas y publicación. La presentación de los dos productos está en el [README principal](../../README.md).

## Estado por módulo

| Módulo | Estado y evidencia |
| --- | --- |
| Base, catálogo e insumos | Implementado. [E-012](../residencia/evidence/E-012-product-base-and-catalog.md) |
| Cálculo de costos y precios | Implementado y contrastado con casos de validación. [E-013](../residencia/evidence/E-013-calculation-validation-cases.md) |
| Experiencia de florista | Navegación, catálogo y ajustes de precio. [E-014](../residencia/evidence/E-014-maca-experience.md) |
| Cotizador, clientes y sincronización | Flujo de borrador, envío y seguimiento. [E-015](../residencia/evidence/E-015-build-quoter.md) |
| Carga del catálogo completo | Importación de insumos, ramos y fotos. [E-016](../residencia/evidence/E-016-load-real-catalog.md) |
| Pedidos | Agenda, estados, entrega y recordatorios. [E-017](../residencia/evidence/E-017-build-orders.md) |
| Nuevo orden de la app y Ajustes | Cinco pestañas y la importación de Excel en Catálogo. [E-019](../residencia/evidence/E-019-reorganize-app-settings.md) |
| Despliegue de producción | El entorno de QA es la producción del taller y se publica solo a mano ([D-063](../residencia/03-decisions.md#producción-del-taller-18-de-diciembre-de-2026)). Los flujos `PROD_*` quedan de reserva para un segundo entorno; pasos en la [guía 07](<../residencia/guia/07 PRODUCCION Y TRASPASO.md>). [E-069](../residencia/evidence/E-069-produccion-segunda-revision.md) |
| Seguridad (OWASP ASVS 5.0, nivel 1) | Revisión por control en código: 0 Blocker, 2 Major (uno corregido en el PR #326, otro riesgo aceptado) y 7 Minor; sin comprobación en vivo. [E-079](../residencia/evidence/E-079-asvs-nivel-1.md) |

El [índice de residencia](../residencia/README.md) reúne el plan y la evidencia.

## Carpetas

Todo el proyecto vive en una sola carpeta, `MACA`, y los agentes empiezan siempre ahí. Qué contiene cada carpeta está en el [README](../../README.md#explorar-el-repositorio), al abrir «Carpetas del repositorio».

Para compilar un APK local hace falta una ruta corta por el límite de Windows. Se crea con `git worktree add C:\mqa-<n> <rama>` y se quita con `git worktree remove` al terminar. La caché de Gradle vive en `C:\mg-112` y el SDK en `AppData\Local\MacaAndroidQA`. Las pruebas de una rama en el teléfono usan un release de la CI, no un APK local.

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
| [product/shared](../../product/shared) | Tipos, reglas de negocio y protocolo compartido | Se ejecuta desde las pruebas de cada consumidor y su propia suite |
| [product/app](../../product/app) | Interfaz Expo para web y Android | `npm --prefix product/app run web` o `npm --prefix product/app run android` con SDK y dispositivo o emulador |
| [product/server](../../product/server) | Worker y persistencia de sincronización | `npm --prefix product/server run dev:app` aplica migraciones locales y sirve la web exportada y la API en el puerto 8788. Usa la entrada aislada con `WORKSHOP_ID` `taller-ficticio`: sin las marcas de [E-443](../residencia/evidence/E-443-acceso-taller.md) en la D1 y el KV locales, `/api/v1` responde 500; `node scripts/produccion.mjs sembrar-marcas --config wrangler.app.jsonc --local si` (en `product/server`) las siembra. Este laboratorio local es el único lugar de pruebas: el entorno «qa» es la producción del taller (D-063) |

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

[OpenSpec](../../openspec) conserva las propuestas, especificaciones, tareas y evidencias. El flujo SDD parte de un issue con alcance y criterios claros. Pasa por la compuerta de propuesta, implementación, QA, revisión adversarial y compuerta de archivo. El PR integra el cambio cuando cumple sus criterios. El [índice de ingeniería](README.md) explica las compuertas. El [mapa de contexto](MAPA_DE_CONTEXTO.md) dice qué carga un agente, quién es su dueño y qué gana ante una contradicción.

La [CI de producto](../../.github/workflows/product.yml) comprueba tipos y pruebas. [Publicar taller (producción)](../../.github/workflows/deploy-qa.yml) publica y comprueba el Worker y la web del entorno «qa», que desde [D-063](../residencia/03-decisions.md#producción-del-taller-18-de-diciembre-de-2026) es la producción del taller. Corre solo a mano, desde main: una fusión ya no publica nada. Las pruebas van solo al laboratorio local (`dev:app`), nunca a este entorno. Desde #552 la web de QA abre los flujos v1.17 del taller `QA_WORKSHOP_ID` y guarda sus datos en otra base del navegador (`maca-wN-<id>` en vez de `maca`), que empieza vacía y se llena desde el servidor. Lo que no se envió queda en la base anterior sin usarse: antes de ese primer despliegue, abre la web de QA en cada navegador que se use, entra con la cuenta y espera a que Ajustes › Guardado no tenga nada pendiente. El APK de QA no cambia. [Release APK](../../.github/workflows/release-apk.yml) publica una pre-release con APK Android arm64 firmado, SHA-256 y notas; con el repositorio público (D-060) queda en borrador y solo la ven quienes escriben en el repositorio. Consulta la sección Releases del repositorio para descargarla después de su publicación.

[Activar el despliegue y las Releases](ACTIVAR_DESPLIEGUE_Y_RELEASES.md) describe la configuración y el primer ensayo.
