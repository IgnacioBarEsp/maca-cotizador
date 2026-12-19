## Context

`guardIsolatedWorkshop` (E-443) compara las marcas `workshop_id` y `firebase_project_id` de D1 y KV con `WORKSHOP_ID` y `FIREBASE_PROJECT_ID`. La entrada aislada añade `isolatedWorkshop` al `env`. El respaldo diario vive en `scheduled` y en la clase `BackupWorkflow`, que Wrangler busca por nombre en la entrada `main`.

## Goals / Non-Goals

Un solo `main` para QA, producción y desarrollo con la app. El cron, el Workflow y las peticiones ven el mismo marcador. Un despliegue sin `WORKSHOP_ID` válido falla antes de publicar. No se despliega, no se etiqueta y no se tocan la sincronización, el dominio compartido ni la app.

## Decisions

- Producción usa un solo taller compartido por las dos floristas y QA su propio ID (decisión A1, delegada al orquestador).
- `BackupWorkflow` de la entrada aislada hereda del histórico y sustituye `this.env` por el `env` marcado antes de `run`. Así el binding `class_name: BackupWorkflow` no cambia.
- Sin `WORKSHOP_ID` válido, `scheduled` y el Workflow lanzan `respaldo_sin_taller` en vez de saltarse el respaldo, para que el fallo se vea en los registros y en el vigilante.
- Desplegar QA pasa de SKIP a FAIL si solo falta `QA_WORKSHOP_ID`: con la entrada aislada, publicar sin él rompe `/api/v1`.
- `WORKSHOP_ID` entra en la comparación de huellas QA contra producción (decisión del orquestador en la revisión de #552): el mismo ID no mezcla datos, pero delata una configuración copiada de QA.
- Tras publicar, `GET /api/v1/account` sin token debe responder 401 `unauthenticated`: es la única sonda que pasa por `guardIsolatedWorkshop`, y un 500 revierte.
- El despliegue siembra las marcas E-443 que faltan (`produccion.mjs sembrar-marcas`), tomando `WORKSHOP_ID` y `FIREBASE_PROJECT_ID` de la copia que se va a publicar. Lee antes de escribir: si una marca existe con otro valor, falla sin escribir. Después vuelve a leer las tres.
- La web de QA se exporta sin `APP_VARIANT` ni `EXPO_PUBLIC_WORKSHOP_ID`, y el APK de QA usa `APP_VARIANT=qa`. `WORKSHOP_ID` no cambia el paquete Android (`com.residencia.maca.qa`) ni la base IndexedDB de la web (`maca`): el S21 no reinstala ni pierde datos. Decisión del orquestador (#552): la web de QA se exporta con `APP_VARIANT=aislado` y `EXPO_PUBLIC_WORKSHOP_ID`, `_ENTRY_`, `_QUOTE_` y `_STORAGE_WORKSHOP` iguales a `QA_WORKSHOP_ID`, para encender los flujos v1.17. Sin `_GUEST_WORKSHOP` (#592): sin cuenta abre la entrada v1.17, como el laboratorio, y no el espacio local de la app anterior. No lleva `EXPO_PUBLIC_WELCOME_WORKSHOP`, porque exige el arte privado de E-467. La base del navegador pasa a `maca-wN-<id>` y arranca vacía; lo no enviado en `maca` queda sin uso, así que antes del primer despliegue hay que dejar Ajustes › Guardado sin pendientes. El APK de QA no cambia.
- `src/index.ts` se conserva para las pruebas y la herramienta del laboratorio.

## Risks / Trade-offs

- Un entorno con marcas distintas a las de la copia hace fallar el despliegue antes de publicar. Mitigación: corregirlas a mano tras revisar por qué difieren; el despliegue nunca las sobrescribe.
- Desplegar QA queda en FAIL hasta crear `QA_WORKSHOP_ID`.
- Con la entrada aislada, cuentas y sesiones exigen membresía activa del taller en QA y producción.
- `npm run dev:app` usa `taller-ficticio` y necesita las marcas en la base local.

## Migration Plan

1. Crear `QA_WORKSHOP_ID` y sembrar QA. 2. Fusionar y dejar que Desplegar QA publique. 3. Revisar `/api/v1` y `respaldo/estado` tras el cron. 4. Repetir con `PROD_WORKSHOP_ID` en producción. Reversión: revertir el commit y `wrangler rollback`; las marcas no estorban a la entrada histórica.
