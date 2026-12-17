## Context

Ignacio eligió el HTML v1.17 como única referencia. La presentación previa repartía estas acciones entre las pestañas, Hoy y Ajustes. Una corrección de rótulo no recupera el menú ni su orden.

## Goals / Non-Goals

Recuperar el cuerpo y las acciones de Más, incluida la solicitud de descarga. No mostrar un destino sin permiso ni simular una concesión de privilegios. La integración del navegador global y cada destino quedan separados.

## Decisions

La vista recibe el rol, el número de solicitudes, la disponibilidad de Papelera, el nombre público de la cuenta y la acción de abrir un destino. Usar claves de ruta explícitas, no inferir permisos del texto. Reutilizar AndroidDownload y la decoración de la entrada privada. Contrastar con el original y comprobar las acciones mediante un anfitrión de pruebas sin escrituras.

## Risks / Trade-offs

Una fila de administración puede revelar el número de solicitudes a una cuenta sin permiso. Comprobar su ausencia incluso con un contador positivo y probar la recuperación del acceso. Permitir reflujo sin cortar ayudas ni solapar controles a escala doble.

## Migration Plan

Retirar el componente de laboratorio y su prueba mediante PR sin alterar la entrada ni los datos. Exposición de solicitudes, pantalla distinta a la elegida o acción errónea. Comprobar que las pestañas y el acceso actuales permanecen operativos y que el paquete de producto no monta la vista de ensayo.
