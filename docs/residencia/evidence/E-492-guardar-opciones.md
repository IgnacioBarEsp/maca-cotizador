# Recuperar las dos opciones · #492

17 de diciembre de 2026 · [#492](https://github.com/IgnacioBarEsp/maca-cotizador/issues/492) · [Opciones de cotización](E-488-dos-opciones.md) · [Editor](E-490-editor-catalogo.md).

## Contrato privado

El [codificador](../../../product/shared/src/domain/quote-draft117.ts) toma una propuesta completa con una o dos recetas listas para revisión. Solo admite datos de la lista de campos de la versión 1. La opción elegida y la receta de cada opción conservan sus identidades propias. El texto se compara con su representación canónica al restaurar para evitar aceptar claves repetidas o importes modificados. La comprobación de formato no autentica al usuario. El anfitrión debe verificar los permisos de taller, suministrar la identidad de la propuesta y de la sesión nueva y comprobar el texto parcial del editor antes de guardar.

El resultado sigue siendo privado. Puede contener notas y descripciones, y una clave de foto de 32 caracteres hexadecimales no concede permiso de descarga. No se envían imágenes ni se conserva la sesión. Quedan fuera la escritura, la sincronización y la activación. La conexión posterior tendrá que comprobar los 32 KiB del registro completo, la retención y el acceso por taller.

## Verificación

- Al reconstruir las dos opciones se conservaron el orden, la activa, los identificadores de línea, los tamaños, el presupuesto, la pertenencia de cada precio y las referencias privadas de foto.
- La sesión nueva sustituyó a la anterior, se reiniciaron las revisiones y se rechazó otro taller o propuesta sin recuperar la posibilidad anterior de deshacer.
- Un importe alterado en la opción inactiva, una versión desconocida, una identidad duplicada o una propiedad ajena hicieron fallar el conjunto sin modificar el original.
- Se aceptó el ejemplo multibyte dentro de 16 KiB y se rechazó en ambos sentidos el que superaba el límite en bytes aunque su longitud en JavaScript parecía caber.

## Correcciones

Fallaron tres de las catorce primeras pruebas. La opción inactiva recibía el identificador de la activa y se exigía que las revisiones de receta y propuesta fueran iguales. Se separaron esas identidades y se comprobó que Deshacer sigue siendo local a la edición.

La revisión independiente detectó dos problemas graves. Se validan ahora la cantidad de reglas y los multiplicadores de las promociones, y se reutiliza la comprobación de líneas del [diccionario](../../../product/shared/src/domain/dictionary.ts) para metadatos, colores, presentaciones y unidades. La única modificación del diccionario exporta esa función. Se admiten cantidades válidas con ceros iniciales, se rechazan listas con propiedades extra y se aplican los mismos límites UTF-16 a los textos. Se verificaron con una regla elegida y otra automática en una propuesta con presupuesto. La segunda revisión confirmó las correcciones graves. Se añadió la verificación menor solicitada sobre recuperación de líneas. Tras restaurar, no se puede recuperar una línea retirada aunque en la edición original todavía se pueda deshacer.

## Alcance y regresión

El codificador respeta las comprobaciones del dominio de precio durante esta prueba. [#494](https://github.com/IgnacioBarEsp/maca-cotizador/issues/494) resuelve la discrepancia de motivo opcional antes de activar la ruta. El límite de 16 KiB puede alcanzarse antes del máximo de líneas si los textos son largos. El borrador debe permanecer editable ante ese rechazo.

PASS en 17 casos directos, 529 pruebas de dominio, 2055 de aplicación y 63 de scripts. Tipos conformes en dominio y aplicación. Preparación 13/13, constructor 62/62, Project OS conforme dos veces y OpenSpec estricto 43/43 antes de archivar. Doctor 14 PASS, 2 WARN por árbol en edición y deuda de GitHub, 13 SKIP. Git normaliza finales de línea. Reversión retirando el codificador, las pruebas y la exportación de la función de líneas mediante PR. No hay datos persistidos que migrar.
