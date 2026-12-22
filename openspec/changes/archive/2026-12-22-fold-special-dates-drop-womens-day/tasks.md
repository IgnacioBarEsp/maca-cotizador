## 1. Implementación

- [x] 1.1 `dates.ts`: sin `dia-mujer` de fábrica; `withoutRetired` al leer.
- [x] 1.2 `SpecialDates.tsx`: fecha apagada plegada a nombre e interruptor.
- [x] 1.3 Pruebas de dominio (4 nuevas) y recorrido Edge con capturas al 100 y 200 %.

## 2. Evidencia

- [x] 2.1 Vitest app 1216/1216, shared 317/317, `tsc --noEmit` sin errores, `src/flows` en verde (14 dic).
## 3. Ronda 2 (crítica de Antigravity, P-29)

- [x] 3.1 Galería P-29 ronda 2: Alt. 1 frente a Alt. 2 con capturas `fechas-ronda2-*.png`; elegida Alt. 1 por delegación.
- [x] 3.2 `SpecialDates.tsx`: el general apagado oculta lista y «Agregar fecha»; día siempre en gris; plegada tras las 3 próximas que avisan, fijas mientras conmuta; «Fechas especiales» con la letra de las otras preferencias.
- [x] 3.3 Vitest de dibujo (3) y Edge `test-special-dates.mjs` 4/4 con capturas `fechas-ronda2-real-*.png` al 100 y 200 %.

- **Sin hacer, cancelada al cerrar (21 dic).** 2.2 Revisión adversarial de otro asiento (código y diseño) antes de fusionar. **Motivo:** No quedó registro de esa revisión. #416 rehízo la pantalla.

## Cierre administrativo (21 de diciembre de 2026)

Ningún requisito se sincronizó: #416 puso las fechas en su propia pantalla (`product/app/src/ui/FechasScreen.tsx`). El retiro del «Día de la Mujer» sí rige y entra con `rehacer-experiencia-app`.

La puerta de archivo no pasa y no se cambió ningún `pending` de `readiness.json`: falta evidencia que nunca se tomó.
Se cierra por D-067, con las tareas sin hacer escritas como tales.
