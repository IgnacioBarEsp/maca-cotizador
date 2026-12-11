## Why
La auditoría de seguridad final (X-02, 10 de diciembre) no halló nada que bloquee la entrega, pero dejó siete Minor. Los que se corrigen con código propio y costo cero se cierran aquí ([#247](https://github.com/IgnacioBarEsp/maca-cotizador/issues/247)).

## What Changes
- Worker: los cuerpos JSON tienen tope (64 KB en `link` y `revoke`, 4 MB en `push`) y responden 413; límite de tasa por IP y por cuenta con el binding de Workers, que acota D1 y CPU pero no la cuota diaria de solicitudes; cabeceras de diagnóstico solo con `DIAGNOSTICS=1`.
- Landing: `model-viewer` 4.0.0 y el decodificador Draco de three 0.174.0 se sirven desde `landing/vendor/`; la `script-src` deja jsDelivr y `'unsafe-inline'`, y usa hashes para los scripts en línea.
- Publicación: `qa-paquete.mjs` falla si viajan archivos internos o si un script en línea no tiene su hash.
- App: pruebas ante 413 y 429, y la cola de fotos se detiene con el primer 429.

## Capabilities
### Modified Capabilities
- `product-foundation`: topes de cuerpo, límite de tasa y diagnóstico apagado por defecto en el Worker.
- `landing-sound-cues`: la landing no carga scripts de un CDN y su paquete no lleva archivos internos (la capacidad ya reúne los requisitos de publicación de la landing).

## Impact
Superficies: backend-api, ui, infra-deploy y documentation. Archivos: `product/server/src/`, `product/server/wrangler.app.jsonc`, `product/app/src/catalog/images.ts`, `product/app/src/sync/`, `landing/`. Sin dependencias nuevas de npm. Riesgos y rollback en [design.md](design.md). No objetivos: cambios visuales, reglas de WAF de pago, `npm audit fix --force`, cambiar la autorización de `revoke` ni desplegar.
