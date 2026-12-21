# Línea base

- Base del change: `main` con el canon v1.18 ya integrado (PR #644) y la línea base v1.17 del taller. D-046 queda sustituida para WEB por D-064; v1.17 sigue siendo la línea de lo construido y las piezas en tránsito no son canon nuevo.
- `docs/residencia/ux/08-protocolo-de-diseno.md` y `docs/residencia/ux/11-galeria.md` (P-134) fijan el canon elegido por Ignacio el 21 de diciembre de 2026. La fuente es privada y no se enlaza ni se versiona.
- `product/app/src/ui/themeStyle117.ts` conserva los estilos v1.17 (tema noche, `still`, `amplio`) y los valores vigentes de `theme.ts` y `src/ui/system/tokens.ts` no se alteran en esta fase.
- `product/app/src/platform/` ya tiene `sounds.ts`, `sound-cues.ts`, `haptics.ts`, `preferences.ts` y `preferences-store.ts`; los defaults web apagan sonido y vibración y las preferencias se guardan en la clave compartida `maca-device-preferences-v1`, con alias anteriores `audio`, `sounds` y `motion`.
- Evidencia baseline aportada por Codex: 33 pruebas existentes y 6 capturas ficticias. No se ejecutó implementación, prueba ni validación real en esta fase; los borradores previos quedaron guardados por Codex y aquí solo se redactan los artefactos SDD.
- El cambio #643 tiene DoR PASS 13/13. Queda pendiente para la fase de apply implementar la base y ejecutar la evidencia real; el cierre, archivo y PR se tramitan fuera de estas tareas.
- Corrección registrada del canon fase 0: los radios efectivos del kit v1.18 son 10/14/18/24 px; los 4 px pertenecen a la rejilla de espaciado y el radio de control de 4 px es legado v1.17. Se añaden los 8 pasos de espaciado y los 9 pasos tipográficos exactos como tokens inactivos, sin cambiar el CSS de rutas actuales.

## Revisión visual preparada para validación posterior (#643, P-134)

| Revisión visual | Pregunta | Respuesta |
|---|---|---|
| Huecos | ¿Qué hueco real llena? | Ningún hueco visible: la capa de tokens y el servicio de feedback quedan listos para fases futuras sin cambiar rutas actuales. |
| Alcance | ¿Cambia el alcance? | No: solo prepara tokens exactos y servicio web; sin panel, DOM envuelto, iframes, flags de URL ni simulación. |
| Simbolo | ¿Añade un símbolo? | No: no hay iconos, trazos ni piezas visuales nuevas en rutas actuales. |
| Familia | ¿Pertenece a la familia? | Sí: usa valores exactos del kit v1.18 y conserva los contratos de la plataforma actual. |
| Elegido por Ignacio | HTML final v1.18 (P-134) como canon vigente; esta fase no cambia píxeles ni interacciones y Codex repetirá la validación visual fuera de esta fase. |
