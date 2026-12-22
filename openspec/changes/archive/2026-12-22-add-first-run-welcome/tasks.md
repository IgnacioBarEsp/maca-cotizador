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
- **Sin hacer, cancelada al cerrar (21 dic).** 3.3 Revisión adversarial de código y diseño. **Motivo:** No quedó registro de esa revisión. #416 rehízo la pantalla.
- **Sin hacer, cancelada al cerrar (21 dic).** 3.4 Entrar con una cuenta real de QA y recibir el enlace en el S21. **Motivo:** Prueba en el S21 no registrada. Hoy las floristas entran por la web v1.17/v1.18.

## Cierre administrativo (21 de diciembre de 2026)

Requisito sincronizado con dos ajustes: vale para la app sin las banderas del taller web y, al salir, se llega a «Hoy».

La puerta de archivo no pasa y no se cambió ningún `pending` de `readiness.json`: falta evidencia que nunca se tomó.
Se cierra por D-067, con las tareas sin hacer escritas como tales.
