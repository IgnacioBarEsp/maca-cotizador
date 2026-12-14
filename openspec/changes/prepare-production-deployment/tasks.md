## 1. Producción

- [x] 1.1 Flujos manuales de despliegue y APK con el entorno `produccion`.
- [x] 1.2 Separación de QA con referencias obligatorias, normalización y huella del certificado.
- [x] 1.3 Alta y baja del allowlist; baja en una operación y alta bloqueada tras una baja a medias.
- [x] 1.4 Vigilante del respaldo con token de solo lectura, avisos fijos y búsqueda en todas las páginas.
- [x] 1.5 Compuerta de migraciones con `UPDATE` con espacios y `ON CONFLICT DO UPDATE`; exportación revisada antes de D1.
- [x] 1.6 `sdkmanager` con `pipefail`; etiqueta existente comprobada; versión 0.6.0.
- [x] 1.7 Llave de Firebase comparada con QA y con el proyecto del Worker; huellas de QA del mismo lugar que las usa; subdominio comprobado antes de D1.
- [x] 1.8 Aviso con marca fija y prueba del aviso antes de encenderlo; banda PRUEBAS con contraste 5.0:1.

## 2. Pruebas

- [x] 2.1 Pruebas nuevas que fallan antes del arreglo (29 de 34 en la segunda revisión, 14 de 14 en la tercera) y pasan después ([E-069](../../../docs/residencia/evidence/E-069-produccion-segunda-revision.md)).
- [x] 2.2 Servidor: Vitest 155 de 155 y node --test 90 de 90; app: 675 de 675, `tsc` sin errores.

## 3. Cierre

- [x] 3.1 Guía 07 y guion del S21 actualizados en sus ramas.
- [x] 3.2 Descripción del PR escrita en [pr-description.md](pr-description.md), sin abrir el PR.
- [x] 3.5 Rama al día con `main` en `66ec825` (`nube/produccion-piloto`, 14 dic): las migraciones 0001 a 0004 pasan la compuerta; pruebas de la suite completa en verde ([E-069](../../../docs/residencia/evidence/E-069-produccion-segunda-revision.md)).
- [x] 3.6 Repositorio público (D-060): los dos flujos de APK ya no exigen repositorio privado y publican la Release en borrador; pruebas que fallaban antes y pasan después; guía 07 al día con la ruta corta del piloto.
- [x] 3.8 Con el repositorio público, el job de firma borra el APK sin firmar de los artefactos al terminar, aunque la firma falle; pruebas que fallaban antes y pasan después.
- [x] 3.9 Revisión final de Codex (Orquestador, 14 dic), 3 Major: (1) el APK sin firmar viaja cifrado para el certificado de firma y solo el job de firma lo descifra; (2) `release-apk.yml` falla, no salta, si falta configuración o un secreto de firma; (3) `deploy-produccion.yml` comprueba el respaldo (`respaldo-antes-de-migrar`) antes de migrar. Pruebas en `produccion-codex.test.mjs` que fallan antes y pasan después ([E-069](../../../docs/residencia/evidence/E-069-produccion-segunda-revision.md)).
- [x] 3.10 Revisión de Orquestador tras juntar main (4492f123), Major: en el primer despliegue, `respaldo-antes-de-migrar` también exige el esquema real vacío (`sqlite_master`), no solo `d1_migrations` sin filas. Prueba `produccion-esquema.test.mjs` con D1 local, que falla antes y pasa después ([E-069](../../../docs/residencia/evidence/E-069-produccion-segunda-revision.md)).
- [x] 3.11 Revisión de Codex CX-65R4 sobre `caab3a3` (0 Blocker, 1 Major, 3 Minor): el primer despliegue se evalúa antes de «sin pendientes» (una base con todas las migraciones aplicadas ya no pasa); el límite de 26 h es exclusivo y en milisegundos; una copia que cruza una migración no queda en `ok`; el borrado de artefactos intermedios pasa a un job aparte que corre aunque falle la compilación. Pruebas que fallan antes y pasan después ([E-069](../../../docs/residencia/evidence/E-069-produccion-segunda-revision.md)).
- [ ] 3.3 Revisión final del Orquestador sobre la rama completa.
- [ ] 3.4 Primer despliegue real y ensayo de reversa (Ignacio).
- [x] 3.7 Tabla «Revisión visual» del ícono de «MACA pruebas» con el protocolo de diseño (galería y elección), para que pase `residency:state:check` (Orquestador, PC).
