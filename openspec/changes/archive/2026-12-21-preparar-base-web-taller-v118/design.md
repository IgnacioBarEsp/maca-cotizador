# Diseño: preparar base web del taller v1.18

## Contexto

El canon v1.18 (D-064, P-134) ya está registrado y el PR del canon pasa CI aparte. `#643` tiene DoR PASS 13/13. Esta fase prepara la base Web sin implementar la renovación visible: tokens exactos del kit privado saneado, capa lista en `themeStyle117.ts`, servicio web de feedback reutilizando la plataforma actual y una prueba dirigida de regresiones. Las fuentes son `themeStyle117.ts`, los módulos web de `platform/preferences`, `sounds`, `sound-cues` y `haptics`, y el kit privado saneado (solo lectura).

## Objetivos / No objetivos

**Objetivos**

- Declarar todos los tokens exactos de día y noche del kit como valores nuevos nombrados, con duraciones 120, 180, 220, 260, 400 y 800 ms, curvas, radios y familias donde el kit las define.
- Añadir en `themeStyle117.ts` solo una capa CSS lista, sin cambiar píxeles ni interacciones de rutas actuales.
- Preparar sonido y vibración independientes con defaults web apagados, elecciones guardadas y movimiento reducido del sistema o del almacén actual.
- Generar la fanfarria de victoria con Web Audio sin media adjunta; hápticos exactos por evento; ausencia o rechazo en silencio; sin duplicados.
- Mantener intactos los valores vigentes del tema y sistema base y los contratos de los callers existentes.

**No objetivos**

- No portar panel, envolturas DOM, iframes, flags de URL ni lógica de simulación.
- No cambiar producción, backend, datos, nativo, presets en uso, vistas ni perfiles.
- No añadir media, dependencias ni red.
- No abrir cambios visibles ni sustituir la revisión visual e independiente que repetirá Codex fuera de esta fase.

## Decisiones

1. **Fuente única de tokens en módulo nuevo.** Un módulo `src/ui/kit118Tokens.ts` exporta los valores nombrados exactos de día y noche, tiempos, curvas, radios y familias, y genera una capa `@layer kit118` con `html.kit` y `html.kit.night`. `themeStyle117.ts` solo importa e incluye esa capa al final; no se toca `theme.ts` ni `src/ui/system/tokens.ts` para no alterar valores vigentes.
2. **Capa lista, cero píxeles.** La capa declara propiedades personalizadas bajo el ámbito `html.kit` (y su variante `.night`). Ninguna ruta actual lleva esa clase ni consume esos nombres, por lo que no hay cambio visual ni de interacción; queda lista para fases posteriores. No se añaden reglas de componentes ni fuentes de layout.
3. **Preferencias web reutilizadas.** `platform/preferences.ts` expone lectura síncrona segura de la clave compartida `maca-device-preferences-v1`, con defaults web apagados y compatibilidad con `audio`, `sounds`, `vibration`, `motion: 'reducido'` y el alias `reduceMotion`. `sounds.ts` y `haptics.ts` conservan sus funciones actuales y consumen esa lectura; no cambia el contrato de `phonePreferences`, `playSound`, `paymentCue`, `selectionTick` ni `successHaptic`.
4. **Servicio web nuevo y delgado.** `src/platform/kitWeb.ts` expone tiempos, hápticos por evento, lápiz, victoria, cue de agua convertido a victoria y helpers de reducción/activación. Reutiliza `sounds.ts`, `haptics.ts`, `sound-cues.ts` y preferencias. La fanfarria replica las notas y envolventes del kit con `AudioContext`, un solo contexto perezoso y silencio ante API ausente o rechazo (`resume` y `vibrate` con captura de rechazo). El lápiz respeta `--t-tap` para no duplicar disparos y comparte un buffer de ruido; no se instalan listeners globales ni duplicados.
5. **Hápticos por evento.** El servicio usa exactamente `sel: [8]`, `paso: [12]`, `exito: [16, 70, 28]` y `error: [34, 46, 34]`, siempre bajo el interruptor de vibración. Sonido y vibración se consultan por separado en cada llamada.
6. **Prueba dirigida mínima.** Un único archivo nuevo de prueba cubre solo regresiones de esta fase: gates independientes de ambos interruptores, movimiento reducido del sistema y almacén, preferencias existentes y alias, plataforma ausente o rechazada sin excepciones, ausencia de duplicados al disparar, y tiempos/tokens exactos sin cambiar valores vigentes.
7. **Superficies.** Se declaran `documentation` (obligatoria por D-042) y `ui` porque los tokens y efectos pertenecen a la superficie UI aunque no haya activación visible nueva; la evidencia visual de P-134 y las cuatro preguntas queda preparada en `brownfield-baseline.md` para validación posterior.

## Riesgos y compensaciones

- **Cambio visual accidental en rutas actuales** → la capa solo declara variables bajo `html.kit`, ámbito que ninguna ruta usa hoy; prueba de tokens y diff acotado.
- **Doble fuente de defaults o alias** → una sola lectura web compartida y reutilización de los módulos actuales conservando contratos.
- **Duplicados de audio o vibración** → un disparo por función, un solo contexto, throttle del lápiz por `--t-tap` y sin listeners globales.
- **Rechazos no controlados** → captura silenciosa en contexto, `resume`, `vibrate` y reproducción; prueba con API ausente y rechazos.
- **Filtración del kit privado** → no se adjuntan enlaces, rutas privadas ni el entregable; solo valores de tokens saneados.

## Migración y rollback

No hay migración de datos ni cambios de esquema. Rollback: revertir el módulo de tokens, la capa añadida en `themeStyle117.ts`, los ajustes de lectura de preferencias y servicio, la prueba dirigida y los artefactos del change. No quedan datos ni estado persistente nuevo. La validación real (typecheck, Vitest dirigido, `git diff --check`, `openspec:validate` y check de residencia) se ejecutará en apply; en esta fase no se declara ninguna como ejecutada.
