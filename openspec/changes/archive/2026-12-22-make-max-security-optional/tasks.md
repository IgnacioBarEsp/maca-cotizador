# Tareas

## 1. Diseño
- [x] 1.1 Ronda 1 con tres variantes a 360 × 800 (`docs/residencia/ux/propuestas/P-30/`).
- [x] 1.2 Elección por delegación en la galería (P-30).

## 2. Implementación
- [x] 2.1 Llave de dispositivo, activar y quitar sin re-cifrar (`storage/web-crypto.ts`, `platform/store.ts`).
- [x] 2.2 Bandera del teléfono con migración (`platform/store.native.ts`).
- [x] 2.3 La sesión abre directo sin la opción y bloquea a los 5 minutos solo con ella (`shell/useSession.ts`).
- [x] 2.4 Interruptor y hoja corta en Preferencias; «Entrar sin clave» tras olvidar la clave.
- [x] 2.5 Flujos F-13 y F-15 y acción «Quitar la clave» en el registro y en 10-flujos.

## 3. Evidencia
- [x] 3.1 Vitest de app y shared, `src/flows` y `tsc`.
- [x] 3.2 Recorrido nuevo de Edge `scripts/test-max-security.mjs` y `test-device-retention.mjs` actualizado.
- [x] 3.3 Capturas reales `docs/residencia/ux/propuestas/maxima-seguridad-real-*.png`.
- **Sin hacer, cancelada al cerrar (21 dic).** 3.4 Revisión adversarial de código y diseño. **Motivo:** Parcial: los commits 29fcc2ce y 0db60967 atienden la revisión del PR #337. No quedó escrito un cierre con 0 Blocker y 0 Major, así que no se da por hecha. El código sigue en uso en la app de Android; si se vuelve a tocar, se revisa entonces.
- **Sin hacer, cancelada al cerrar (21 dic).** 3.5 Prueba en el S21 (huella o PIN al activar y quitar). **Motivo:** Prueba en el S21 no registrada.

## Cierre administrativo (21 de diciembre de 2026)

Requisito sincronizado; la opción vive en «Avisos» y solo en la app sin las banderas del taller web.

La puerta de archivo no pasa y no se cambió ningún `pending` de `readiness.json`: falta evidencia que nunca se tomó.
Se cierra por D-067, con las tareas sin hacer escritas como tales.
