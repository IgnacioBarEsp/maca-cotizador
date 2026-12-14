## Context

#262 junta dos partes ya implementadas y revisadas en ramas `nube/*`, hoy en `sdd/issue-262-account-switch` (`84041a0`, con `main` y #268 fusionados):

- **262a, avisos** ([E-064](../../../../docs/residencia/evidence/E-064-rejected-notices-262a.md)): M1, M2, M3 (P-18 B), n1, n2, q1, pago con fecha futura, aviso de pago o pedido igual y anulaciones.
- **262b, cambio de cuenta** ([E-070](../../../../docs/residencia/evidence/E-070-account-switch-262b.md)): ranura `aside`, `switchAccount`/`finishSwitch` con marca, P-13 C y D-053 a D-056.

Este change documenta lo hecho para pasar por el flujo SDD; no agrega código.

## Goals / Non-Goals

**Goals:** que la florista vea y recupere cada cambio rechazado o perdido; que entrar con otra cuenta no pierda trabajo aunque se corte a medias; que la revocación borre lo que debe y nada más.

**Non-Goals:** botón de revocar en la app (sigue en la guía 06); decidir Qa y Qb (producto, para Ignacio); el recorrido en Edge y en el S21 (PC).

## Decisions

- **D1. Copia antes de borrar.** `switchAccount` escribe la copia y una marca en la ranura `aside`; `finishSwitch` la relee y solo entonces borra con `wipe({ keepAside, meta })`, escribiendo el dispositivo nuevo en la misma transacción. `startSession` retoma la marca. Alternativa descartada: copia en `meta`, que el borrado de una app vieja alcanzaba.
- **D2. Versión aceptada (n1).** La aceptación repite `ACCEPTED_VERSION` (lo congelado al enviar más `clientId`); el servidor la acepta solo si coincide. No se guarda historial de revisiones en el servidor.
- **D3. Restaurado sin leer la cuenta (m3 de 262a).** `META.restorePull` marca que falta un pull completo tras una época nueva; mientras tanto la fila no afirma «Solo está en este teléfono.» ni ofrece borrar.
- **D4. Revocación con alcance (D-053, D-054).** Revocar el teléfono borra todo; si solo la cuenta sale del allowlist, `auth.ts` responde `device_revoked` con `revoked: 'account'` y `wipeRevokedStore` borra solo lo de esa cuenta. Una app anterior ignora el campo y borra todo.
- **D5. Lo rechazado vuelve rechazado (D-055).** Al volver una cuenta, lo que el servidor ya había rechazado regresa a «por revisar» y no se reenvía solo.
- **D6. Dueña de lo perdido (D-056).** La lista de lo perdido al restaurar se aparta con su cuenta; con otra cuenta dentro solo se muestra la cantidad.
- **D7. Privacidad antes de verificar.** La decisión de cambio de cuenta muestra solo cantidades y el correo oculto; borrar lo apartado pide la contraseña de su dueña.

## Risks / Trade-offs

- **Base web v2.** Una app vieja recibe `VersionError` y no abre en ese navegador (prueba en `indexeddb-store.test.ts`). Mitigación: publicar la app nueva antes de que alguien la use; el rollback borra los datos del sitio tras enviar lo pendiente.
- **m3 de 262b.** Cuenta sin credencial (`needs-password`) con su dispositivo revocado o fuera del allowlist queda atorada y conserva sus datos. No es regresión; arreglarlo borra datos desde un camino nuevo. Abierto para Ignacio u Orquestador, con Qa y Qb.
- **Corte doble.** Si el corte cae entre devolver un rechazado a la cola y pasarlo a rechazados, y el siguiente arranque no termina el cambio, ese cambio podría enviarse una vez. El arnés cubre el corte con un arranque que sí termina.
- **Aviso de pago o pedido igual.** Compara campos; dos pagos legítimos iguales también lo muestran. Por eso no bloquea.
- **Minor 3 y Minor 6 de la primera revisión de 262b** siguen abiertos (aviso `COPY_FAILED` que no se ve; pruebas de pantalla que leen el fuente).

## Migration Plan

Sin migración del servidor. La app web abre su base en la versión 2 con la tabla `aside`; SQLite crea la tabla nueva. Publicar la app nueva antes que cualquier otra cosa de esta rama. Reversa: ver `readiness.json`.

## Revisión adversarial

| Parte | Rondas | Resultado |
|---|---|---|
| Codex sobre `68bafea` | Blocker del corte y Majors del cambio de cuenta | Corregidos en 262b (E-070, «Resultado») |
| 262a | R1 cambios (2 Major) → R2 1 Major (N1) → R3 aprobado 0/0, 3 Minor y 2 Question → R4 aprobado 0/0, 1 Minor (m-D) | Todo corregido con prueba; Edge pendiente |
| 262b | R1 cambios (1 Major) → R2 aprobado (D-054 a D-056) → R3 aprobado 0/0, 5 Minor y 2 Question → R4 aprobado 0/0, 1 Minor (m-A) → nits 1 a 3 | Corregidos con prueba; abiertos m3, Qa, Qb, Minor 3 y Minor 6 |

Revisores: Claude (nube) en contexto limpio en cada ronda; los informes están en E-064 y E-070. 0 Blocker y 0 Major abiertos.
