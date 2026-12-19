## Why

Más enumera Preferencias sin destino en web v1.17. La app nativa ya guarda sonido, movimiento y PIN. La web no ofrece apariencia, avisos ni bloqueo con PIN.

## What Changes

- Abrir Preferencias desde Más con P-113 en el flujo F-21.
- Guardar en el dispositivo apariencia, sonido, vibración, movimiento reducido, texto grande y PIN. Aplicar la apariencia, el movimiento reducido y el texto grande a toda la web v1.17 al momento y recuperarlos al recargar.
- Reproducir sonidos con HTMLAudioElement y vibrar con navigator.vibrate cuando el dispositivo lo permite; «Probar entrega» usa el sonido y la vibración de entrega.
- Pedir PIN al abrir o tras 15 minutos, avisar que los datos locales no están cifrados y mantener salida sin PIN. Tras 5 intentos incorrectos esperar 30 s, duplicando la espera en cada tanda hasta 15 min.
- No sincronizar preferencias ni cambiar datos del taller.

## Capabilities

### Modified Capabilities

- `product-experience` · Preferencias del dispositivo en la app web.

## Impact

[#548](https://github.com/IgnacioBarEsp/maca-cotizador/issues/548). La florista elige cómo se ve y suena la app en su dispositivo y puede bloquearla con PIN. Quedan fuera cifrar datos locales, sincronizar preferencias y cambiar el sonido elegido en #116.
