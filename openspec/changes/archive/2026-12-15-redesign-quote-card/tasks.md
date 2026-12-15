## 1. Gate y propuesta

- [x] 1.1 `npm run sdd:ready:propose -- --issue 405` tras enriquecer #405 y sumarlo al Project (En progreso).
- [x] 1.2 Regla 0 de 08: no se arregla con un dato; la estructura la fija la variante A de Fable (`VEREDICTO-LOTES-3-4.md`). P-51 en `docs/residencia/ux/11-galeria.md`.
- [x] 1.3 Flujo: F-01, F-05 y F-17 en `10-flujos.md` y `flows/registry.ts` («Compartir», «⋮» y sus hojas; `CardTopBar` marca la pantalla); `npx vitest run src/flows` en verde.

## 2. Tarjeta y sistema

- [x] 2.1 `quoteCardParts.tsx`: barra, documento en papel de Día y opciones de «⋮».
- [x] 2.2 `QuoteShareScreen.tsx` reescrito sobre el sistema; la lógica de P-06 sin cambios (`QuoteShareScreen.test.ts` y `QuoteShareScreen.send.test.ts`, que fallaban con la pantalla vieja).
- [x] 2.3 `SystemField` multilínea, como prop; `quoteScheme.ts` compartido por editor y tarjeta.
- [x] 2.4 Contrato de diseño: las formas de P-37 de la tarjeta (total en caja, contorno, precio en una línea) se reemplazan por las de P-51 y se agrega «la tarjeta no dibuja estilos propios», con mutaciones que fallan.

## 3. Evidencia

- [x] 3.1 Vitest app en verde (1704); `tsc --noEmit` sin errores.
- [x] 3.2 Edge a 360 × 800 con `scripts/capturar-tarjeta-cotizacion.mjs`: 16 tomas, 0 hallazgos (E-083).
- [x] 3.3 `npm run project-os:check` y CI del PR en verde (exit 0).
- [x] 3.4 Revisión adversarial de QA PR con sus dos mitades, 0 Blocker y 0 Major (R1 en `9908d355`: fusionable tras el #404; Minor corregidos, E-083).
- [x] 3.5 Archivo del change con el OpenSpec local y filas del mapa de aceptación.

SKIP: teléfono físico, TalkBack y la hoja de compartir de Android (van con el lote de APK); la imagen exportada no se comparó píxel a píxel con el documento en pantalla.
