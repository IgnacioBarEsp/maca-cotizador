## Diseño

Variantes y elección en [P-29](../../../../docs/residencia/ux/11-galeria.md): A plegar a nombre e interruptor (elegida) · B plegar con un chevron por fecha. Ronda 2: Alt. 1 (el general apagado oculta la lista; día siempre visible; plegada tras las próximas que avisan, elegida) · Alt. 2 fila resumen con su pantalla.

## Evidencia local

- Vitest app 1216/1216 (incluye `src/flows`), shared 317/317, `tsc --noEmit` sin errores.
- Edge `scripts/test-special-dates.mjs` 3/3 con capturas `docs/residencia/ux/propuestas/fechas-colapso-real-*.png` al 100 y al 200 % (sin palabras partidas).
- El recorrido de Edge ya fallaba en `main` porque no entraba a «Preferencias»; se corrigió.

## Retiro del 8 de marzo

Un taller que lo guardó tal como venía no lo ve más (se descarta al leer; no cuenta para el límite de 30). Si cambió el nombre o el día, es suyo. Rollback: revertir el PR; la fecha vuelve apagada por `withEveryMexican` solo si el código la conoce, y las fechas guardadas no se tocaron en disco hasta el siguiente guardado.
