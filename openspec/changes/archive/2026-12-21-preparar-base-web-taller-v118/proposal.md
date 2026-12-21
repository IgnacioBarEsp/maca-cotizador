# Propuesta: preparar base web del taller v1.18

## Why

La Web del taller ya tiene canon v1.18 (D-064, P-134) y una línea base v1.17 que no debe moverse mientras se prepara la base siguiente. Fase 1 separa los tokens exactos y el servicio de feedback para que las futuras pantallas usen el canon sin cambiar un píxel ni una interacción de las rutas actuales, con sonido y vibración independientes, apagados por defecto y sujetos a las preferencias guardadas y al movimiento reducido. Issue: [#643](https://github.com/IgnacioBarEsp/maca-cotizador/issues/643).

## What Changes

- Declarar los tokens exactos de día y noche del kit privado saneado como valores nuevos nombrados: colores, gradientes, sombras, duraciones de 120, 180, 220, 260, 400 y 800 ms, curvas, radios y familias donde el kit los define.
- Añadir en `themeStyle117.ts` solo una capa CSS lista con esos nombres, sin aplicar reglas a rutas actuales ni alterar valores vigentes de `theme.ts` o del sistema base.
- Preparar un servicio web reutilizando `sounds.ts`, `sound-cues.ts`, `haptics.ts` y las preferencias web existentes: sonido y vibración independientes, ambos apagados por defecto, elecciones guardadas respetadas y contratos de callers existentes intactos.
- Adaptar al almacén actual las reglas de movimiento reducido: `prefers-reduced-motion` del sistema y `motion: 'reducido'` guardado (más el alias `reduceMotion`), conservando señales estáticas y límites de efectos.
- Generar la fanfarria de victoria del kit con Web Audio puro, sin adjuntar media, y aplicar los patrones hápticos por evento: selección 8; paso 12; éxito 16, 70, 28; error 34, 46, 34. API ausente o rechazo quedan en silencio y un disparo no se duplica.
- Añadir una prueba dirigida nueva solo para las regresiones específicas de esta fase.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-experience`: se añaden requisitos observables de la base web v1.18 para tokens y capa lista, preferencias independientes, movimiento reducido, fanfarria y hápticos del kit, y límites de alcance de la fase 1.

## Impact

Solo base web y sus artefactos: `product/app/src/ui/themeStyle117.ts`, un módulo nuevo de tokens v1.18, `product/app/src/platform/sounds.ts`, `sound-cues.ts`, `haptics.ts`, `preferences.ts`, un servicio web nuevo de feedback y una prueba dirigida nueva. No cambia ningún píxel ni interacción visible de rutas actuales; no toca producción, backend, datos, nativo, presets en uso, vistas ni perfiles. Rollback: revertir los archivos de esta fase y sus artefactos; no hay migración de datos.
