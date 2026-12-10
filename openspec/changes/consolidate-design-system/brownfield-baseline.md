# Línea base: reglas de diseño al 9 de diciembre de 2026

Fuente: el diagnóstico verificado de #216 y el commit `bc42bff`, anterior a este change.

| Capa | Antes |
|---|---|
| «Design gate» de las instrucciones | 23 líneas con su título y 6 pasos, con la prueba en frío y 12 elementos |
| Regla por ruta `ui-design` | 5 instrucciones |
| `GATE` del hook | 10 líneas, con la orden completa de `design:cold-open` |
| Hook `Stop` | Bloqueaba el turno si un prototipo no tenía prueba en frío |
| `07-contrato-visual.md` | 128 líneas, fuente activa: tarjetas de papel y panel `softGold` |
| `08-protocolo-de-diseno.md` | 167 líneas |
| `09-aprendizajes-121.md` | 122 líneas, fuente activa |
| Reglas privadas R1 a R28 | 250 líneas en la carpeta privada de la calibración |
| Gate de archivo | Changes `ui`: filas «Prueba en frío» y «Primer vistazo» |
| `designContract.test.ts` | Prohíbe `Card`, `AmountPanel` y `color.softGold` en pantallas que la spec todavía exigía con panel |

## Derivas registradas

1. **El lápiz.** La decisión 3 del issue dejaba solo el subrayado como regla global. El PR #213 (#208) se fusionó antes con subrayado y lápiz en toda la app, en su spec y en su código. 08 sigue lo que está vigente; cambiarlo sería un change visible aparte.
2. **El moño.** El borrador del issue decía «nunca como divisor». #208 lo puso bajo los títulos de Ajustes, Ayuda, Preferencias y Reglas, al cerrar la cinta de un pedido convertido y junto a «Clienta de casa». La fila «Moño» de 08 nombra esos lugares.
3. **Los límites de 12 elementos.** Siguen en requisitos de pantallas concretas (`product-experience` y `product-orders`), vigilados por `designContract.test.ts`. 08 no fija un conteo global, así que no se contradicen.
4. **`REGLAS.md` de la calibración.** Ya existía en la carpeta privada del checkout principal, copiada por #217. Recibió el aviso allí; la copia sin aviso quedó como `REGLAS.md.desde-modest-elbakyan`.
