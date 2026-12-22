# Tareas de add-season-results

## 1. Dominio

- [x] 1.1 `readSeasonReport` con temporadas fijas y «Otra», vendido desde Apartado, por apartar aparte y 7 estados en 5 grupos (commit `8b8bdb65`).
- [x] 1.2 Pruebas de dominio: 9 pruebas en verde en `product/shared/test/season-report.test.ts`.

## 2. Pantalla C2

- [x] 2.1 Pantalla «Resultados» con temporada editable, cifra grande, tres preguntas y cinco filas de estado (`product/app/src/ui/SeasonResultsScreen.tsx`, `seasonResults.ts`; «En preparación» se muestra como «Armando» por `vocabulary.test.ts`).
- **Sin hacer, cancelada al cerrar (21 dic).** 2.2 Fila de entrada en Pedidos y filtro de Pedidos por estado y temporada. Hecho: la fila de entrada y la lista de cada estado dentro de Resultados (Edge `scripts/test-season-results.mjs`). Pendiente: que la fila de cotizaciones lleve al historial filtrado. **Motivo:** La fila de cotizaciones no lleva al historial; en su lugar se lee la proporción. La entrada pasó de Pedidos a Ajustes en #416.
- [x] 2.3 F-19 en `10-flujos.md` y `registry.ts`; `npx vitest run src/flows` en verde (9 pruebas).
- [x] 2.4 Pruebas de la pantalla: pocos datos, vacío, «Otra», sin tiempos (D-052): 9 pruebas en `src/ui/SeasonResultsScreen.test.ts` y el recorrido de Edge.

## 3. Evidencia

- [x] 3.1 TypeScript, Vitest de shared y de la app, y OpenSpec estricto: `tsc --noEmit` limpio en ambos; shared 293/293, app 1158/1158 con `--pool=threads`; `openspec validate add-season-results --strict` válido.
- **Sin hacer, cancelada al cerrar (21 dic).** 3.2 Capturas a 360 × 800, 320 × 560 y 200 % con datos ficticios. Hecho: 360 × 800 al 100 y al 200 % en `docs/residencia/ux/propuestas/resultados-66-real-*.png`. Falta 320 × 560. **Motivo:** La captura a 320 × 560 no se tomó y #416 rehízo la pantalla.
- [x] 3.3 C2 registrada en `11-galeria.md` (fila P-27, traída de main).
- **Sin hacer, cancelada al cerrar (21 dic).** 3.4 Revisión adversarial de código y diseño desde un contexto limpio. **Motivo:** Parcial: el commit d8b784f1 corrige la revisión adversarial del PR #322. No quedó escrito un cierre con 0 Blocker y 0 Major, así que no se da por hecha. 

## 4. Archivo

- **Sin hacer, cancelada al cerrar (21 dic).** 4.1 Gate de archivo, `npm run debt:check`, Purpose real en `openspec/specs/season-results/spec.md`, `project-os:sync` y archivo. **Motivo:** Purpose escrito y mapa al día en este cierre; la puerta de archivo no pasa.

## Cierre administrativo (21 de diciembre de 2026)

Capacidad nueva `season-results`. El reporte entra igual; la pantalla se reescribió como quedó en #416. #66 sigue abierto por la medición con las floristas (D-066).

La puerta de archivo no pasa y no se cambió ningún `pending` de `readiness.json`: falta evidencia que nunca se tomó.
Se cierra por D-067, con las tareas sin hacer escritas como tales.
