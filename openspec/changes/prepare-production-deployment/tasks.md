## 1. Producción

- [x] 1.1 Flujos manuales de despliegue y APK con el entorno `produccion`.
- [x] 1.2 Separación de QA con referencias obligatorias, normalización y huella del certificado.
- [x] 1.3 Alta y baja del allowlist; baja en una operación y alta bloqueada tras una baja a medias.
- [x] 1.4 Vigilante del respaldo con token de solo lectura, avisos fijos y búsqueda en todas las páginas.
- [x] 1.5 Compuerta de migraciones con `UPDATE` con espacios y `ON CONFLICT DO UPDATE`; exportación revisada antes de D1.
- [x] 1.6 `sdkmanager` con `pipefail`; etiqueta existente comprobada; versión 0.6.0.

## 2. Pruebas

- [x] 2.1 Pruebas nuevas que fallan antes del arreglo (29 de 34) y pasan después ([E-069](../../../docs/residencia/evidence/E-069-produccion-segunda-revision.md)).
- [x] 2.2 Servidor: Vitest 155 de 155 y node --test 90 de 90; app: 675 de 675, `tsc` sin errores.

## 3. Cierre

- [x] 3.1 Guía 07 y guion del S21 actualizados en sus ramas.
- [x] 3.2 Descripción del PR escrita en [pr-description.md](pr-description.md), sin abrir el PR.
- [ ] 3.3 Revisión final del Orquestador sobre la rama completa.
- [ ] 3.4 Primer despliegue real y ensayo de reversa (Ignacio).
