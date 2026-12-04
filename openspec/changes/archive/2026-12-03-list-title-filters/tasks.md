## 1. Línea base y contrato

- [x] 1.1 Registrar la línea base de `QuoteLists`, `OrdersScreen`, App y Shared en E-025 y validar el change con OpenSpec estricto (`openspec validate --all --strict`).

## 2. Implementación

- [x] 2.1 Actualizar `product/app/src/quote/history.ts` y `product/app/src/order/agenda.ts` con búsqueda global («Clienta o ramo»), la categoría «Próximos días» sin traslapes, `safeNeighborhood` sin fuga de calles, fecha real en cancelados y pruebas de rendimiento para 500 registros bajo 50 ms.
- [x] 2.2 Rehacer `QuoteHistoryScreen` (`QuoteLists.tsx`), `TitleFilter` (`OrderKit.tsx`) y `OrdersScreen`/`AgendaResults` (`OrdersScreen.tsx`) bajo la alternativa A (título como filtro con check de tinta, retorno de foco en teclado, sin `PaperSegments`, `Eyebrow`, «Otros estados», tarjetas ni `AmountPanel`, precios y saldos en tinta).

## 3. Evidencia y revisión

- [x] 3.1 Actualizar `OrdersComponents.test.ts` y `designContract.test.ts` (con controles negativos para segmentos/eyebrows), y verificar en Edge a 360 × 800 y 320 × 560 (`test-list-filters.mjs`), `typecheck` y `export:web:local`.
- [x] 3.2 Ejecutar prueba en frío y primer vistazo con Gemma 4, revisión adversarial independiente (código y diseño) en Codex (`gpt-6.2-sol`), corregir Blocker y Majors, completar E-025 y preparar el cierre SDD.
