# Tareas

- [x] 1.1 Publicar el taller solo con `workflow_dispatch`, con el nombre «Publicar taller (producción)» y los mismos secretos, sondas y rollback.
- [x] 1.2 Anotar `deploy-produccion.yml`, `apk-produccion.yml`, `PROD_*` y `PRODUCCION_ACTIVA` como reserva sin borrarlos.
- [x] 1.3 Apuntar el vigilante del respaldo a «qa» con secretos `QA_*` y la variable `RESPALDO_TALLER_ACTIVO`.
- [x] 1.4 Escribir D-063 y actualizar README, E-443 y la guía 07, con la regla de pruebas solo en el laboratorio local.
- [x] 2.1 Probar en `produccion-flujos` que la publicación no corre en push, que el APK de QA no cambia, que el vigilante usa «qa» y que la reserva sigue (`node --test` local: 41 de 41).
- [ ] 2.2 Pasar la CI del PR (`npm test`, `npm run typecheck`, `openspec validate --strict`) y `sdd:ready:propose`.
- [ ] 3.1 Crear `QA_CLOUDFLARE_API_TOKEN_LECTURA_KV` en el entorno «qa» y, tras el primer `ok`, `RESPALDO_TALLER_ACTIVO = true` (Ignacio).
- [ ] 3.2 Poner `QA_BACKUP_PUBLIC_JWK` en «Publicar taller (producción)», en un cambio aparte.
