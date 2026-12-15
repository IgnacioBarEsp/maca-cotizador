# Brownfield baseline

- `product/app/src/ui/QuoteFlow.tsx` en `main` (`320b2777`): el editor con el kit viejo (P-37 A, P-03): `BackBar`, `Title`, `FinalPrice` con subrayado serif, `PriceChoices` con el nombre guardado de la tarifa (#402 ya corrige el porcentaje), receta plegada en recetas largas con `RecipeRow`, «Quitar» aparte, `ClientPicker` en línea y «Ver la cotización para enviar» en contorno a lo ancho. No hay vista de mostrador.
- `product/app/src/ui/system/` (lote 2, #401): tokens de Día y Noche y componentes; ninguna pantalla los usa todavía. `SystemProvider` se monta por pantalla; Noche se enciende para toda la app en el lote 7.
- Lote 1 (#402) en `main`: `roundedPercentOfFactor`, temporada condicional (V6), formato al salir del campo (E2) y `saveStatus.ts`.
- react-native-web 0.21 no lee `accessibilityState` (solo `aria-*`): los radios y el interruptor del sistema no decían en la web si estaban marcados; el doble de pruebas sí lo traducía.
- Lote 4 en otra rama: PR B (tarjeta, P-51) y PR C (apartar, P-52) vienen después y no tocan estos archivos.
