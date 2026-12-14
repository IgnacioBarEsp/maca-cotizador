## 1. Gate y propuesta

- [x] 1.1 Bloque `project-os-readiness:pre-propose` pegado en #199 y gate `npm run sdd:ready:propose -- --issue 199` en la PC: 13 PASS / 0 FAIL (Orquestador, 14 dic). En la nube no corre (`gh issue view` usa GraphQL).
- [x] 1.2 Propuesta, TLDR y diseño.

## 2. Dominio

- [x] 2.1 `club-florece.ts`: qué pedido cuenta, la tarjeta, canje idempotente, deshacer y carrera de dos teléfonos.
- [x] 2.2 Pruebas: dos toques, dos teléfonos, cancelar un pedido que ya contó, deshacer, fechas, envío, fichas unidas, ids. Mutación: sin el rechazo `ya_canjeada`, 2 pruebas fallan.
- [x] 2.3 Revisión adversarial (Opus, 14 dic; arreglos 199B): el canje es del grupo de fichas unidas (id con `cardHolder`, merge por grupo); el hueco que deja deshacer en un teléfono y canjear la siguiente en otro se llena primero (`cardNumber` = la tarjeta más baja sin canje activo); el merge no usa el reloj del teléfono; deshacer exige conocer el estado del regalo (`regalo_desconocido`); el spec ya no da por hecho la entidad `redemption` del Worker. 11 mutantes, 11 muertos.
- [x] 2.4 Arreglos 199C (re-revisión Opus del PR #309, 3 Minor): el merge prefiere el canje con regalo entregado (m1, m2); si los dos se entregaron, el de más sale en `extra` y `clubCard` le cobra sus 8 flores (`extraGifts`). m3 (separar fichas) queda escrito en design.md 2c y como tarea 3.4. 5 pruebas nuevas; 6 mutantes, 6 muertos.

## 3. Evidencia

- [x] 3.1 Vitest `--pool=threads`: shared 240/240, app 1120/1120, server 275/275. `tsc --noEmit` en los tres: sin errores. WARN clasificado: el aviso de workerd «code had hung» del server también sale en `main`.
  - Tras 199B: shared 247/247, app 1120/1120, `tsc --noEmit` shared y app sin errores. Server SKIP: no cambió. WARN clasificado: `ExperimentalWarning: SQLite` de node en app, ya presente.
  - Tras 199C (nube, 14 dic): shared 282/282 con `--pool=threads`, `tsc --noEmit` shared sin errores. App y server SKIP: ningún archivo de app o server importa este módulo (solo `shared/src/index.ts` lo exporta) y el cambio solo agrega un campo y un parámetro opcional.
- [ ] 3.2 Revisión adversarial de otro asiento: primera ronda hecha (2.3); falta re-revisión de los arreglos.
- [ ] 3.3 Entidad de sync `redemption` con migración que solo agrega, motor que trate `id_in_use` del pedido-regalo como adoptado, y pantalla (otros changes; ver design.md). Hasta entonces el servidor no protege el registro del canje.
- [ ] 3.4 Separar fichas después de un canje (199C m3): cuando exista la unión de fichas, aplicar design.md 2c (ajuste guardado de flores gastadas por ficha, o bloquear la separación). No programado aquí.
