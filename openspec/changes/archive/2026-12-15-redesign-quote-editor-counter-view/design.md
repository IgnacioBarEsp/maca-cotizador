## Context

Variante A de Fable para P4 (`VEREDICTO-LOTES-3-4.md`), prototipo `p4-editor-cotizacion.html` con `?estado=mediano|con-temporada|mostrador`. El editor es la primera pantalla montada sobre el sistema base; el flujo F-02 de `10-flujos.md` no cambia de pasos, solo de lugar de algunas acciones.

## Decisions

1. **Día fijo hasta el lote 7.** Una sola pantalla en Noche entre pantallas en Día se vería como un error (orquestador, 15 dic). El editor queda en Día con `qaScheme`; ya está hecho solo con tokens, y `?tema=noche` lo pinta en Noche solo en desarrollo o en una exportación de QA (`EXPO_PUBLIC_VITRINA=1`), para capturar la especificación. El lote 7 cambia `EDITOR_SCHEME` cuando monte `SystemProvider` arriba.
2. **Sin estilos propios.** Fable va a rediseñar el aspecto de píldoras, fondos de color y botones del sistema base. El editor no escribe colores, radios ni fuentes: usa `Chip`, `SystemButton`, `Notice`, `Segmented`, `Stepper`, `AmountField`, `ActionFooter`, `ListRow`, `SystemSheet` y los tokens. Lo que faltaba se pidió como prop del componente (`Chip.detail`, `Chip.role`, `Chip.icon`, `SystemButton.controlRef`) o como componente del sistema (`Notice`, `SystemSwitch`). `designContract.test.ts` falla si el editor vuelve a escribir un valor a mano.
3. **«Cambiar» al tocar el nombre.** El prototipo no muestra «Cambiar»; el nombre de cada renglón es el control (su nombre hablado empieza por «Cambiar …») y abre la hoja con las alternativas del ramo primero.
4. **El − desde un paso quita la flor**, con «Deshacer» de 5 s en el aviso del sistema; la última línea se detiene en un paso (la receta no queda vacía). Sustituye a «Quitar» aparte.
5. **Tarifas como radios.** El prototipo usa `aria-pressed`; aquí son `radio` dentro de `radiogroup` «Precios de tu regla», porque se elige una sola. El nombre real sale de `roundedPercentOfFactor` (#402).
6. **«Mostrador» es un interruptor con nombre escrito** («Mostrador» / «Mostrador activo») y ojo; la banda dice qué se oculta y trae «Mostrar». En mostrador el pie dice el anticipo para apartar.
7. **Pérdida sin signo menos:** «pierdes $X» en terracota, para que no se lea como un guion.
8. **Web y lector.** react-native-web 0.21 ignora `accessibilityState`; `Chip`, `Segmented` y `SystemSwitch` pasan también `aria-checked`/`aria-selected`. En Android se leen los dos.
9. **Fila de receta compacta**, como el prototipo: − y + de 48 pegados (4) a una cifra de 48 que crece con lo escrito y con el texto; al 200 % la fila se apila.

## Deviations from the prototype

Título «Ajustar la cotización» (prototipo «Ajustar cotización»: se conserva el de F-02 y el registro); hoja «Nombre y clienta» con el buscador del sistema y «Venta en tienda»; motivo en chips; descarte en hoja del sistema; la receta larga ya no se pliega. Todas anotadas en P-50.
