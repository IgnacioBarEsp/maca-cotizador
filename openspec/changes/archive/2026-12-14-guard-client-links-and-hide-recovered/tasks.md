## 1. m5: una cotización nunca apunta a una clienta borrada

- [x] 1.1 Motor: `remove('client')` se niega si un registro vivo, una operación pendiente (o su contrapropuesta), un cambio rechazado, un conflicto o lo perdido al restaurar la nombra.
- [x] 1.2 Worker: `deletedClientProblem` en el alta, en el cambio de clienta y en la contrapropuesta de una venta en tienda; presupuesto de D1 «cotización: enviar» de 8 a 9.
- [x] 1.3 Aviso de `bad_fields:clientId:borrada` en «Cambios que no se pudieron guardar».

## 2. «Ya lo capturé» (P-19 B)

- [x] 2.1 `META.recoveredHidden`, `hideRecovered`, `showHiddenRecovered`; `dismissRecovered` y `personalTraces` limpian la marca; la restauración muestra otra vez lo que vuelve a perder; `recoveredMeta` y el cambio de cuenta (D-056) llevan las marcas.
- [x] 2.2 «Tu cuenta»: acción arriba de «Borrar …» con «Deshacer», línea de lo oculto con «Volver a mostrarlos», foco tras «Deshacer» en la primera acción; escrituras en la cola del motor.
- [x] 2.3 Galería P-19 B por delegación; revisión adversarial CAMBIOS corregida ([design.md](design.md#revisión-adversarial)).

## 3. Pruebas y gates en la nube (13 de diciembre de 2026)

- [x] 3.1 Sobre `main` (`50106f5`) más este change: `tsc` sin errores en shared, server y app; shared 161, server 213 y 7 de `node --test`, app 980 y 15 de `node --test`.
- [x] 3.2 `openspec:validate` (21 de 21), `check-residency-state --change` y `project-os:check` en PASS; `readiness-check --phase archive` falla solo por las tareas 4.x, Edge, capturas y lector de pantalla.

## 4. Pendiente en la PC (Orquestador)

- [x] 4.1 Issue: #262 está cerrado y sus criterios incluían m5; decidir si se reabre o se abre uno nuevo que enlace a #262, y poner su número en `readiness.json` y en la propuesta.
- [x] 4.2 Recorrido en Edge (agregar el paso a `test-account-switch.mjs`; el fixture ya tiene `hideRecovered` y `showHiddenRecovered`) de «Tu cuenta» con lo perdido sembrado: «Ya lo capturé», «Deshacer», «Volver a mostrarlos», a 360 × 800 y a 320 × 640 con texto al 200 %; capturas contra P-19 B y crítica externa.
- [x] 4.3 Lector de pantalla: SKIP, sin medir; pasa al lote del S21 (#254). Edge recorre por nombres accesibles (37 de 37).
- [x] 4.4 Gate de archivo en la PC, PR, CI, fusión y archivo.
