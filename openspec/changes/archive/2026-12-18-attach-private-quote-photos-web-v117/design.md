## Context

El HTML v1.17 permite adjuntar, cambiar y quitar la foto de cada opción. La aplicación ya presenta el panel y distingue referencia privada de imagen de catálogo. El recorrido web de la cuenta vinculada requiere selección real, vista previa, deshacer, persistencia y recuperación con el mismo propietario.

## Goals / Non-Goals

En cada opción se puede adjuntar, sustituir y quitar una imagen de trabajo. Cancelar o fallar deja la versión anterior y la edición intactas. Deshacer recupera la imagen retirada. Una cotización de dos opciones se guarda y se reabre en la aplicación aislada con la referencia correcta en cada opción y los mismos precios. El bloqueo y el cambio de sesión invalidan lecturas o selecciones en curso. Sin imágenes de ejemplo en el producto, sin descarga externa al mostrar una referencia, sin inclusión automática en mensajes. Conservar el rechazo de contenido inválido, el cifrado, la limpieza y la cola del taller. Queda fuera lo siguiente. Activar producción, distribuir datos reales, publicar la imagen como tarjeta, cambiar las reglas de cobro o abordar el selector nativo.

## Decisions

Reutilizar el panel del editor v1.17. Vincular cada lectura a la sesión, la cotización y la opción. No cargar direcciones remotas no confiables. Respetar el cifrado local, retención e índice de referencias existentes. Mantener la anterior hasta aceptar un reemplazo y hacer reversible la retirada.

## Risks / Trade-offs

Revelar fotos privadas, adjuntar a la opción incorrecta, perder un cambio sin deshacer o dejar imágenes sin dueño al cancelar. Controlar tamaño y consumo de memoria. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Desactivar el recorrido web, mantener el lector compatible, el almacén por taller y las operaciones pendientes. Reabrir el borrador desde el mismo origen y comprobar la imagen por opción en un entorno aislado.
