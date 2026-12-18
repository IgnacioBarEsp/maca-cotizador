## Context

El entorno «qa» ya publica la entrada aislada con `QA_WORKSHOP_ID` y sus marcas de E-443 (#552). El Worker trae el cron diario y el Workflow `maca-respaldo` desde `wrangler.app.jsonc`; cifra la copia con `BACKUP_PUBLIC_JWK` y escribe el resultado en la clave KV `respaldo/estado`.

## Goals / Non-Goals

Publicar el taller solo cuando alguien lo decide, vigilar su respaldo y dejar la ruta `PROD_*` intacta para el futuro. No se despliega, no se crean secretos ni variables y no se toca el Worker, la app ni el APK de QA.

## Decisions

- Solo `workflow_dispatch`, sin pedir una palabra de confirmación: correrlo a mano en Actions ya es la decisión, y los jobs siguen exigiendo `refs/heads/main`.
- Sin renombrar secretos ni el entorno: renombrar obliga a volver a crear valores y no cambia qué se publica.
- El vigilante conserva su archivo y le pasa los valores de QA a `produccion.mjs` con los nombres `PROD_*` que ese script lee. Así no cambia el script ni sus pruebas. Usa un token propio de solo lectura de KV, nunca el de despliegue.
- Variable nueva `RESPALDO_TALLER_ACTIVO` en lugar de `PRODUCCION_ACTIVA`: esta queda con la producción de reserva, y encenderla sin la llave haría fallar el vigilante cada día.
- La llave pública de respaldo no se pone todavía en «Publicar taller (producción)». Cambia lo que se publica y merece su propio cambio. Hasta entonces el vigilante, encendido, avisa `sin_llave` o configuración incompleta.
- Las pruebas van solo al laboratorio local (`dev:app` con `taller-ficticio`). La marca `firebase_project_id` de «qa» no cambia.

## Risks / Trade-offs

- Sin `QA_BACKUP_PUBLIC_JWK` en la publicación, el taller no tiene copias cifradas. Mitigación: el siguiente cambio la añade; mientras tanto se puede respaldar a mano con la guía 06.
- `revisar-configuracion` exige que `EXPO_PUBLIC_API_URL` sea el workers.dev de `QA_WORKER_NAME`. Si «qa» usa otro origen, el vigilante avisará configuración incompleta.
- Un cambio fusionado queda sin publicar hasta que alguien corre el flujo: el README y D-063 lo dicen.
- La producción de reserva no tiene vigilante mientras tanto.

## Migration Plan

1. Fusionar. 2. Crear `QA_CLOUDFLARE_API_TOKEN_LECTURA_KV` en el entorno «qa». 3. Añadir y publicar la llave `QA_BACKUP_PUBLIC_JWK` (cambio aparte). 4. Esperar un `respaldo/estado = ok` y crear `RESPALDO_TALLER_ACTIVO = true`. Reversión: revertir el commit; vuelve la publicación en cada push y el vigilante de «produccion».
