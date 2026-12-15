## 1. Gate y propuesta

- [x] 1.1 `npm run sdd:ready:propose -- --issue 403`: 13 PASS, 0 FAIL (15 dic), tras enriquecer #403 y sumarlo al Project (En progreso).
- [x] 1.2 Regla 0 de 08: no se arregla con un dato; la estructura la fija la variante A de Fable (`VEREDICTO-LOTES-3-4.md`). P-50 en `docs/residencia/ux/11-galeria.md`; P-51 y P-52 reservadas.
- [x] 1.3 Flujo: F-02, F-04 y F-05 en `10-flujos.md` y `flows/registry.ts` («Ver para enviar», identidad «Para: …», − con «Deshacer»); `npx vitest run src/flows` 9 de 9.

## 2. Editor y sistema

- [x] 2.1 `quoteEditorView.ts` con prueba: nombre real de la tarifa (`roundedPercentOfFactor`, #402), ganancia, anticipo, pie, subtotal y paso de medio paquete.
- [x] 2.2 `quoteEditorParts.tsx` con prueba: barra y mostrador, identidad, precio y ganancia, tarifas, temporada, receta, hojas.
- [x] 2.3 `QuoteFlow.tsx` reescrito sobre el sistema; guardado, borrador, salida y precio sin cambios (`QuoteFlow.test.ts`).
- [x] 2.4 Sistema base, como props: `Chip` (detail, role, icon, disabled, style), `SystemButton.controlRef`, `Notice`, `SystemSwitch`, `Stepper` (step, input, cifra que crece), `AmountField` (onBlur, inputRef), `ActionFooter` (detail). `aria-checked` en la web para `Chip`, `Segmented` y `SystemSwitch`.
- [x] 2.5 Día fijo: `qaScheme` en `vitrinaGate.ts`; `?tema=noche` solo en desarrollo o QA (prueba con caso negativo de producción).
- [x] 2.6 Contrato de diseño: las formas de P-37 A y P-03 del editor se reemplazan por las de P-50 y se agrega «el editor no dibuja estilos propios», con mutaciones que fallan.
- [x] 2.7 Integra `main` (#402) sin perder sus cambios: formato al salir del campo, temporada condicional y porcentaje real.
- [x] 2.8 Ronda 1 de QA PR (M1, M2, M3, m1, m2, m3): mostrador sin costos en las hojas y con motivo, piezas del sistema (`ListRow` con `leading`/`trailing`, `Surface`, `SystemButton`), medidas de la escala, subtotales que suman y botones apagados con causa (E-082).
- [x] 2.9 Recorridos de Edge `test-quote-editor.mjs` (14 de 14) y `test-price-flow.mjs` sobre P-50 (m4); R-07 del foco al cerrar una hoja corregido con `SystemSheet.onClosed` (E-082).

## 3. Evidencia

- [x] 3.1 Vitest app 1690 de 1690; `tsc --noEmit` sin errores.
- [x] 3.2 Edge a 360 × 800 con `scripts/capturar-editor-cotizacion.mjs`: 20 tomas, 0 hallazgos, tras corregir tres roturas con su prueba fallando antes (E-082).
- [x] 3.3 `npm run project-os:check` y CI del PR en verde: exit 0 y 12/12 en `30c12321`.
- [x] 3.4 Revisión adversarial de QA PR con sus dos mitades, 0 Blocker y 0 Major: R1 (3 Major, corregidos) y R2 fusionable (E-082).
- [x] 3.5 Archivo del change con el OpenSpec local y cinco filas del mapa de aceptación (`docs/residencia/12-acceptance-coverage.md`).

SKIP: teléfono físico y TalkBack (van con el lote de APK); los recorridos locales `test-quote-editor.mjs` y `test-price-flow.mjs` aún afirman P-37 (solo etiquetas cambiadas; fuera de la CI).
