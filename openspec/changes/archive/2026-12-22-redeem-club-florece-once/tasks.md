## 1. Gate y propuesta

- [x] 1.1 Bloque `project-os-readiness:pre-propose` pegado en #199 y gate `npm run sdd:ready:propose -- --issue 199` en la PC: 13 PASS / 0 FAIL (Orquestador, 14 dic). En la nube no corre (`gh issue view` usa GraphQL).
- [x] 1.2 Propuesta, TLDR y diseño.

## 2. Dominio

- [x] 2.1 `club-florece.ts`: qué pedido cuenta, la tarjeta, canje idempotente, deshacer y carrera de dos teléfonos.
- [x] 2.2 Pruebas: dos toques, dos teléfonos, cancelar un pedido que ya contó, deshacer, fechas, envío, fichas unidas, ids. Mutación: sin el rechazo `ya_canjeada`, 2 pruebas fallan.
- [x] 2.3 Revisión adversarial (Opus, 14 dic; arreglos 199B): el canje es del grupo de fichas unidas (id con `cardHolder`, merge por grupo); el hueco que deja deshacer en un teléfono y canjear la siguiente en otro se llena primero (`cardNumber` = la tarjeta más baja sin canje activo); el merge no usa el reloj del teléfono; deshacer exige conocer el estado del regalo (`regalo_desconocido`); el spec ya no da por hecho la entidad `redemption` del Worker. 11 mutantes, 11 muertos.
- [x] 2.4 Arreglos 199C (re-revisión Opus del PR #309, 3 Minor): el merge prefiere el canje con regalo entregado (m1, m2); si los dos se entregaron, el de más sale en `extra` y `clubCard` le cobra sus 8 flores (`extraGifts`). m3 (separar fichas) queda escrito en design.md 2c y como tarea 3.4. 5 pruebas nuevas; 6 mutantes, 6 muertos.
- [x] 2.5 Arreglos 199D (re-revisión Opus de #317, 4 Minor): `orders` obligatorio en `planUndoRedemption` (m-b, con prueba `@ts-expect-error`); el escenario del spec se acota a dos registros de una tarjeta y la carrera deshacer/entregar va a 3.3 (m-a); el riesgo ya no dice que todo «se corrige solo» (m-c); readiness cita 199C (m-d).

## 3. Evidencia

- [x] 3.1 Vitest `--pool=threads`: shared 240/240, app 1120/1120, server 275/275. `tsc --noEmit` en los tres: sin errores. WARN clasificado: el aviso de workerd «code had hung» del server también sale en `main`.
  - Tras 199B: shared 247/247, app 1120/1120, `tsc --noEmit` shared y app sin errores. Server SKIP: no cambió. WARN clasificado: `ExperimentalWarning: SQLite` de node en app, ya presente.
  - Tras 199C (nube, 14 dic): shared 282/282 con `--pool=threads`, `tsc --noEmit` shared sin errores. App y server SKIP: ningún archivo de app o server importa este módulo (solo `shared/src/index.ts` lo exporta) y el cambio solo agrega un campo y un parámetro opcional.
- [x] 3.2 Revisión adversarial de otro asiento: primera ronda (2.3, arreglos 199B); re-revisión Opus de #309 (0 Blocker, 0 Major, 3 Minor: arreglos 199C, PR #317); re-revisión Opus de #317 (0 Blocker, 0 Major, CI 12/12, 4 Minor: arreglos 199D). Sin Blockers ni Majors abiertos.
- [x] 3.3 Entidad de sync `redemption` con migración que solo agrega, motor que trate `id_in_use` del pedido-regalo como adoptado, y pantalla (otros changes; ver design.md). Hasta entonces el servidor no protege el registro del canje. Incluye deshacer y entregar a la vez (199D m-a, design.md 3c d) y que la app cancele regalos solo con la vista sincronizada (199D m-c).
  - [x] 3.3.1 Migrar los canjes guardados en la meta local (`clubFloreceRedemptions`) a la entidad sincronizada y reconciliar duplicados entre teléfonos (mismo cliente y tarjeta canjeados en dos teléfonos). Hasta entonces la tarjeta muestra siempre, sin forma de ocultarlo, «El canje se guarda solo en este teléfono» mientras se puede canjear o deshacer (revisión #330, Major).
- [x] 3.4 Separar fichas después de un canje (199C m3): cuando exista la unión de fichas, aplicar design.md 2c (ajuste guardado de flores gastadas por ficha, o bloquear la separación). No programado aquí. **Comprobado al cerrar (21 dic):** la unión de fichas llegó después, en #629, y no deja separarlas si hay un canje que todavía cuenta (`product/shared/src/domain/client-profiles117.ts`).
- [x] 3.5 Pantalla P-28 «A3 con cambios» en la ficha de la clienta (`product/app/src/club/clubFlorece.ts`, `ClubFloreceCard.tsx`): tarjeta 2 × 4, motivos de `flowerVerdict` en el historial, «debe 1» (`owed`), canje y «Deshacer» de 48 px solo en la última tarjeta con el regalo conocido y sin entregar. Minor 1, 2, 3, 4, 6 y 7 aplicados; el 5 es del detalle del pedido, que queda fuera. El canje vive en la meta del teléfono (sin entidad, 3.3) y la copia lo dice: «El canje se guarda solo en este teléfono». Evidencia (14 dic): Vitest app 1203/1203 (21 nuevas), `npx vitest run src/flows` 9/9, `tsc --noEmit` app y shared sin errores, recorrido Edge `scripts/test-club-florece.mjs` 4/4 con capturas `docs/residencia/ux/propuestas/club-florece-real-*.png` al 100 y 200 %.

Los apartados 3.3 y 3.3.1 se verificaron en #566. La publicación de las escrituras sincronizadas depende del corte #640. La separación después de canjear sigue en #629.

## Cierre administrativo (21 de diciembre de 2026)

Requisito sincronizado sin dos frases que daban por pendiente la entidad del Worker, que ya existe.

La puerta de archivo no pasa y no se cambió ningún `pending` de `readiness.json`: falta evidencia que nunca se tomó.
Se cierra por D-067, con las tareas sin hacer escritas como tales.
