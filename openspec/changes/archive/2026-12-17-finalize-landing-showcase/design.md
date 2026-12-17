## Context

Pages publica por carga directa y conserva funciones de audio con Range. El prototipo R4 recoge las decisiones de Ignacio. El seguimiento interactivo del prototipo usa datos de demostración y no es un servicio público.

## Goals / Non-Goals

**Goals:** publicar el escaparate aprobado, mantener la continuidad móvil y comprobar carga real. **Non-Goals:** cambios en pagos, cotizaciones, DNS o datos de pedidos.

## Decisions

- El encabezado fijo amplía la selección. Engrane libre con reproductor centrado y un glifo situado junto a cada volumen. La luna animada comienza junto al aviso táctil.
- Redes presenta seis publicaciones y agrega las disponibles en la misma página. Las guías A y B comparten contenido de políticas y medios de pago legibles. A es la opción de entrada.
- Berenice conserva la foto corregida, un recurso de 360 px, respaldo al fallar el recurso responsivo y modelos diferenciados por dispositivo.
- El enlace de folio abre WhatsApp con texto de consulta, porque el servicio de consulta pública sigue en el prototipo. El paquete excluye maquetas y entradas de muestra.

## Risks / Trade-offs

- Los archivos del catálogo viven fuera de Git en parte. La comprobación valida cada tamaño y la carga en Pages. Si faltan rutas o falla audio, se restaura `56da06ca` y se prueba de nuevo la URL pública.