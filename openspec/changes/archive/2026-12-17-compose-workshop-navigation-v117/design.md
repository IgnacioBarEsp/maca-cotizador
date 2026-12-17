## Context

Solo está elegido el HTML v1.17. Cambiar nombres no recupera la composición, la marca ni la selección arrastrable. Registrar P-90 antes de implementar.

## Goals / Non-Goals

Mostrar cuatro destinos con icono y texto en el orden elegido, una sola selección y la composición móvil o de escritorio que corresponda. La marca abre Cotizar. Mantener accesos a cuenta y avisos, con información limitada a la sesión actual. Entregar una única petición por activación. El arrastre cancelado no navega. Respetar movimiento reducido, foco visible y texto ampliado. Componer Más con el fondo y las barras, sin cubrir sus acciones ni sustituir la navegación de producto con destinos de laboratorio.

Quedan fuera de alcance activar la nueva navegación en producción antes de completar los destinos, rediseñar los módulos, exponer recursos del HTML privado o crear datos.

## Decisions

Una navegación controlada recibe la sección actual y las acciones del anfitrión. La marca de selección indica la página activa. El arrastre comprueba desplazamiento, dirección, destino y cancelación. Entregar la petición al anfitrión, que puede impedir un cambio por trabajo pendiente. Aislar los datos del ensayo y mantener una sola fuente del estado compartido.

## Risks / Trade-offs

Ocultar acciones al ampliar, duplicar navegación al arrastrar, confundir la selección con permisos o cruzar estados entre sesiones. Verificar a 320 y 360 píxeles, en escritorio, con teclado, movimiento reducido y texto ampliado. Evitar desplazar o cubrir la última acción de Más.

## Migration Plan

Retirar en PR la navegación aislada y sus pruebas sin cambiar la selección distribuida. Acción doble, recorte, estado de otra sesión o pérdida de acceso. Comprobar la compilación sin ensayo y el funcionamiento independiente de Más.
