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

- [x] 3.1 `SystemButton`: lleno en serif con radio 4 y etiqueta de 32/38 a × 2, secundario con raya de 1 px, apagado tonal con `offLabel` y sin opacidad (`Button.test.ts`); conserva `controlRef` del lote 4. «+ Pedido» (`Fab`) con radio 4.
- [x] 3.2 Estado E1: círculo que se llena por cuartos, punteado en Cancelado, palabra en tinta 600 (`StateGlyph.tsx`, `Pills.test.ts`).
- [x] 3.3 Dinero 1A: cifra en `figure` y Caslon; «Falta» en ocre y «Pagado» en salvia; «Sin anticipo» en ocre 500 sin caja. También en el pie (palabra en su color) y en su detalle del lote 4 («Ganas» en salvia y la cifra en Caslon); hora de la agenda con cifras en Caslon.
- [x] 3.4 `SaveIndicator` D1: glifo de trazo y texto sin fondo; flecha arriba, nube tachada y triángulo.
- [x] 3.5 Capturas en Edge a 360 × 800, Día, Noche y 200 % (`docs/residencia/ux/propuestas/p53/pr2/`): 0 FAIL; comparación con la ronda 9 en `comparacion-pr2.png`. Vitest de la app 1739/1739 y `tsc` sin errores tras integrar el lote 4.
- [x] 3.6 Regla 7 en el kit (QA #410, m2): lo editable deja el subrayado y queda con el lápiz al final (`EditableValue`, antes `EditableUnderline`; el nombre editable de la receta igual), para que la raya fina solo diga «secundario»; se sustituyen, ligadas a P-53, las regresiones de `designContract.test.ts` del subrayado de lectura, con casos negativos. Al escribir, el campo conserva su línea de 1 px (rol Campo, delta §6). `underline.ts` queda sin uso y se retira. El contorno del kit (`Button variant="outline"`, 29 usos en 17 archivos con main al día) se reparte por papel, como decidió Fable por delegación (ESPECIFICACION §2.7): `filled`, el lleno B3, en la acción principal o única de cada hoja o pantalla; `ruled`, el secundario con raya, en «Anotar pago» y «Volver a leer», que conviven con el lleno del pie, en «Aprobar» con más de una solicitud o con alguien en edición, en «Guardar» de una persona con solicitudes y en «Entrar» de un trabajo guardado de otra cuenta cuando el formulario de la cuenta está a la vista. Las dos variantes se dibujan con `SystemButton`; el apagado es tonal y, en «Confirmar entrega», con su causa debajo. Se sustituyen las pruebas del contorno («contorno en Tu cuenta», P-04, P-05, P-21 y la venta en tienda) y una nueva fija los papeles, con casos negativos. La vista previa ya no dibuja botones (P-51). Los apagados sin causa escrita (entrar o crear cuenta con campos vacíos, guardar la clienta sin nombre, la clave de máxima seguridad, revisar la lista vacía) no llevan una frase nueva, porque no se cambian textos: quedan para Fable. Quedan subrayados propios de pantallas (precios editables de `InsumoScreen`, `PriceCalculator` y `PriceEditor`, y la forma de pago de `StoreSale`) para el lote de cada pantalla.
- [x] 3.7 Las tres pruebas de forma del delta §5 (`system/shapeRules.test.ts`, con casos negativos): ninguna tarjeta, fila ni campo con sombra (el anillo de foco no cuenta); toda cifra de dinero que dibuja el sistema en `figure` y Caslon, en Día y Noche; una cifra dentro de un texto no cambia de familia (solo un importe o las cifras de una hora pasan a Caslon). Con ellas, el precio de la tarifa del chip pasa a Caslon y `figure` (3A y §2.10).
- [x] 3.8 Revisión R1 de QA del #411 (`REVISION-P53-2-R1.md`): M1, la agenda mide el nombre completo de la clienta y, si no cabe, la persona baja al tercer renglón con su modalidad (ESPECIFICACION §2.2; fila de unos 92 px). m1, tope de 32/38 en la etiqueta del lleno a × 2; m2, glifo del guardado de 16 a 24, arriba desde 150 % y sin encogerse; m3, «+ Pedido» con radio 4; m4, pruebas para la hora en Caslon, el punto suelto de la hora, el glifo de estado a × 2, el ocupado y apagado, el relleno del secundario, el glifo del guardado, «Total» y «Falta» del pie y el radio del campo del `Stepper`; m5, tareas 4.4 a 4.8; Nits, vitrina al día. m1 de R2 del #410: el importe de `ListRow` en Caslon y en `figure`. Vitest de la app, `tsc` y vitrina en Edge sin FAIL.

## 4. PR 3 · superficies y profundidad

- [x] 4.1 Papel con luz (5A): `Paper` con degradado `paperTop` → `paperBottom` y grano fijo de 128 px repetido (`assets/brand/papel-grano.png`), en las páginas del editor, la tarjeta y la vitrina. Contrastes de texto sobre los dos extremos en `Paper.test.ts`.
- [x] 4.2 Sombras de lo que flota (5B) con `boxShadow` teñido de tinta: baja con brillo en el botón lleno y el flotante (solo brillo al presionar, 120 ms en la web), media en la barra y el pie, alta en la hoja. Noche sin sombras, con su superficie y filete; sin transición con «Reducir movimiento». `Surface` pasa a 4B (entre filetes) y el apagado de `Stepper` e `IconButton` deja la opacidad por `offLabel`.
- [x] 4.3 Capturas en Edge a 360 × 800 (vitrina 0 FAIL; editor y tarjeta sin hallazgos) y `comparacion-pr3.png`; `expo export --platform android` compila con el grano dentro. Vitest 1748/1748, `tsc` sin errores, `src/flows` 9/9.
- [x] 4.4 Fila entre filetes (4B): `Surface` sin relleno ni radio, filete de 1 px arriba y abajo en `borde-campo`.
- [x] 4.5 Apagado del `Stepper` y del `IconButton` sin opacidad: ícono en `offLabel`.
- [ ] 4.6 3A: nombres de tarifa enteros en Libre Franklin 600 de 13 px; el precio de abajo en Caslon.
- [ ] 4.7 2A: «Completar anticipo» como botón secundario con raya, bajo «Importe» (con su lote si la pantalla aún no usa el kit).
- [ ] 4.8 Rótulos de §2.9 «Fuera de la vitrina»: «No disponible» y «Pendiente» como palabra en tinta 600 sin caja; «No se guardó» con triángulo y texto en terracota 600 (con su lote si la pantalla aún no usa el kit).

## 5. Cierre

- [ ] 5.1 Vitest y tsc de la app, `npx vitest run src/flows`, `npm run project-os:check`.
- [ ] 5.2 Revisión adversarial con sus dos mitades (QA PR y Fable): 0 Blocker y 0 Major.
- [ ] 5.3 `readiness.json` verificado, E-085 y filas de `12-acceptance-coverage.md`.
- [ ] 5.4 Los cuatro puntos de «Fuera de este delta» (§6 del delta), que Fable dejó para el PR del rediseño: el dorado de la regla 5, el `heading` de nombre de fila, el campo con línea o caja y Oscuro en §9. Se resuelven o se pasan a un issue con dueño antes de archivar.
