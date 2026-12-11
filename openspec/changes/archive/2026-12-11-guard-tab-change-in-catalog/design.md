## Context

`Root.tsx` ya pregunta a la guarda de Catálogo antes de cambiar de pestaña. Solo la ficha del ramo se registraba como guarda (#168). Este cambio conecta las otras dos pantallas que pierden trabajo, sin tocar `Root.tsx`, que también tocan P-06 y P-07.

## Goals / Non-Goals

Que tocar otra pestaña pregunte como el ramo cuando hay algo que perder, y que no pregunte cuando no lo hay. Quedan fuera los recordatorios de pedido que cambian de pestaña sin consultar la guarda (`openReminder` en `Root.tsx`, hallazgo m5) y el estado de la ficha del insumo mientras procesa una foto (m6). Los dos ya pasaban antes y conviene seguirlos en un issue aparte.

## Decisions

1. **Misma forma que el ramo.** Cada pantalla registra `requestTabLeave(onLeave)` con `onGuardChange` y la suelta al cerrarse. La decisión común vive en `tabLeave.ts`: salir, quedarse quieta mientras guarda, o preguntar.
2. **La ficha del insumo reutiliza su ventana.** La que abre «‹ Catálogo» con cambios (#204) también se abre al tocar otra pestaña; «Descartar cambios» cierra la ficha y lleva a la pestaña tocada.
3. **La carga desde Excel tiene su ventana.** Nace de «‹ Catálogo», con «¿Salir sin cargar la lista?», «Descartar la carga» en rojo y «Seguir con la carga». Orquestador aceptó el texto. Es el mismo patrón de salida de la ficha del ramo, así que no lleva un P-NN nuevo: queda como nota [Local] de [P-04](../../../../docs/residencia/ux/11-galeria.md#pantallas).
4. **Qué cuenta como avance en la carga.** Filas listas para cargar que no fallaron (`canLoad && !failed`), o una lista que se está pegando y no está en blanco. Una carga fallida, «Corrige el archivo en Excel», un catálogo rechazado o texto pegado que ya no está en pantalla no preguntan, porque no hay nada que perder y «Volver a Catálogo» ya salía sin preguntar (`importHasProgress`).
5. **«‹ Catálogo» en la carga** decide con `importBack`: quieta mientras carga, cierra la ventana abierta, pregunta con avance o sale. Al cerrar la ventana el foco vuelve a «‹ Catálogo», como en el ramo y el insumo.

## Risks / Trade-offs

Mientras se lee el archivo elegido no hay avance y la pestaña cambia sin preguntar; el archivo se vuelve a elegir en un toque. Mientras se guarda o se carga, el toque de pestaña se ignora sin aviso, igual que en el ramo.

## Evidencia local

11 de diciembre de 2026, rama `nube/264-cambio-pestana` sobre `main` en `0d60ff6`, datos ficticios, sesión en la nube sin navegador real.

| Validación | Resultado |
|---|---|
| Pruebas que fallan antes | PASS. `tabLeave.test.ts`: 5 fallaron antes del primer arreglo, 1 antes del de «‹ Catálogo» y 4 antes del de la revisión adversarial. |
| Vitest y TypeScript | PASS. 61 archivos y 685 pruebas; `tsc --noEmit` sin errores; `npm test` con 9 pruebas de Node. |
| Recorrido jsdom a 360 × 800 | PASS, 16 de 16 sobre el web export `catalog-tabs`; en `main` daba 2 PASS y 6 FAIL. El foco al cerrar la ventana es SKIP: jsdom no lo mide, y la ficha del insumo, que ya lo hacía, también queda en `BODY`. |
| Edge a 360 × 800 y 320 × 560 con texto al 200 % | SKIP. Esta sesión no tiene navegador real y la descarga de Chromium está bloqueada. Queda para `test-catalog-tabs.mjs` en la PC. |
| Contratos de diseño y flujos | PASS. `designContract.test.ts` y `flowContract.test.ts`, con «Descartar la carga» declarada en `flows/registry.ts`. |
| Rollback | PASS. Una copia aislada de `main` en `0d60ff6` pasó 675 de 675. No hay campos guardados nuevos. |
| Secretos y dependencias | PASS. Barrido del diff contra `main` sin firmas de credenciales; sin cambios en `package.json` ni lockfiles. |

## Revisión adversarial

Contexto limpio sobre `a4f2f1e`: 0 Blocker, 2 Major, 6 Minor, 2 Question. Quien corrigió lo comprobó con las pruebas de arriba; no hubo segunda revisión independiente.

- **M1** corregido: después de una carga fallida, «‹ Catálogo» y otra pestaña ya no ofrecen «Descartar la carga» en rojo; salen como «Volver a Catálogo».
- **M2** corregido: al cerrar la ventana de la carga el foco vuelve a «‹ Catálogo».
- **m1** corregido: «Corrige el archivo en Excel» y el catálogo rechazado no preguntan.
- **m2** corregido: el texto pegado solo cuenta mientras el campo está en pantalla.
- **m3** sin cambio: el título «¿Salir sin cargar la lista?» se queda, aceptado por Orquestador.
- **m4** corregido en parte: la decisión de avance y la de «‹ Catálogo» son funciones probadas; el cableado sigue con pruebas de texto, porque el repo no tiene jsdom.
- **m5** y **m6** fuera de alcance, ya pasaban antes: recordatorio de pedido sin guarda, y guardado y foto en la ficha del insumo.
- **Q1** y **Q2**: la lectura del archivo y el toque ignorado mientras se guarda quedan como riesgos aceptados.
