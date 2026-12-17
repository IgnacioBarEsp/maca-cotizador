## Context

Ignacio seleccionó Por presupuesto v1.17. La vista actual de #48 responde a un orden distinto. Registrar P-92 antes del código.

## Goals / Non-Goals

El importe positivo o un atajo actualiza las opciones y los mensajes. Cero, fracciones inválidas y sesión nueva no reutilizan una oferta anterior. Cada opción indica la referencia, el mínimo, la última venta o su ausencia, y la sugerencia o el faltante. La elección conserva taller, modelo, tamaño, monto y precio inicial. Armar desde cero no inventa un ramo. El recorrido refleja el HTML aprobado en ambos temas, con teclado y al ampliar. La prueba queda aislada del canal distribuido.

Fuera del encargo quedan estas operaciones. Modificar la cotización distribuida, escribir, compartir, migrar datos, cambiar la política de precios, activar publicación o introducir una segunda selección visual.

## Decisions

Capturar el importe como texto local para permitir edición intermedia. Transformar a centavos exactos y consultar el dominio solo con un importe válido. La alternativa sin modelo y la que elige un tamaño se distinguen por acción explícita. La referencia normal se mantiene al abrir una opción que no cabe. Conservar las imágenes bajo control del taller y reiniciar todo al cambiar de sesión.

## Risks / Trade-offs

Heredar importes entre cuentas, tratar faltante como precio, abrir el tamaño equivocado o recortar las cifras al ampliar. Contrastar cifras completas, teclado, desplazamiento, navegación, cambios de tema y mensajes con inventario sintético. El marco actual sigue disponible.

## Migration Plan

Retirar la vista y el ensayo del panel en PR. Importe o identidad incorrectos, pérdida de acceso o divergencia de diseño. Repetir los controles de #476 y #478 sin la nueva vista.
