## 1. Gate y propuesta

- [ ] 1.1 Pegar en #199 el bloque `project-os-readiness:pre-propose` (borrador en `informe-club-florece-199.md`) y pasar `npm run sdd:ready:propose -- --issue 199` en la PC. En la nube falló: `gh issue view` usa GraphQL, bloqueado aquí; emulado por REST, falta el bloque (`metadata.parse` FAIL).
- [x] 1.2 Propuesta, TLDR y diseño.

## 2. Dominio

- [x] 2.1 `club-florece.ts`: qué pedido cuenta, la tarjeta, canje idempotente, deshacer y carrera de dos teléfonos.
- [x] 2.2 Pruebas: dos toques, dos teléfonos, cancelar un pedido que ya contó, deshacer, fechas, envío, fichas unidas, ids. Mutación: sin el rechazo `ya_canjeada`, 2 pruebas fallan.

## 3. Evidencia

- [x] 3.1 Vitest `--pool=threads`: shared 240/240, app 1120/1120, server 275/275. `tsc --noEmit` en los tres: sin errores. WARN clasificado: el aviso de workerd «code had hung» del server también sale en `main`.
- [ ] 3.2 Revisión adversarial de otro asiento.
- [ ] 3.3 Entidad de sync, migración y pantalla (otros changes; ver design.md).
