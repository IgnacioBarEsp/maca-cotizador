## 1. Gate y propuesta

- [x] 1.1 `npm run sdd:ready:propose -- --issue 348`: sin FAIL (14 dic), tras sumar «Historia Original» y el Project.
- [x] 1.2 Ronda 1 de P-42 (A, B, C) a 1280 × 800 y teléfono a 360 × 800 en `docs/residencia/ux/propuestas/P-42/`; elegida A por delegación en `11-galeria.md`.

## 2. App

- [x] 2.1 `wide.ts` y `SideNav` en `kit.tsx`; `TabNav` en `Root.tsx` elige riel o barra por ancho.
- [x] 2.2 `ConfirmWindow`: `useTextScale()`, tope de alto, `ScrollView` y lado con más espacio (#381).

## 3. Evidencia

- [x] 3.1 Vitest app `--pool=threads` 106 archivos y 1283 pruebas, `src/flows` y `tsc --noEmit` en verde.
- [x] 3.2 Edge: `test-wide-desktop.mjs` 6/6 (1024, 1280, 1440, 360, 768) y `test-local-sign-in.mjs` 4/4 con la ventana dentro de la pantalla al 200 %.
- [x] 3.3 Mutaciones 3/3 muertas: riel desde 768 px, escala con `screen.fontScale`, ventana sin volver dentro de la pantalla.
- [x] 3.3b Edge afectados en verde: bouquet-sheet 1/1, order-conversion 1/1, mobile-taps 10/10, account-switch 37/37.
- [ ] 3.4 Crítica externa de Gemini con `propuestas/P-42/tarea-gemini.md`.
- [ ] 3.5 Revisión adversarial de otro asiento, con sus dos mitades (código y diseño).
