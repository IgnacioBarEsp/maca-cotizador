## 1. Gate y propuesta

- [x] 1.1 `npm run sdd:ready:propose -- --issue 407`: 13 PASS (15 dic), tras sumar #407 al Project (En progreso).
- [x] 1.2 Regla 0 de 08: no se arregla con un dato; la estructura la fija la variante A de Fable (`VEREDICTO-LOTES-3-4.md`). P-52 en `docs/residencia/ux/11-galeria.md`.
- [x] 1.3 Flujo: F-06 en `10-flujos.md` y `flows/registry.ts` (`ReserveOrder`, «Apartar con …» y «Apartar sin anticipo» vigiladas; 58 acciones); `npx vitest run src/flows` 9 de 9.

## 2. Apartar

- [x] 2.1 `orderReserveView.ts` con prueba: fechas rápidas desde el día de la tienda, lo que se anota y lo que falta, el pie y la causa del botón.
- [x] 2.2 `OrderWizard.tsx` reescrito sobre el sistema; entrada limpia, validación y guardado de P-37 sin cambios (`OrderWizard.test.ts`, que no corre con la pantalla vieja).
- [x] 2.3 Piezas del lote 1 tal como están: «Sí, anotar de más» (`overpayment.ts`, reexportado), `StaleViewNotice` y `screenMessage`.
- [x] 2.4 Contrato de diseño: las formas de P-02 y del punto 6 del lote 1 en Apartar se reemplazan por las de P-52, con «sin estilos propios» y su mutación.

## 3. Evidencia

- [x] 3.1 Vitest app en verde (1752 tras la ronda 1 de QA); `tsc --noEmit` sin errores.
- [x] 3.2 Edge a 360 × 800 con `scripts/capturar-apartar-pedido.mjs`: 16 tomas, 0 hallazgos (E-084), tras quitar «Entrega» repetido.
- [x] 3.3 `npm run project-os:check` y CI del PR en verde (exit 0).
- [x] 3.4 Revisión adversarial de QA PR con sus dos mitades, 0 Blocker y 0 Major (R2 fusionable).
- [x] 3.5 Archivo del change con el OpenSpec local y filas del mapa de aceptación.

SKIP: teléfono físico y TalkBack (lote de APK); guardar de verdad desde la captura (lo cubren `buildCleanDeliveryInput` y `convertOrder` en sus pruebas).
