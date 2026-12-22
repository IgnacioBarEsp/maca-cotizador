## 1. Gate y propuesta

- [x] 1.1 `npm run sdd:ready:propose -- --issue 359`: PASS 13 · FAIL 0 (14 dic), tras enriquecer #359.
- [x] 1.2 Regla 0 de 08: la estructura salió en la ronda 1 de P-33; aquí solo el dato y su nombre. P-38 en `docs/residencia/ux/11-galeria.md`, elegido por delegación.

## 2. Datos y app

- [x] 2.1 `dictionary.ts`, `catalog.ts` y `catalog/repository.ts`: `sizeName` opcional, recortado, vacío como `null`.
- [x] 2.2 `RamoScreen.tsx`: «Tamaño de la receta» y la fila de la receta con su nombre.
- [x] 2.3 `flows/registry.ts` y `10-flujos.md`: F-11; los toques no cambian.

## 3. Evidencia

- [x] 3.1 Vitest `--pool=threads`: app 1263/1263, shared 328/328, server 288/288; `src/flows` verde; `tsc --noEmit` de app y server sin errores.
- [x] 3.2 Ida y vuelta: `repository.test.ts` (un ramo anterior lee `null` y una edición ajena no escribe `sizeName`; nombrar envía solo ese campo; quitarlo escribe `null`) y `server/test/catalog.test.ts` (acepta, y rechaza vacío o largo).
- [x] 3.3 Edge: `test-bouquet-sheet.mjs` PASS (elegir, quitar, palabra apagada, 48 px, persiste al reabrir) y `test-catalog-flow.mjs` 9/9. Capturas `docs/residencia/ux/propuestas/ficha-ramo/tamano-receta-*.png`.
- [x] 3.4 Tres mutaciones fallan y se restauraron: `modelFields` sin `sizeName` (app 1 FAIL), diccionario sin la regla (server 1 FAIL), guardar sin `sizeName` (Edge FAIL al reabrir).
- **Sin hacer, cancelada al cerrar (21 dic).** 3.5 Revisión adversarial de otro asiento, con sus dos mitades (código y diseño). **Motivo:** No quedó registro de esa revisión. El código sigue en uso en la app de Android; si se vuelve a tocar, se revisa entonces.
- **Sin hacer, cancelada al cerrar (21 dic).** 3.6 Aprobación del dueño de los datos y ensayo de respaldo con un ramo que tenga `sizeName`. **Motivo:** No se pidió esa aprobación ni se hizo el ensayo. El campo es opcional y el Worker lo valida (`product/server/test/catalog.test.ts`).

## Cierre administrativo (21 de diciembre de 2026)

Requisito sincronizado con dos ajustes: «Normal» quita el nombre y el renglón se ve cuando la receta tiene líneas.

La puerta de archivo no pasa y no se cambió ningún `pending` de `readiness.json`: falta evidencia que nunca se tomó.
Se cierra por D-067, con las tareas sin hacer escritas como tales.
