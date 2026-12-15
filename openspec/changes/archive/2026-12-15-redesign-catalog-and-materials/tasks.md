## 1. Gate y propuesta

- [x] 1.1 `npm run sdd:ready:propose -- --issue 413`: 13 PASS (15 dic), tras sumar #413 al Project (En progreso).
- [x] 1.2 Regla 0 de 08: no se arregla con un dato; la estructura la fijan los prototipos `p6-catalogo` y `p6-insumos` aceptados por Fable (`VEREDICTO-LOTES-5-6.md` §R3). P-54 en `docs/residencia/ux/11-galeria.md`.
- [x] 1.3 Flujo: F-11 en `10-flujos.md` y `flows/registry.ts` (paso 3 en hoja, toques 4 · 10, «Restaurar» y «Quitar foto» vigiladas; 61 acciones); `npx vitest run src/flows` 9 de 9.

## 2. Catálogo

- [x] 2.1 Lógica pura del catálogo con prueba: «Desde $X», filas de insumo, archivados y aviso de impacto.
- [x] 2.2 Ramos sobre el sistema: rejilla, sustituto «Sin foto», esqueleto, vacío, «Archivados (N)» con «Restaurar» y archivar con «Deshacer». Sin el estado `rechazado`: el dominio no lo tiene (design.md).
- [x] 2.3 Insumos sobre el sistema: filas de dos renglones, no disponible sin opacidad, «Mostrar lo que no está disponible» y «Cargar desde Excel».
- [x] 2.4 Nuevo y Editar insumo en hoja, sin perder campos de la ficha de hoy.
- [x] 2.5 Contrato de diseño P-54: sin estilos propios, con su mutación.

## 3. Evidencia

- [x] 3.1 Vitest app en verde (1795; 1832 tras integrar P-53); `tsc --noEmit` sin errores.
- [x] 3.2 Edge a 360 × 800 con `scripts/capturar-catalogo.mjs` en Día, Noche y 200 %: 0 hallazgos (E-086).
- [x] 3.3 `npm run project-os:check` y CI del PR en verde.
- [x] 3.4 Revisión adversarial de QA PR con sus dos mitades, 0 Blocker y 0 Major (R1 corregida, visto bueno de Fable; E-086).
- [x] 3.5 Archivo del change con el OpenSpec local y filas del mapa de aceptación.
