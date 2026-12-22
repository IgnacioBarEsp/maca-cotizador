## 1. Gate y propuesta

- [x] 1.1 `npm run sdd:ready:propose -- --issue 348`: sin FAIL (14 dic), tras sumar «Historia Original» y el Project.
- [x] 1.2 Ronda 1 de P-42 (A, B, C) a 1280 × 800 y teléfono a 360 × 800 en `docs/residencia/ux/propuestas/P-42/`; elegida A por delegación en `11-galeria.md`.

## 2. App

- [x] 2.1 `wide.ts` y `SideNav` en `kit.tsx`; `TabNav` en `Root.tsx` elige riel o barra por ancho.
- [x] 2.2 `ConfirmWindow`: `useTextScale()`, tope de alto, `ScrollView` y lado con más espacio (#381).

## 3. Evidencia

- [x] 3.1 Vitest app `--pool=threads` 106 archivos y 1283 pruebas, `src/flows` y `tsc --noEmit` en verde.
- [x] 3.2 Edge: `test-wide-desktop.mjs` 7/7 (1024, 1100, 1280, 1440, 360, 768; anillo de foco con Tab) y `test-local-sign-in.mjs` 5/5 con la ventana dentro de la pantalla al 200 %.
- [x] 3.3 Mutaciones 3/3 muertas: riel desde 768 px, escala con `screen.fontScale`, ventana sin volver dentro de la pantalla.
- [x] 3.3b Edge afectados en verde: bouquet-sheet 1/1, order-conversion 1/1, mobile-taps 10/10, account-switch 37/37.
- [x] 3.4 Crítica externa de Gemini (`propuestas/P-42/INFORME-GEMINI-383.md`): Blocker y 4 Major atendidos en «P-42 ronda 2» de la galería.
- [x] 3.4b Revisión de código, Major: recorrido a 360 × 300 al 200 % en `test-local-sign-in.mjs`; las mutaciones «sin tope de `top`» y «sin tope de altura» mueren. Vitest 3 corridas seguidas sin fallos intermitentes (1283/1283 cada una).
- **Sin hacer, cancelada al cerrar (21 dic).** 3.5 Revisión adversarial de otro asiento, con sus dos mitades (código y diseño). **Motivo:** Parcial: la tarea anterior registra un Major corregido. No quedó escrito un cierre con 0 Blocker y 0 Major, así que no se da por hecha. El código sigue en uso en la app de Android; si se vuelve a tocar, se revisa entonces.

## Cierre administrativo (21 de diciembre de 2026)

Entra el riel lateral, con cuatro pestañas y limitado a la app sin las banderas del taller web. La ventana de la casa está en `no-sincronizado.md`.

La puerta de archivo no pasa y no se cambió ningún `pending` de `readiness.json`: falta evidencia que nunca se tomó.
Se cierra por D-067, con las tareas sin hacer escritas como tales.
