## Context

`QuoteShareScreen.tsx` ya construye la tarjeta del cliente (`styles.card`) con el total dorado como único acento, edita el nombre al guardar como ramo nuevo en el lugar y comprueba en `transitionQuote` (`checkPreview`) que la tarjeta mostrada coincide con la cotización congelada. Falta alinear la jerarquía de acciones con el prototipo A elegido por Ignacio, conservar la huella de «Compartir» mientras se prepara la imagen y cubrir las respuestas (`enviada` y `vencida`) con una confirmación plana en el lugar protegida frente a actualizaciones concurrentes.

## Goals / Non-Goals

- **Goals:**
  - Implementar la variante A en `QuoteShareScreen.tsx` con botón primario en contorno (`>= 48 px`) inmediatamente bajo la tarjeta y lista secundaria con divisores.
  - Conservar la tarjeta compartida íntegra y exenta de costos/referencias internas.
  - Conservar el área del botón principal mientras prepara imagen y activar «Compartir texto» cuando falle la captura.
  - Soportar respuestas (`aceptada`, `rechazada`, `cancelada`) en `enviada` y `vencida` con una sola confirmación en el lugar por vez, más «Hacer otra versión» y «Convertir en pedido» / «Ver pedido».
  - Proteger edición inline y confirmación abierta si la cotización cambia de estado de forma concurrente.
- **Non-Goals:**
  - Cambiar el contenido/importes de la tarjeta, `repository.ts`, `actions.ts` o el protocolo de sincronización.

## Decisions

1. **Botón primario en contorno junto a la tarjeta:** estilizar el botón principal según la variante A (`borderWidth: 1.5, borderColor: color.ink, minHeight: TARGET, borderRadius: radius.lg, backgroundColor: 'transparent'`) ubicado directamente debajo de `styles.card`, mostrando `Compartir` (habilitado al estar lista o deshabilitado en espera conservando exacto alto/ancho) o `Compartir texto` si `prepared` devuelve `{ problem }` (acompañado de una sola línea de error legible).
2. **Lista plana secundaria sin tarjeta adicional:** `Ya la envié`, `Guardar como ramo nuevo` (edición inline sin `Card` envolvente, enfocando al abrir y restaurando el foco al botón al cerrar), `Hacer otra versión`, y en `enviada` / `vencida` las respuestas (`Ya aceptó`, `No le interesó`, `Cancelar cotización`) con panel plano de confirmación única (`confirming`), devolviendo el foco al botón origen al pulsar `No, volver`.
3. **Sincronía con cambios concurrentes:** si `current.status` deja de ser `'borrador'` se limpia `copyName`; si deja de ser `'enviada'` (`waiting`) se limpia `closing`. Al presionar acciones de estado o guardar ramo se conserva `writing` y `checkPreview`.

## Risks / Trade-offs

- **Riesgo de salto táctil o botón inaccesible:** con tarjetas largas o texto grande en `320×560`, mantener el área del botón principal estable evitando reordenamientos durante la carga de imagen evita toques accidentales.
- **Retroceso:** local en `QuoteShareScreen.tsx` sin migraciones ni impacto en datos.
