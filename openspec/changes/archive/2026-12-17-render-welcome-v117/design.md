## Context

Ignacio eligió la pantalla exacta de v1.17. Conservar marca, composición, jerarquía, textos y acciones en los dos tamaños de [F-13](../../../../docs/residencia/ux/10-flujos.md). La comparación se hace con capturas locales sin enviar medios al implementador.

## Goals / Non-Goals

Programar presentación y gestionar eventos. La comprobación de las cuentas, el alta, la navegación tras entrar y el tutorial pertenecen a cambios separados. El interruptor de taller se mantiene inactivo para esta pantalla.

## Decisions

Una columna hasta 800 px, dos después, sin recortar controles al ampliar. La marca y las letras se obtienen de recursos ya presentes con su licencia. Solo el entorno de prueba privado aporta fotografía y adorno. El estado de invitada depende de la política recibida. Las acciones delegan en el anfitrión y la descarga usa el control verificado.

## Risks / Trade-offs

El texto de cuentas locales del HTML describe la simulación. Mostrarlo en laboratorio permite la comparación visual. Antes de activar con cuentas reales se debe confirmar el texto veraz con Ignacio y registrar la diferencia. No inventar textos ni imágenes alternativos para la entrega. Ante diferencia, acción duplicada o filtración, retirar el montaje de laboratorio y sus recursos. Verificar arranque previo, descarga y exportación sin datos de ensayo.
