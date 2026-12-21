# Tareas

## 1. Tokens y capa lista

- [x] 1.1 Crear el módulo de tokens nuevos con los valores exactos de día y noche del kit privado saneado, duraciones 120, 180, 220, 260, 400 y 800 ms, curvas, radios y familias donde el kit los define.
- [x] 1.2 Mantener intactos los valores vigentes de `theme.ts` y `src/ui/system/tokens.ts`.
- [x] 1.3 Añadir en `themeStyle117.ts` solo la capa CSS lista con ámbito `html.kit` / `html.kit.night`, sin reglas que cambien píxeles o interacción en rutas actuales.

## 2. Preferencias y servicio web

- [x] 2.1 Exponer en `platform/preferences.ts` la lectura síncrona segura de la clave compartida con defaults web apagados y alias existentes (`audio`, `sounds`, `vibration`, `motion`, `reduceMotion`).
- [x] 2.2 Reutilizar `sounds.ts`, `sound-cues.ts` y `haptics.ts` conservando los contratos de `playSound`, `paymentCue`, `selectionTick` y `successHaptic`.
- [x] 2.3 Implementar sonido y vibración independientes en el servicio web del kit: defaults apagados, elecciones guardadas y `prefers-reduced-motion` o movimiento reducido del almacén actual.
- [x] 2.4 Generar la fanfarria de victoria con Web Audio puro sin media adjunta, aplicar los hápticos por evento `[8]`, `[12]`, `[16, 70, 28]` y `[34, 46, 34]`, y quedar en silencio ante API ausente o rechazo.
- [x] 2.5 Evitar duplicados al disparar: un solo efecto por llamada, lápiz limitado por `--t-tap`, sin listeners globales ni audio duplicado.

## 3. Prueba dirigida y evidencia

- [x] 3.1 Añadir una prueba dirigida nueva solo para gates de ambos interruptores, movimiento del equipo/almacén, preferencias existentes, plataforma ausente o rechazada, ausencia de duplicados y tiempos/tokens sin cambiar valores vigentes.
- [x] 3.2 Ejecutar `npm --prefix product/app run typecheck`, Vitest dirigido, `git diff --check` y `openspec:validate` con salida breve; registrar solo resultados reales.
- [x] 3.3 Ejecutar el check de residencia y registrar la evidencia real, sin convertir ejecuciones ausentes en PASS.

Nota de cierre (fuera del checklist): Codex repetirá la validación visual con la evidencia P-134 y las cuatro preguntas de `brownfield-baseline.md` y la revisión adversarial independiente. El gate de cierre, archivo, commit, push y PR se tramitan fuera de estas tareas y no se marcan como ejecutados aquí.
