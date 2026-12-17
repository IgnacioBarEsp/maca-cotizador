## Context

Ignacio eligió el HTML v1.17. La referencia local A+C′ ubica la descarga después del acceso en Bienvenida y junto a Ayuda al final de Más. Conservar ambos contextos, sin hoja adicional. Revisar [galería](../../../../docs/residencia/ux/11-galeria.md) y [flujo](../../../../docs/residencia/ux/10-flujos.md) antes de implementar.

## Goals / Non-Goals

Misma acción y estado en la app y en el ensayo. No activar pantallas, crear cuentas, incorporar medios privados, publicar ni simular una instalación correcta. #451 y #452 son dependencias ya integradas.

## Decisions

La consulta se inicia al tocar. Bloquear repeticiones hasta terminar y cancelar al desmontar. La salida válida abre la URL del archivo. La respuesta de estado se anuncia en el mismo lugar. Distinguir ausencia de candidato, fallo y petición enviada. Revalidar al reintentar. Reutilizar Plus Jakarta Sans con su licencia. Conservar el área táctil sin alterar la jerarquía ni agregar controles.

## Risks / Trade-offs

Riesgos de pérdida de foco, recorte y aperturas duplicadas. Usar casos sintéticos con espera, desconexión y salida. Comparar las medidas con el HTML y comprobar el nombre y el estado accesibles. Si aparece un destino incorrecto o cambia el arranque, retirar componente y registro y verificar rutas anteriores y pruebas del resolvedor.
