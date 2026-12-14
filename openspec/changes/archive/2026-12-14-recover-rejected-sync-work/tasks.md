## 1. Parte A: avisos y lo perdido al restaurar (262a)

- [x] 1.1 M1 folio, M2 pagos en «Pagos por revisar» con importe, fecha y forma, fecha futura corregible, aviso de pago o pedido igual y anulaciones ([E-064](../../../../docs/residencia/evidence/E-064-rejected-notices-262a.md#resultado)).
- [x] 1.2 M3 con P-18 B: detalle de lo que solo existe en la copia, «Borrar …» y «Quitar la copia de …» con «Deshacer», sin borrar antes del pull completo (`META.restorePull`).
- [x] 1.3 n1 con `ACCEPTED_VERSION` en el servidor, n2 y q1.
- [x] 1.4 Revisiones nube R1 a R4 corregidas con prueba ([E-064](../../../../docs/residencia/evidence/E-064-rejected-notices-262a.md#arreglo-de-la-revisión-nube-262a-11-de-diciembre-de-2026)).

## 2. Parte B: cambio de cuenta (262b)

- [x] 2.1 Ranura `aside`, `switchAccount`/`finishSwitch` con marca y `wipe({ keepAside, meta })` en las tres bases ([E-070](../../../../docs/residencia/evidence/E-070-account-switch-262b.md#cómo-funciona-el-cambio)).
- [x] 2.2 Arnés que corta en cada escritura de ida y de vuelta; mutaciones que hacen fallar las pruebas.
- [x] 2.3 P-13 C: solo cantidades y correo oculto antes de verificar; contraseña para borrar lo apartado; 320 px con texto al 200 % en el código.
- [x] 2.4 D-053 a D-056 en `03-decisions.md` y `revoked: 'account'` en `auth.ts`; guía 06 con el procedimiento de quien revoca.
- [x] 2.5 Revisiones nube R1 a R4 y nits 1 a 3 corregidos con prueba ([E-070](../../../../docs/residencia/evidence/E-070-account-switch-262b.md#re-revisión-4-en-la-nube-nits-1-a-3-12-de-diciembre-de-2026)).

## 3. Change OpenSpec (nube, 13 de diciembre de 2026)

- [x] 3.1 Propuesta, TLDR, línea base, diseño con la revisión adversarial, deltas de `product-foundation`, `product-orders` y `product-quoting`, readiness y revisión del estado de la residencia.
- [x] 3.2 Sobre `84041a0`: shared `tsc` y 133 pruebas; server `tsc`, 203 pruebas y 7 de `node --test`; app `tsc`, 948 pruebas y 15 de `node --test`.
- [x] 3.3 `openspec:validate`, `residency:state:check` y `project-os:check` en la nube.

## 4. Pendiente en la PC (Orquestador)

- [x] 4.1 Hecho en la PC: PASS 13 de 13. Antes: `sdd:ready:propose -- --issue 262`: en la nube falla `github.issue` porque `gh` usa GraphQL, que aquí está bloqueado.
- [x] 4.2 Hecho en Edge (25 de 25 y payment-recovery en verde, capturas fuera del repositorio): Recorridos en Edge: `test-payment-recovery.mjs` y `test-account-switch.mjs`; «Tu cuenta» con lo perdido sembrado y la decisión de P-13 C a 360 × 800 y a 320 × 640 con texto al 200 %.
- [x] 4.3 Pasa al lote de #254, que necesita el teléfono; aquí no se da por bueno: Lector de pantalla y prueba en el S21 con el lote de #254.
- [x] 4.4 Decidido en D-058 (se conserva, sin camino nuevo que borre) (no es deuda: comportamiento decidido): Decidir m3 de 262b, Qa y Qb (Ignacio u Orquestador).
- [x] 4.5 Gate de archivo en la PC (15 PASS antes de marcar esta tarea) y luego `sdd:ready:archive -- --change recover-rejected-sync-work --run-local`, PR, CI, fusión, archivo y sincronización de `openspec/specs`.
