# Tareas

- [x] 1.1 Publicar el taller solo con `workflow_dispatch`, con el nombre «Publicar taller (producción)» y los mismos secretos, sondas y rollback.
- [x] 1.2 Anotar `deploy-produccion.yml`, `apk-produccion.yml`, `PROD_*` y `PRODUCCION_ACTIVA` como reserva sin borrarlos.
- [x] 1.3 Apuntar el vigilante del respaldo a «qa» con secretos `QA_*` y la variable `RESPALDO_TALLER_ACTIVO`.
- [x] 1.4 Escribir D-063 y actualizar README, E-443 y la guía 07, con la regla de pruebas solo en el laboratorio local.
- [x] 2.1 Probar en `produccion-flujos` que la publicación no corre en push, que el APK de QA no cambia, que el vigilante usa «qa» y que la reserva sigue (`node --test` local: 41 de 41).
- [x] 2.2 Pasar la CI del PR (`npm test`, `npm run typecheck`, `openspec validate --strict`) y `sdd:ready:propose`. **Comprobado al cerrar (21 dic):** 12 comprobaciones de CI en verde en el PR #570; su comentario registra la puerta de propuesta en 13 de 13.
- [x] 3.1 Crear `QA_CLOUDFLARE_API_TOKEN_LECTURA_KV` en el entorno «qa» y, tras el primer `ok`, `RESPALDO_TALLER_ACTIVO = true` (Ignacio). **Comprobado al cerrar (21 dic):** el secreto existe, `RESPALDO_TALLER_ACTIVO` está definida y la corrida 50909948925 del 21 de diciembre leyó una copia de ese día.
- [x] 3.2 Poner `QA_BACKUP_PUBLIC_JWK` en «Publicar taller (producción)», en un cambio aparte. **Comprobado al cerrar (21 dic):** `deploy-qa.yml` la pasa al Worker desde el entorno «qa» y el secreto existe.

## Cierre administrativo (21 de diciembre de 2026)

Requisito sincronizado sin cambios.

La puerta de archivo no pasa y no se cambió ningún `pending` de `readiness.json`: falta evidencia que nunca se tomó.
Se cierra por D-067, con las tareas sin hacer escritas como tales.
