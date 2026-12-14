# Tareas

## 1. Diseño
- [x] 1.1 Ronda 1 con tres variantes (`docs/residencia/ux/propuestas/onboarding/ronda1.md`).
- [x] 1.2 Crítica externa de Gemini (AG-32) y ronda 2 por delegación en la galería (P-32).

## 2. Implementación
- [x] 2.1 Bienvenida con entrar en su lugar, «Mostrar» y «Olvidé mi contraseña» (`shell/FirstRunWelcome.tsx`).
- [x] 2.2 Enlace de contraseña nueva (`sync/identity.ts`) y marcas del primer uso (`shell/useSession.ts`).
- [x] 2.3 El aviso en Cotizar y «Ver la bienvenida otra vez» en Ayuda.
- [x] 2.4 F-13 en `flows/registry.ts` y `10-flujos.md`.

## 3. Evidencia
- [x] 3.1 Vitest con `--pool=threads`, `src/flows` y `tsc`.
- [x] 3.2 Recorrido de Edge `scripts/test-first-run.mjs` con capturas a 360 y 1280 px; `test-mobile-taps.mjs` pasa por la bienvenida.
- [ ] 3.3 Revisión adversarial de código y diseño.
- [ ] 3.4 Entrar con una cuenta real de QA y recibir el enlace en el S21.
