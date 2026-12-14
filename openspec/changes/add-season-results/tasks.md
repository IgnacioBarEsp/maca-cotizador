# Tareas de add-season-results

## 1. Dominio

- [x] 1.1 `readSeasonReport` con temporadas fijas y «Otra», vendido desde Apartado, por apartar aparte y 7 estados en 5 grupos (commit `8b8bdb65`).
- [x] 1.2 Pruebas de dominio: 9 pruebas en verde en `product/shared/test/season-report.test.ts`.

## 2. Pantalla C2

- [ ] 2.1 Pantalla «Resultados» con temporada editable, cifra grande, tres preguntas y cinco filas de estado.
- [ ] 2.2 Fila de entrada en Pedidos y filtro de Pedidos por estado y temporada.
- [ ] 2.3 F-19 en `10-flujos.md` y `registry.ts`; `npx vitest run src/flows` en verde.
- [ ] 2.4 Pruebas de la pantalla: pocos datos, vacío, «Otra», sin tiempos (D-052).

## 3. Evidencia

- [ ] 3.1 TypeScript, Vitest de shared y de la app, y OpenSpec estricto.
- [ ] 3.2 Capturas a 360 × 800, 320 × 560 y 200 % con datos ficticios.
- [ ] 3.3 C2 registrada en `11-galeria.md`.
- [ ] 3.4 Revisión adversarial de código y diseño desde un contexto limpio.

## 4. Archivo

- [ ] 4.1 Gate de archivo, `npm run debt:check`, Purpose real en `openspec/specs/season-results/spec.md`, `project-os:sync` y archivo.
