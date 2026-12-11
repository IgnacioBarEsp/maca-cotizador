# Línea base

Medido en `main` (`0d60ff6`), el 11 de diciembre de 2026, con `expo export`.

- **Fuentes web:** `Root.tsx` carga las fuentes de `@expo-google-fonts`. La exportación web lleva 17 TTF (1,625,776 B) en `dist/assets/node_modules/@expo-google-fonts/…`.
- **Sin conexión:** Workbox ignora por omisión `**/node_modules/**`, así que `sw.js` precarga 8 archivos y ninguna fuente. Sin conexión la app cae a las fuentes del sistema.
- **QA:** Cloudflare responde una ruta con `@` con 307 hacia `%40`. La prueba de punta a punta de #231 ve 307 en las fuentes.
- **Paquete web:** el JS principal pesa 1,931,465 B (gzip 474,123; brotli 378,122) y lleva 452 bloques `__initData` de los worklets, que solo sirven en el teléfono.
- **Sondeo de 12 s:** cada pasada sincronizada relee todos los registros, redibuja y rehace el plan de recordatorios, aunque no haya llegado nada.
- **Recordatorios:** cubren hoy y mañana en la hora de la tienda (`America/Mexico_City`).
