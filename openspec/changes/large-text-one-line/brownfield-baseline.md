# Línea base: texto al 200 % sin palabras partidas (#190)

Corte de partida: `2d880fa` (`main`, tras fusionar #120 en el PR #200). Pre-propose con 13/13 PASS en #190.

## Estado previo en el código

1. **Barra inferior (`product/app/src/ui/kit.tsx`, `BottomNav`):** la etiqueta mide 11 px y no tiene tope de escala. Con el texto al 200 % en 320 px, «Catálogo» y «Clientes» se parten en dos líneas (#190, emulador Android 15).
2. **Inicio de Cotizar (`HomeScreen.tsx`):** cada modo pone la foto (64 o 48 px) junto al título en una fila. «Por presupuesto» se parte en sílabas.
3. **Vista previa (`QuoteShareScreen.tsx`):** el total pone «Total» y la vigencia (`flexBasis: 140`) junto al precio (`type.bigPrice`, 32 px). «TOTAL» y la vigencia se parten.
4. **Catálogo (`CatalogScreen.tsx`):** el título crece al 200 % (56 px) y se parte junto al «+» en 320 px. La cuadrícula queda en el 36 % del alto (WARN de E-034). La pantalla mide la escala web con su propia sonda.
5. **Conversión a pedido (`OrderWizard.tsx`):** ya apila etiqueta y valor con `fontScale ≥ 1.5` (`LARGE_TEXT`, #166).
6. **Web:** solo el texto en `rem` (`scalableSize`) sigue el tamaño de texto del navegador. Los textos de la barra, de los modos y del total usaban `px`.

## Medición previa (Edge, fuentes de la marca)

- «$520.00» a 64 px mide 244 px. La caja dorada en 320 px deja 222 px, así que apilar no basta para el precio.
- «Catálogo» a 56 px mide 235 px y le quedan 224 px junto al «+». A 42 px (1.5×) mide 177 px.
- «presupuesto» a 44 px mide 255 px. Cabe en los 280 px del ancho completo, pero no junto a foto y chevron.
- «Catálogo» en la barra, a 13.2 px (1.2×), mide 60 px. Cabe en una celda de 64 px.
