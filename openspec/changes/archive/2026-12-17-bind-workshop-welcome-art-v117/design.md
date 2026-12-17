## Context

Ajuste del mismo encuadre de P-85 y P-86 en la entrada P-87 elegida por Ignacio. Sin pasos nuevos. Las imágenes decorativas conservan la escala de la referencia. Las acciones y la identificación de la marca se mantienen si falla la imagen.

## Goals / Non-Goals

Conectar foto y adorno de Bienvenida en compilaciones privadas de la instalación elegida. Verificar las dos huellas exactas antes de su uso sin subir los medios ni sus rutas al repositorio. Quedan excluidas la distribución, la landing y las cuentas reales.

## Decisions

Vincular los dos archivos por huellas exactas en la compilación privada. Separar las transformaciones con el selector público de taller, sin exponer la carpeta local. Fijar las fuentes en el paquete para que funcionen sin red. Renderizar el adorno con la biblioteca vectorial existente en Android. Omitir ambas imágenes en los formularios móviles y al ampliar el texto al doble en teléfono.

## Risks / Trade-offs

Un paquete que contiene los recursos debe permanecer privado. La contraseña de sesión no protege archivos incluidos en un programa distribuido. Limitar al ensayo autorizado. Comprobar el límite del precache y los errores antes de cualquier publicación.

## Migration Plan

Retirar el selector y la carpeta de medios y reconstruir el paquete de la misma instalación con limpieza. Desvío de encuadre, acceso afectado o medios en otra instalación. Comprobar ausencia de ambos recursos en la salida y repetir la entrada de invitada y restringida.
