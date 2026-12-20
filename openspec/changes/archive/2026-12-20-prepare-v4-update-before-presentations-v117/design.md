## Context

El cliente que hoy vive en producción no tiene Actualizar. La app de main sí tiene la entrada verificada en E-594.

## Goals / Non-Goals

Preparar la recuperación con el protocolo existente. Mantener el estado local y las compras legadas. Fuera de alcance abrir el nuevo escritor, cambiar la versión Android y crear entornos.

## Decisions

D-063 activa la pausa en la app y el Worker al construir la publicación. La API mantiene la versión 4 y rechaza temporalmente los cambios de listas y claves por presentación mientras deja pasar las escrituras legadas. Un error temporal mantiene lo pendiente y da oportunidad a las demás operaciones. Reutilizar el estilo de P-106, P-107 y P-110. Los controles de escritura en pausa conservan sus nombres y no afirman que se guardó contenido. La edición legada permanece disponible.

## Risks / Trade-offs

Escritura prematura, cambios legados que se interrumpen y cola descartada. Ensayar ambos lectores con un taller ficticio y preservar el destino publicado anterior.

## Migration Plan

Publicar fase previa desde main después de verificar y cerrar el cambio. Si falla, D-063 restaura la versión anterior con el mismo transporte y sin formato nuevo escrito. #615 prepara el lector 5 y activa el escritor después de verificar el regreso.

El PR deja lista la fase previa. La publicación y la verificación en el entorno activo se registran en #621 después de la fusión. El issue permanece abierto hasta que el despliegue y sus sondas pasan.
