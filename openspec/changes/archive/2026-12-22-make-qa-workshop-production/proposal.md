## Why

El piloto usa el entorno «qa» como producción del taller, en lugar de crear otro proyecto de Firebase y otra cuenta (#65). Con la publicación automática, cualquier fusión a `main` que toque `product/**` cambia la app que usan las floristas sin que nadie lo decida. El vigilante del respaldo mira un entorno «produccion» que no existe.

## What Changes

- `deploy-qa.yml` se llama «Publicar taller (producción)» y solo corre con `workflow_dispatch` desde `main`. Los secretos siguen siendo `QA_*`, y las sondas, la siembra y el rollback no cambian.
- `deploy-produccion.yml`, `apk-produccion.yml`, los secretos `PROD_*` y `PRODUCCION_ACTIVA` se anotan como reserva para un segundo entorno; no se borran.
- «Vigilar respaldo del taller» (`vigilar-respaldo-produccion.yml`) lee el entorno «qa» con sus secretos `QA_*`, un token nuevo de solo lectura de KV (`QA_CLOUDFLARE_API_TOKEN_LECTURA_KV`) y la llave pública `QA_BACKUP_PUBLIC_JWK`. Se enciende con `RESPALDO_TALLER_ACTIVO`.
- D-063 en el registro de decisiones; README, E-443 y la guía 07 lo reflejan, con la regla de que las pruebas van solo al laboratorio local.
- Pruebas de `produccion-flujos` y `produccion-tercera`: QA no corre en push, el APK de QA no cambia, el vigilante usa «qa» y los flujos de reserva siguen ahí.

## Capabilities

### Modified Capabilities

- `product-foundation` · Publicación manual del taller y vigilancia de su respaldo.

## Impact

Parte de [#65](https://github.com/IgnacioBarEsp/maca-cotizador/issues/65). No cambia código del Worker ni de la app. Fuera de alcance: desplegar, crear secretos o variables, poner la llave de respaldo en la publicación, borrar los datos de prueba de QA y cambiar el APK de QA.
