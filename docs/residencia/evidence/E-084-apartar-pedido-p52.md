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

- vitest de la app: 1714 de 1714; `tsc --noEmit` sin errores; `src/flows` 9 de 9.
- `orderReserveView.test.ts` (6) y `OrderWizard.test.ts` (7, que no corren con la pantalla vieja): fechas rápidas desde el día de la tienda y su cambio de año, «Faltará $520.00» con «Apartar con $520.00», envío que suma, «Quedará pagado» sin saldo negativo, «Apartar sin anticipo» con su motivo y el orden de las causas; lo elegido como radio, una sola salida, el resumen, la pausa y la vista vieja.
- Contrato de diseño: las formas de P-02 y del punto 6 del lote 1 en Apartar se reemplazan por las de P-52, con «sin estilos propios» y su mutación.
- SKIP: teléfono físico y TalkBack (lote de APK); guardar de verdad desde la captura.

## Revisión adversarial

Pendiente: QA PR, con sus dos mitades.
