# E-076 — Cuentas y roles, P-21 y P-22 (#292)

El 14 de diciembre de 2026 se cerró la ronda 3 de [#292](https://github.com/IgnacioBarEsp/maca-cotizador/issues/292) en el [change add-account-roles](../../../openspec/changes/add-account-roles/design.md) (rama `sdd/cuentas-roles`, 88da98f). Todas las pruebas usan datos ficticios.

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Recorrido en Edge | PASS · Edge | `test-account-roles.mjs`: 17 de 17 a 360 × 800, 390 × 844 y 1280 × 800, con texto al 100 y al 200 % (ronda 3, 88da98f). |
| Revisión de seguridad (Opus) | PASS · revisión | 0 Blocker y 0 Major; los Minor se atendieron en la ronda 2. |
| Revisión de diseño (Sonnet), tres rondas | PASS · revisión | Ronda 1 con 2 Major, cerrados en las rondas 2 y 3; ronda 3 con 0 Major y 0 Minor. «Crear cuenta y pedir acceso» medido en y=695 y la barra en y=729. |
| Pruebas de la app | PASS · Vitest | 1093 pruebas en 89 archivos. |
| Pruebas del servidor | PASS · Vitest | 259 pruebas en 23 archivos; `respaldo.test.mjs` 7 de 7. Al cerrar, workerd avisa de un Worker colgado: del entorno, tras pasar las pruebas. |
| Pruebas de shared | PASS · Vitest | 205 pruebas, corridas en la nube. |
| TalkBack y S21 | SKIP | Sin medir; quedan en [#254](https://github.com/IgnacioBarEsp/maca-cotizador/issues/254). |

## Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | P-21 B y P-22 B, por delegación (agente en la nube); registrado en [la galería](../ux/11-galeria.md). |
| Huecos y distancia | El botón «Crear cuenta y pedir acceso» queda en y=695, sobre la barra en y=729, sin tapar el título ni el pie. |
| Alcance de los patrones | No. Segmentado, filas e interruptores de la casa; «Aprobar» y «Rechazar» como acciones de la fila, no como píldoras. |
| Símbolos | No hay un símbolo con dos significados; las ventanas de «Rechazar» y «Quitar acceso» llevan texto. |
| Familia | La de Ajustes y Preferencias. |

## Límites conocidos

- TalkBack y el S21 no se midieron (SKIP, #254).
- El borrado de cuenta frente a #92 sigue sin revisión de privacidad.
