## 1. Gate y propuesta

- [x] 1.1 `npm run sdd:ready:propose -- --issue 409`: PASS 13 · FAIL 0 (15 dic), tras enriquecer #409 y sumarlo al Project (En progreso).
- [x] 1.2 Regla 0 de 08: no se arregla con un dato; la estructura la eligió Ignacio (R8) y Fable por delegación (ronda 9). P-53 en `docs/residencia/ux/11-galeria.md`.

## 2. PR 1 · tokens, fuente y 08

- [x] 2.1 `@expo-google-fonts/libre-franklin` 0.4.2 exacto; Plus Jakarta Sans retirada; WOFF2 latinos y `OFL-LibreFranklin.txt` en `assets/fonts/web/`.
- [x] 2.2 `theme.ts` y `fontSources*.ts` en Libre Franklin 400, 500 y 600; los fixtures de `scripts/` también.
- [x] 2.3 `tokens.ts`: `tonal`, `offLabel`, `figure`, `rule`; tipos `button`, `action`, `state`, `rowFigure`; etiquetas en 500; radios de control 4. Pruebas de forma ligadas a P-53 en `tokens.test.ts` y en las de chips, campo, buscador, botón de ícono y selector.
- [x] 2.4 Delta de 08 (`08-DELTA-SIN-SLOP.md` §1) y fila P-53 de la galería 11.
- [x] 2.5 Capturas de la vitrina en Edge a 360 × 800, Día, Noche y 200 % (`docs/residencia/ux/propuestas/p53/pr1/`): 0 palabras partidas, 0 cajas fuera de la pantalla, zonas táctiles de 48; comparación con P3 de la R8 en `comparacion-pr1.png`.
- [x] 2.6 Vitest app 1643/1643, `tsc --noEmit` sin errores y las pruebas de `scripts/` 25/25.
- [x] 2.7 Revisión R1 de QA (#410, m1 y Nits): `t.money` lleva la Caslon tabular (cifra sola, en columna o en vivo) y sale de las cifras dentro de un texto y del chip de tarifa (3A); la hora de la agenda de `OrdersScreen` en Caslon; `tabularFigures.test.ts` ve `t.money` tapado por otro estilo y `tabular-nums` en la sans. Integrado con main (#404 y #406): `Stepper` con radio de control 4 en el paso y el campo. Vitrina con radio «control 4» y los tipos nuevos; segmento en 500; el recorrido de QA comprueba Franklin 500. Vitest 1737/1737, `tsc` sin errores, `scripts/` 25/25.
- [x] 2.8 Revisión R2 de QA (#410, M1): `t.money` sale de las cinco frases que pasaba enteras a Caslon (anticipo, «Te cuesta · ganas», presupuesto, nota del precio a mano y detalle del pie). Cada importe va en su propio `<Text>` (`system/AmountText.tsx`: `Amount`, `AmountText`), en Caslon y `figure`; la frase conserva su letra, y «ganas», «pierdes» y «te pasas» su color (§2.10). `tabularFigures.test.ts` ve `t.money` en un `<Text>` con texto propio, con casos negativos.

## 3. PR 2 · componentes

- [ ] 3.1 `SystemButton`: lleno en serif con radio 4, secundario con raya de 1 px, apagado tonal con `offLabel` y sin opacidad.
- [ ] 3.2 Estado E1: círculo que se llena por cuartos, punteado en Cancelado, palabra en tinta 600.
- [ ] 3.3 Dinero 1A: cifra en `figure` y Caslon; «Falta» en ocre y «Pagado» en salvia; «Sin anticipo» en ocre 500 sin caja.
- [ ] 3.4 `SaveIndicator` D1: glifo de trazo y texto sin fondo; flecha arriba, nube tachada y triángulo.
- [ ] 3.5 Capturas y comparación con el prototipo.
- [ ] 3.6 Regla 7 en el kit (QA #410, m2): lo editable deja el subrayado y queda con el lápiz al final, para que la raya fina solo diga «secundario»; se sustituyen, ligadas a P-53, las regresiones de `designContract.test.ts` que exigen el subrayado de edición y el contorno de «Tu cuenta» y de la vista previa.
- [ ] 3.7 Las tres pruebas de forma del delta §5: ninguna tarjeta, fila ni campo con sombra; toda cifra de dinero en `figure`; una cifra dentro de un texto no cambia de familia.

## 4. PR 3 · superficies y profundidad

- [ ] 4.1 Papel con luz (5A): degradado y grano fijo.
- [ ] 4.2 Sombras de lo que flota (5B), Noche con filete, sin animar con movimiento reducido.
- [ ] 4.3 Capturas y comparación con el prototipo; Android exportado.

## 5. Cierre

- [ ] 5.1 Vitest y tsc de la app, `npx vitest run src/flows`, `npm run project-os:check`.
- [ ] 5.2 Revisión adversarial con sus dos mitades (QA PR y Fable): 0 Blocker y 0 Major.
- [ ] 5.3 `readiness.json` verificado, E-085 y filas de `12-acceptance-coverage.md`.
- [ ] 5.4 Los cuatro puntos de «Fuera de este delta» (§6 del delta), que Fable dejó para el PR del rediseño: el dorado de la regla 5, el `heading` de nombre de fila, el campo con línea o caja y Oscuro en §9. Se resuelven o se pasan a un issue con dueño antes de archivar.
