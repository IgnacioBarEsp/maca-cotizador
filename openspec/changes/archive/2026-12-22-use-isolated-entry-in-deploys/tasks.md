# Tareas

- [x] 1.1 Envolver `fetch`, `scheduled` y `BackupWorkflow` en la entrada aislada con el mismo marcador.
- [x] 1.2 Usar `src/isolated.ts` y `WORKSHOP_ID` en `wrangler.app.jsonc`.
- [x] 1.3 Exigir `PROD_WORKSHOP_ID` y `QA_WORKSHOP_ID` en `produccion.mjs`, Desplegar QA, Desplegar producción y el vigilante.
- [x] 1.4 Subir la app a 0.6.3 sin etiqueta.
- [x] 2.1 Probar el cron y el Workflow por la entrada aislada, el rechazo sin `WORKSHOP_ID` y la configuración de despliegue.
- [x] 2.3 Tras publicar, sondar `GET /api/v1/account` sin token en QA y producción y revertir si no responde 401 `unauthenticated` (revisión de #552).
- [x] 2.4 Sembrar en Desplegar QA y Desplegar producción, tras migrar y antes de publicar, solo las marcas E-443 que faltan, y fallar sin escribir si alguna es distinta (`produccion.mjs sembrar-marcas`).
- [x] 2.5 Exportar la web de QA con los selectores del taller (sin bienvenida) y dejar el APK de QA igual.
- [x] 2.6 En Desplegar QA, exigir que la página sirva el paquete de JavaScript de esta exportación, sin caché, como en producción (Minor de la revisión de #552).
- **Sin hacer, cancelada al cerrar (21 dic).** 2.2 Pasar `npm test`, `npm run typecheck`, `openspec validate --strict` y `sdd:ready:propose`. **Motivo:** Parcial: 12 comprobaciones de CI en verde en el PR #552. No quedó registro de `sdd:ready:propose`.
- **Sin hacer, cancelada al cerrar (21 dic).** 3.1 Crear los secretos de QA y producción antes de desplegar; las marcas las siembra el despliegue (Ignacio). **Motivo:** Parcial: los del taller («qa») existen y publican (la última vez, el 20 de diciembre). Los del entorno de reserva no se comprobaron.
  Antes de cambiar de entrada, confirmar en QA y en producción que ninguna cuenta de la allowlist queda fuera, porque la entrada aislada le respondería `device_revoked` a sus teléfonos. Debe devolver 0:
  `wrangler d1 execute DB --remote --command "SELECT COUNT(*) AS sin_cuenta_activa FROM allowlist a LEFT JOIN accounts c ON c.uid = a.uid WHERE c.uid IS NULL OR c.status <> 'activa' OR c.role NOT IN ('admin', 'colaboradora');"`

## Cierre administrativo (21 de diciembre de 2026)

Requisito sincronizado sin cambios. La conciliación de cuentas sigue abierta en #551.

La puerta de archivo no pasa y no se cambió ningún `pending` de `readiness.json`: falta evidencia que nunca se tomó.
Se cierra por D-067, con las tareas sin hacer escritas como tales.
