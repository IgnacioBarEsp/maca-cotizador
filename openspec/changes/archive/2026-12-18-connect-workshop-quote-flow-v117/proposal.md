## Why

La entrada real ya reconoce el taller. Tras entrar se muestra la navegación anterior. El recorrido v1.17 de Cotizar, presupuesto, opciones, descuento y recuperación solo cuenta con validación en el laboratorio. Para aceptar ese recorrido se necesita la sesión de la aplicación, la fuente de catálogo, la cola y el almacén del taller en web móvil y de escritorio.

## What Changes

- Conectar de una vez la entrada del taller, Cotizar, el filtro por flor, presupuesto, receta, precios, promoción cuando haya fuente compatible, dos opciones, guardar y retomar con el catálogo y la sesión de la aplicación. Usar la variante elegida P-90 a P-98, sin crear diseños alternativos. Mantener la activación restringida al identificador configurado. Ningún dato de ensayo en la aplicación distribuida.
- Priorizar un recorrido web de extremo a extremo en WebKit móvil y Edge de escritorio con datos sintéticos de un almacén de pruebas, incluidos cierre, reapertura, fallo y bloqueo. Sin crear cuentas ni utilizar producción. Documentar con precisión los puntos de salida pendientes.

## Capabilities

### Modified Capabilities

- `product-experience` · Cotizar desde el taller en web móvil y de escritorio.

## Impact

[#520](https://github.com/IgnacioBarEsp/maca-cotizador/issues/520). Integración local en React Native. La ruta habitual permanece en talleres sin activación. Sin migración de esquema ni cambios de servidor. Activar producción o entregar a MACA, crear una cuenta del taller, usar datos privados, publicar tarjetas o implementar en este cambio Agenda, cobros, fotos y reservas.
