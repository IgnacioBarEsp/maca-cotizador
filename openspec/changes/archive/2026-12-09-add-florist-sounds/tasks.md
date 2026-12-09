# Tareas: `add-florist-sounds` (#116)

- [x] 1. Crear el change OpenSpec `add-florist-sounds` (propuesta, TLDR, línea base, diseño, tareas, readiness y delta de `product-experience`) y validarlo en modo estricto.
- [x] 2. Agregar `expo-audio` con `npx expo install`, declarar su plugin sin micrófono ni reproducción en segundo plano y comprobar los permisos de Android con `expo config --type introspect`. Fijar `expo-asset` 57.0.18, porque npm había traído la 58 como dependencia par.
- [x] 3. Copiar las siete tomas a `product/app/assets/sounds/` con su `LICENCIAS.md` y medir duración, peso y volumen.
- [x] 4. Crear `platform/sounds.ts` y `platform/sounds.native.ts`, y agregar `sounds` a `preferences-store.ts`.
- [x] 5. Agregar «Sonidos» a Preferencias y conectar los cinco momentos: pedido, envío, pago, entrega y ramo.
- [x] 6. Pruebas de Vitest del módulo, de la preferencia, de la fila y de cada momento. Ejecutar Vitest y `tsc`.
- [x] 7. Recorrido de Edge de Preferencias en 360 × 800 y 320 × 560, con la captura en `E-040/`, y prueba en frío y primer vistazo.
- [x] 8. Revisión adversarial de las dos mitades, código y diseño, y corrección de los Blockers y Majors.
- [x] 9. Redactar E-040 con la autoauditoría del paso 5 y pasar `sdd:ready:archive --run-local` y los checks del constructor.
