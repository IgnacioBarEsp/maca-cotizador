## 1. Implementación

- [x] 1.1 `HomeScreen.tsx`: cuarta forma «Ver cotizaciones» con foto y cuenta; sin «Pendientes» ni «Ver todas».
- [x] 1.2 `history.ts`, `QuoteLists.tsx` y `Root.tsx`: filtro «Pendientes» y apertura en él.
- [x] 1.3 Pruebas: `HomeScreen.test.ts`, `history.test.ts`, `designContract.test.ts`.
- [x] 1.4 Edge: `test-quote-entry`, `test-quote-flow` (seguimiento 4), `test-list-filters`, `test-order-conversion` en verde; capturas reales al 100 y 200 %.
- [x] 1.5 F-05 en `10-flujos.md` y `registry.ts`; P-34 en la galería.

## 2. Evidencia

- **Sin hacer, cancelada al cerrar (21 dic).** 2.1 Revisión adversarial de otro asiento (código y diseño) antes de fusionar. **Motivo:** No quedó registro de esa revisión. #416 quitó la pestaña Cotizar y el historial.

## Cierre administrativo (21 de diciembre de 2026)

Ningún requisito se sincronizó: #416 cambió la portada y repartió el historial entre Pedidos y las clientas. El requisito principal «Quote states and history» se reescribió al archivar `rehacer-experiencia-app`; ahí está el registro (`escenarios-retirados.md`).

La puerta de archivo no pasa y no se cambió ningún `pending` de `readiness.json`: falta evidencia que nunca se tomó.
Se cierra por D-067, con las tareas sin hacer escritas como tales.
