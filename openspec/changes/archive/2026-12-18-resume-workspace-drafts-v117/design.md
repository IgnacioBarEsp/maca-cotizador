## Context

El recorrido de Cotizar ya entrega el borrador y el escritor lo recupera en una sesión del taller. Falta conectar «Guardar y salir» y «Mis cotizaciones» para retomar la propuesta con sus dos opciones en el diseño v1.17.

## Goals / Non-Goals

Tras un guardado local confirmado el editor se cierra y la lista ofrece retomar ese mismo borrador. Volver a abrir conserva receta, opción y detalles. Guardar otra vez no crea una fila duplicada. Desde Inicio se llega a la lista, se filtra y se vuelve a Cotizar. El título, las acciones, el buscador, las seis categorías, el resumen del último borrador y los vacíos respetan v1.17 en ambos temas y en pantallas estrechas y anchas. Con red ausente se puede guardar localmente. Una escritura rechazada conserva el trabajo y no comunica éxito. Un cambio de sesión, catálogo o taller invalida resultados tardíos. Cubrir teclado, bloqueo, error y reapertura. Queda fuera lo siguiente. Activación pública, cambiar el protocolo o los permisos del escritor, inventar propuestas, enviar cotizaciones, cargar fotos o clientes, apartar, aceptar o cobrar pedidos. Las filas de estados posteriores llegarán con sus respectivos flujos.

## Decisions

La referencia elegida por Ignacio es el HTML v1.17. Se conservan Cotizar, el panel de búsqueda con seis categorías, las filas y Retomar borrador. Una sola fuente del taller alimenta Inicio y la lista. Las secciones sin registros muestran el vacío de la referencia. La acción Guardar y salir conserva el editor hasta confirmar la escritura local de la versión visible. Una vez guardada se muestra la lista como raíz. El regreso desde Inicio mantiene Volver. El resultado de abrir una fila se invalida al bloquear, abandonar o cambiar de contexto. Toda operación usa el adaptador del taller y un único almacén. La aprobación visual y el contraste se registran antes de implementar.

## Risks / Trade-offs

Confundir guardado local y remoto, confirmar una escritura fallida, mostrar datos de otro taller o cerrar un borrador al recibir un resultado obsoleto. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Retirar el anfitrión y la lista por PR, conservando el lector de borradores y el escritor anterior. Restituir las pantallas aisladas y comprobar que los borradores siguen legibles por el adaptador del mismo taller.
