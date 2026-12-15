## Context

La especificación de Fable define tokens, componentes y movimiento; la app ya tiene Reanimated 4.5.1, `react-native-svg` 15 y un candado que obliga a abrir toda ventana con `sheet.tsx`.

## Decisions

- **Carpeta aparte** (`src/ui/system/`): no choca con el lote 1 ni con los contratos de `designContract.test.ts`, que leen solo `src/ui/*.tsx`.
- **Tema por contexto**: `SystemProvider` da paleta, tipografía y «reducido»; por defecto sigue al sistema. El estado de la vitrina (tema, sección, movimiento) viaja en el enlace.
- **Hoja y aviso propios con Reanimated**, sobre el `Modal` de la casa: el candado se respeta y no hay módulos nativos nuevos antes del piloto. El asa se arrastra con `PanResponder`.
- **Serif**: Libre Caslon Text no tiene 600; Fable eligió 400 (cargada). No quedan variantes en el código: aviso en tinta y esqueleto con pulso (un valor compartido). El importe héroe crece hasta 1.3×, como el título de la casa.
- **Vitrina por enlace**: `?vitrina&tema=noche&seccion=hoja&serif=bold&controles=0`, para capturar cada estado sin tocar nada.

## Risks / Trade-offs

- Píldoras informativas de 28 de alto: no son controles; la fila que las lleva mide 48 o más. Veredicto reescrito (§2, §3): el estado va en una sola píldora pizarra (Cancelado en terracota), el dinero es texto con color y solo «Sin anticipo» es píldora; el riel de pasos se sustituye por `StatusRow` («Estado · En camino», abre una hoja); la hoja de cobro abre con el saldo precargado y el botón activo; el campo de importe va sin «MXN»; el moño de la marca (`Bow`, dorado `brand`) es el único dibujo; bordes solo en campos (1) y botón secundario (1.5).
- En la web el campo de una línea desplaza su texto en lugar de envolverlo al 200 % (comportamiento del `<input>`).
