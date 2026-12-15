# E-084 · Lote 4: apartar el pedido (P-52)

Issue [#407](https://github.com/IgnacioBarEsp/maca-cotizador/issues/407), change [`redesign-order-reserve`](../../../openspec/changes/redesign-order-reserve/proposal.md). Variante A de Fable para P4 Apartar (`VEREDICTO-LOTES-3-4.md`, una sola pantalla), con el motivo obligatorio de «Apartar sin anticipo» (veredicto de los lotes 5 y 6).

## Capturas

`product/app/scripts/capturar-apartar-pedido.mjs` en Edge a 360 × 800, con la fixture `quote-editor` (datos ficticios) exportada con `EXPO_PUBLIC_VITRINA=1`: del editor a la tarjeta, «Ya la mandé», «Ya aceptó» y «Apartar pedido». Cuatro estados (sin fecha, con anticipo, con envío y sin anticipo) × Día y Noche × 100 % y 200 %: [16 tomas](../ux/propuestas/lote4/) y su [revisión](../ux/propuestas/lote4/p52-revision.json).

El script revisa cajas fuera de la pantalla, controles de menos de 48, palabras partidas y texto tapado en la barra, el resumen y el pie. Las filas que se deslizan de lado (fechas, anticipo, forma de pago, turnos) se recorren deslizando: sus palabras pasado el borde no cuentan (`brokenWords` con `slides`). Resultado: 16 de 16 en PASS, 0 hallazgos.

Antes de cerrar, la hoja de contacto mostró «Entrega» dos veces (título de sección y etiqueta de los segmentos): quedó solo la etiqueta. Tras la ronda 1 de QA del PR A (M3), el resumen deja su línea dibujada a mano y va en la pieza `Surface` del sistema; recapturado, 16 de 16 sin hallazgos.

Lo que se ve: a 100 % el anticipo con su cifra está arriba del doblez y el pie dice lo que faltará; sin fecha, nada viene elegido y el botón dice por qué está apagado; con envío, el turno pide elegirse y el botón lo dice; sin anticipo, el botón cambia a «Apartar sin anticipo» y pide el motivo. Al 200 % todo se apila sin palabras partidas.

## Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | P-52, variante A de Fable (líder de diseño) en `VEREDICTO-LOTES-3-4.md` con sus cuatro correcciones; registrada en la [galería](../ux/11-galeria.md). |
| Huecos y distancia | La fecha, la hora, la entrega y el anticipo van en ese orden, cada uno con su título pegado; el anticipo queda arriba del doblez. El resumen con «Se anota hoy» cierra la pantalla y el pie repite lo que faltará junto al único botón. |
| Alcance de los patrones | Solo componentes del sistema base: `CardTopBar`, `Chip` como radio en filas que se deslizan, `Segmented`, `SystemField`, `SystemSwitch`, `Notice` (pausa, envío sin turnos, importe de más), `SystemSheet` («Otra fecha…»), `ConfirmSheet` (salir) y `ActionFooter` con la causa del botón apagado. Apartar no escribe colores, radios ni fuentes (contrato de diseño). |
| Símbolos | Lucide del sistema: ‹, calendario en «Otra fecha…» y la palomita de lo elegido. |
| Familia | Serif solo en la cifra del pie; Plus Jakarta Sans de la escala del sistema en lo demás. Pizarra tenue para lo elegido, ocre para lo que faltará y los avisos, salvia para lo que se anota hoy, terracota para «Falta elegir». |

## Pruebas

Sobre la rama `claude/lote4-apartar` (15 de diciembre de 2026):

- vitest de la app: 1752 de 1752 tras la ronda 1 (antes 1714, y 1727 en `4cd8afd0`: n4 de QA); `tsc --noEmit` sin errores; `src/flows` 9 de 9.
- `orderReserveView.test.ts` (6) y `OrderWizard.test.ts` (7, que no corren con la pantalla vieja): fechas rápidas desde el día de la tienda y su cambio de año, «Faltará $520.00» con «Apartar con $520.00», envío que suma, «Quedará pagado» sin saldo negativo, «Apartar sin anticipo» con su motivo y el orden de las causas; lo elegido como radio, una sola salida, el resumen, la pausa y la vista vieja.
- Contrato de diseño: las formas de P-02 y del punto 6 del lote 1 en Apartar se reemplazan por las de P-52, con «sin estilos propios» y su mutación.
- SKIP: teléfono físico y TalkBack (lote de APK); guardar de verdad desde la captura.

## Revisión adversarial

### Ronda 1 (QA PR, `4cd8afd0`): no fusionable, 0 Blocker, 1 Major, 4 Minor y 4 Nit; Fable: no, cuatro defectos visibles

Correcciones, sobre la rama con las puntas nuevas del #404 y del #406:

- **M1 · error al guardar fuera de la vista.** El aviso va justo arriba del pie fijo (`error-apartar`), a la vista del botón, como en P-37.
- **m1 · lo que la pantalla manda a guardar.** `OrderWizard.save.test.ts` (13 pruebas) monta la pantalla con `createRoot`, la maneja tocando chips, campos y el pie, y lee lo que recibe `convertOrder`: el anticipo elegido (sugerido, otro importe, todo), el envío y la zona sumados, el motivo, la forma de pago, el turno que se borra al cambiar la fecha, la fecha pasada rechazada, el doble toque y la salida con confirmación. Las 17 alteraciones de QA la hacen fallar (cada una, de 1 a 4 pruebas).
- **m2 · anticipo de 0 %.** Nada queda elegido y el botón dice «Elige el anticipo para apartar.» hasta que ella elija; con 100 % llega elegido «Todo» y no hay dos chips con la misma cifra (n2). Decisión 3 de `design.md`.
- **m3 · foco tras «Otra fecha…».** `Chip` gana `controlRef` y la hoja devuelve el foco al chip con `SystemSheet.onClosed` (del #404).
- **m4 · fecha escrita.** Elegida lleva la palomita; el calendario solo mientras no lo está. Ya no se corta: las filas se envuelven.
- **Fable 1 · filas que se deslizaban.** Fechas, turnos, zonas, anticipo y forma de pago se envuelven en renglones, como el prototipo y P3.
- **Fable 2 · «Faltará» en otra serif.** En el build actual, CDP (`CSS.getPlatformFontsForNode`) dice que «$244.11» se pinta con Libre Caslon Text, la serif de la casa, la misma pieza (`ActionFooter`, `t.footerFigure`) del #404 y el #406. Las capturas nuevas lo confirman.
- **Fable 3 · «Recoger en tienda» en dos renglones.** El segmento dice «En tienda» y «A domicilio».
- **Fable 4 · barra 9 px.** `CardTopBar` usa `TopBar` del sistema (#406).
- **Fable 5 · dos formatos de hora.** Los turnos dicen «11:30 – 14:30» en 24 horas, como pide el campo «Hora acordada».
- **Menor de Fable.** El ejemplo del motivo dice «Por ejemplo: clienta frecuente» y ya no se corta.
- **n3.** Los textos del segmento y del resumen quedan anotados en `design.md` y P-52. **n4.** El conteo de pruebas, abajo.
- **Capturas nuevas:** `sin-anticipo-motivo` (motivo escrito, botón activo) y, en el editor, `p50-rebajado` (el motivo fuera de mostrador). Apartar: 20 de 20 sin hallazgos en Día y Noche, a 100 % y 200 %; editor: 32 de 32.

### Ronda 2 (QA PR, `d7bf0ad9`): fusionable; pedidos del orquestador antes de fusionar

- **m1 de QA R3 del #404 · foco viejo tras «Seguir editando».** `closeSheet` recordaba su destino aunque no hubiera hoja abierta. `sheetFocusMemory` (con prueba) lo recuerda solo con una hoja abierta, y «Seguir editando» lo olvida.
- **Fable · turnos en 12 horas.** Los turnos dicen «11:30 a. m. – 2:30 p. m.», como Reglas (§2.8, `p7-turnos.html`). La ayuda del campo, «24 horas, por ejemplo 15:30», se queda. Reemplaza el punto 5 de la ronda 1.
- **Fable · «Faltará».** La captura espera `document.fonts.ready` antes de tomarse; con CDP la cifra ya era Libre Caslon Text. Sin cambio de código.
- **m1 · pruebas de lo nuevo.** `OrderWizard.save.test.ts` suma el aviso de error junto al pie, el foco al chip de fecha, la palomita de la fecha escrita, las opciones en renglones, los turnos en 12 h, el 100 % sin preguntar al salir, «En tienda» y el foco a «‹» al cancelar la salida.
- **m5 · recorrido de Edge de apartar.** `test-order-conversion.mjs` ahora recorre P-52 a 360 × 800 y 320 × 560: 1 de 1 PASS, sin errores de consola. Afirma lo guardado (caso usual, envío con turno y zona, sin anticipo con motivo, reintento tras fallo sin duplicar, domicilio que pasa a tienda, medianoche), que ningún grupo de opciones se desliza ni desborda y que al 200 % ninguna palabra se parte. Toques medidos: usual 3, largo 15 (F-06 pasa de 19 contados en el código a 15 medidos; venta en tienda 3 · 8). Ya no prueba lo que P-52 quitó (interruptor de tarjeta, fila «Sugerido», campo de fecha de P-37). Anotados, sin corregir: en la web al 200 % la copia invisible con la que `ActionFooter` mide el pie llega a x 498 y deja deslizar la página de lado (no se lee en voz alta y no pasa en el teléfono); «‹ Cotización» no se ve apagada mientras guarda, aunque no hace nada.
- **n5.** Con 0 % y nada elegido, el botón dice «Apartar».

### Ronda 3 (Fable, tercera vuelta)

- **«Faltará».** La captura mide con CDP (`CSS.getPlatformFontsForNode`) la cifra del pie de P-52 y la del pie de la tarjeta, en Día y en Noche: las dos son Libre Caslon Text Regular (fuente propia), de 22 px y peso 400; cambia solo el color, ocre en «Faltará». Salida en `docs/residencia/ux/propuestas/lote4/p52-fuente-del-pie.json`. Las capturas no cambiaron entre R2 y R3 porque la fuente ya era esa.
- **Noche en P-50 y P-51.** 25 capturas «noche» salieron en Día. El código no se rompió: se capturaron mientras otro recorrido compilaba en paralelo sin `EXPO_PUBLIC_VITRINA` y compartían la caché de Metro. Capturadas otra vez solas: editor 32 de 32 y tarjeta 24 de 24, todas en Noche. Las capturas no deben correr en paralelo con otra compilación.
