## 1. Gate y propuesta

- [x] 1.1 `npm run sdd:ready:propose -- --issue 352`: PASS; #352 enriquecida y en el Project.
- [x] 1.2 Variante B elegida por delegación tras la crítica externa: `docs/residencia/ux/propuestas/tutoriales/ronda1.md` y la galería.

## 2. App

- [x] 2.1 `pricingTutorial.ts`: líneas al tocar, al soltar y de Calcular porcentaje; `pricingExamples` con hasta 5 ramos con costo.
- [x] 2.2 `SettingsScreen.tsx` y `PriceEditor.tsx`: la línea y la regla dentro del bloque elegido, región viva `polite`, `reveal` al 200 %, «Entendido».
- [x] 2.3 `PriceCalculator.tsx`: la línea dentro de su resultado mientras el tutorial está activo.
- [x] 2.4 `firstRun.ts` y `useSession.ts`: marca `tutorialPrecios`; espera `firstTip` y conflictos; sin cuenta no se marca.
- [x] 2.5 `HelpScreen.tsx`: «Volver a ver» sin tocar la marca. `clubFlorece.ts`: «faltan N para su d'tallito sorpresa».
- [x] 2.6 Guarda de doble toque: editar, agregar, elegir o «Deshacer» la cancelan; «Deshacer» de descartar la arma.
- [x] 2.7 `10-flujos.md` y `flows/registry.ts` (F-12, F-15).

## 3. Evidencia

- [x] 3.1 Vitest app `--pool=threads` 1282/1282, `src/flows` 9/9 y `tsc --noEmit` sin errores (14 dic).
- [x] 3.2 Edge en verde: `test-tutorial-precios` 3/3 (incluye Calcular porcentaje), `test-settings-routes` 17/17, `test-settings-undo` 64/64 (F-12 = 3 toques), `test-web-pointer-358` 7/7 y `test-mobile-taps` 10/10.
- [x] 3.3 G1 y D11: la prueba leía el fondo del `parentElement` del botón «Seleccionar», que ahora es la línea interna; apunta a la fila (`parentElement.parentElement`). La comprobación de «resaltado que se apaga» ya no pasa en falso.
- [x] 3.4 Fallas previas de main: décima plaza y F-12 eran de la app (guarda de #358 que tiraba toques reales); «Sonidos» era de la prueba (faltaba «Máxima seguridad»).
- [x] 3.5 Mutaciones 3/3 detectadas: sin esperar `firstTip`, replay que marca y sin cuenta que pide deslizar.
- **Sin hacer, cancelada al cerrar (21 dic).** 3.6 TalkBack en el S21: la línea se anuncia sin mover el foco y la regla sigue `adjustable`. Pendiente declarado: requiere el teléfono físico. **Motivo:** La función ya no existe: #416 la quitó de la pantalla.
- **Sin hacer, cancelada al cerrar (21 dic).** 3.7 Revisión adversarial de otro asiento, con sus dos mitades (código y diseño). **Motivo:** Parcial: el commit 726299d7 atiende una revisión de #387 y el PR #380 declara 0 Blocker y 0 Major, pero el de #387 la deja pendiente. No quedó escrito un cierre con 0 Blocker y 0 Major, así que no se da por hecha. La función ya no existe.

## 4. Ronda 2 de P-39 (crítica de Gemini sobre lo construido, `INFORME-GEMINI-380-real.md`)

- [x] 4.1 Blocker: la línea no mete el nombre de la fila; dice «aquí» y «tu primer precio» y, al soltar, el porcentaje real.
- [x] 4.2 Reglas 6 y 7: lápiz al final del nombre que se renombra; «Quitar» es acción de texto sin subrayado.
- [x] 4.3 48 px y 8 px de aire entre «Entendido», la regla y «Quitar»; las cifras de la regla crecen hasta 200 %.
- [x] 4.4 Ayuda: «Volver a ver» sin divisores y «Revisar que todo guarde bien» como acción de texto.
- [x] 4.5 Minors: la fila revelada queda al ras bajo «‹ Ajustes»; foco de la regla con `:focus-visible` en tinta.
- [x] 4.6 Doble clic en «Descartar cambios» no abre Calcular porcentaje (misma ventana de 600 ms que #358).
- [x] 4.7 Evidencia: vitest `--pool=threads` (`src/ui`, `src/flows`, `src/shell`) 744/744 y `tsc` sin errores; Edge
  `test-tutorial-precios` 3/3 (con «Cambiar» y doble clic), `test-settings-routes` 17/17, `test-settings-undo` 64/64,
  `test-web-pointer-358` 7/7 y `test-mobile-taps` 10/10; capturas `ronda2-real-*` a 360 × 800 al 100 y 200 %.
- [x] 4.8 Revisión de #387: la prueba del doble clic hace clic, espera a que la fila suba y hace el segundo clic sobre
  «Calcular porcentaje»; sin la guarda falla (mutación comprobada). Lápiz al final del nombre, escalado hasta 200 %.
- [x] 4.9 `INFORME-GEMINI-387.md`: cifras de Calcular porcentaje dentro del borde de su foco y al 200 %; lápiz en
  Calcular porcentaje; «Entendido» y «Quitar» en tinta (7.35:1); leyenda a la izquierda; línea de Calcular porcentaje
  sin repetir el monto. Vitest 752/752, `tsc` sin errores y las cinco pruebas de Edge en verde.

## Cierre administrativo (21 de diciembre de 2026)

Ningún requisito se sincronizó: #416 rehízo la hoja de precios sin tutorial ni la guarda de 600 ms (`product/app/src/ui/SettingsScreen.tsx`).

La puerta de archivo no pasa y no se cambió ningún `pending` de `readiness.json`: falta evidencia que nunca se tomó.
Se cierra por D-067, con las tareas sin hacer escritas como tales.
