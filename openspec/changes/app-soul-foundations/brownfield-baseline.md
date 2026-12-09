# Línea base: el alma, ola 1 (#208)

Corte de partida: `bb3bf3a` (`main`, tras fusionar el PR #206). Pre-propose con 13/13 PASS en #208. La auditoría completa, con capturas, está en la carpeta privada `docs/residencia/private/diseno/alma-app/` (INFORME, fases 2 y 3), porque las capturas de Ignacio tienen datos de su cuenta de prueba.

## Estado previo en el código

1. **Huérfanos (A-03):**
   - Precios parte «ganas $101.25» y deja la cifra sola; las filas gemelas miden 70, 70 y 79 px;
   - la tarjeta de insumo del Catálogo deja «tallos» solo;
   - la portada de Cotizar deja «hoy?» sola;
   - Apartar deja «tienda» sola;
   - el paso 2 del Excel deja «10» solo.

   No hay ninguna ayuda para unir palabras.
2. **Fechas (A-04):**
   - `OrderDetail.tsx`, `OrderWizard.tsx` y `QuoteLists.tsx` llaman a `toLocaleDateString` con opciones distintas;
   - `order/agenda.ts` usa `dateStyle: 'short'` («08/12/26, 11:17 p.m.»);
   - el historial de pagos y el campo «Fecha de entrega» muestran la fecha en ISO.
3. **Sangrías (A-05):** `OrderDisclosure` empieza en x = 24, `PaperRow` en Apartar en 28, «Usar anticipo» en 36 y `ConfirmWindow` en 24.
4. **Subrayado (A-07):**
   - en la ficha de la clienta, la línea del nombre abarca todo el bloque y el lápiz flota; canal, teléfono y nota llevan un borde de 1 px pegado al texto;
   - en la ficha del ramo, el subrayado cambia de 1 px a 1.5 px al editar.
5. **Mayúsculas (A-08):** `type.label` (11 px, mayúsculas espaciadas) en `kit.tsx` (`Field`, líneas 402, 449 y 477) y en el total de `QuoteShareScreen.tsx`.
6. **Nombres (A-10):**
   - `ORDER_LABELS.en_produccion` dice «En preparación» (`shared/src/domain/order.ts:47`), y `NEXT_ACTION.confirmado` dice «Pasar a producción» (`order/state.ts:10`);
   - el aviso de guardado usa comillas inglesas;
   - «0 de 1 cotizaciones».
7. **Ajustes (A-24):** «× 2.6» lleva debajo «tu ganancia» (`AjustesScreen.tsx:243`), y la spec lo pide así (`product-experience`, «Ajustes explains itself with real data»).
8. **Otros:**
   - el anticipo se comparte como porcentaje (`quote/share.ts:51`);
   - el almacenamiento dice «teléfono, protegido y cifrado» (`platform/store.native.ts:5`);
   - el insumo se dice «$20.00 c/u» en la cotización (`QuoteFlow.tsx:585`) y «$100.00 el paquete de 5» en Catálogo.
9. **Moño:** `GOLD_DRAWINGS.bow` (`OrderKit.tsx:26`) es un lazo de dos curvas con dos colas sueltas. `RibbonStitch` lo traza con un largo fijo de 170. Se usa en `BowRule` (28 px), `RibbonStitch` (36), `GoldRibbon` (51) y `RelationshipBow` (22).

## Medición previa

- La auditoría usó la exportación web de `main` `bb3bf3a` a 360 × 800, con medidas del DOM (cajas, líneas por texto y ancho de la última línea).
- **Reconocimiento del moño:** el modelo local respondió tres veces «¿qué dibujo es?».
  - Con el moño actual: «tijeras», «cubiertos», «tijeras».
  - Con el rediseñado: «flor», «flor», «regalo».
