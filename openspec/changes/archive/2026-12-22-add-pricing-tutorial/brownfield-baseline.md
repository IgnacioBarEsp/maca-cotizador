# Línea base

- `SettingsScreen.tsx`: Precios usaba un ramo de ejemplo sin nombre y la regla iba fuera de la fila. No había tutorial ni línea en Calcular porcentaje.
- `shell/firstRun.ts`: solo la marca de bienvenida (P-32).
- `HelpScreen.tsx`: sin «Volver a ver».
- Guarda de #358 (`settledAt`, 600 ms): «Agregar» y «Quitar» la armaban y nada la cancelaba, así que guardar o descartar justo después de editar se ignoraba. En `origin/main` eso rompía la décima plaza de `test-settings-routes` y F-12 de `test-settings-undo` (×3).
- `test-settings-routes`: la lista de interruptores de Preferencias no tenía «Máxima seguridad» (P-30).
- `designContract` y `10-flujos.md` F-12 y F-15 antes del tutorial.
