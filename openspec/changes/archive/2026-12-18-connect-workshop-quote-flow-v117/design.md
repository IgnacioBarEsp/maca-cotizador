## Context

La entrada real ya reconoce el taller. Tras entrar se muestra la navegación anterior. El recorrido v1.17 de Cotizar, presupuesto, opciones, descuento y recuperación solo cuenta con validación en el laboratorio. Para aceptar ese recorrido se necesita la sesión de la aplicación, la fuente de catálogo, la cola y el almacén del taller en web móvil y de escritorio.

## Goals / Non-Goals

Solo el taller habilitado llega a la experiencia v1.17. Al bloquear o cambiar de cuenta no se muestra contenido anterior. Sin coincidencia se conserva el comportamiento previo. Ningún segundo escritor ni datos de ejemplo en la distribución. Una receta del catálogo de sesión o creada desde cero se ajusta, compara, guarda localmente y recupera sin red desde Mis cotizaciones con las mismas opciones y precios. La integración usa la escritura protegida y la sincronización de sesión existentes. Un fallo no descarta la edición. Verificar en web móvil y de escritorio la ruta de entrada, cotización y reapertura con persistencia, además del comportamiento sin activación. Registrar el grado de integración real y cualquier límite con evidencia. Revisar código y diseño. Queda fuera lo siguiente. Activar producción o entregar a MACA, crear una cuenta del taller, usar datos privados, publicar tarjetas o implementar en este cambio Agenda, cobros, fotos y reservas.

## Decisions

El taller de entrada y el de cotización deben coincidir con el configurado. Limitar la vista a una sesión autorizada y activa. Descartar lecturas tardías al cambiar de ámbito. Tomar el catálogo de la sesión y guardar con el escritor existente a través de su control de acceso. Respetar las decisiones P-90 a P-98. Validar en web móvil y de escritorio con datos sintéticos y una instalación separada.

## Risks / Trade-offs

Mostrar información de otro taller, escribir sobre una edición vigente desde dos rutas, perder cambios al refrescar, simular envíos o confundir compilación web con funcionalidad comprobada. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Desactivar el interruptor del recorrido y volver a la navegación anterior sin cambiar el formato de registro. Comprobar con el mismo almacén aislado que al reactivar la versión se recupera el borrador.

Solo para orígenes web nuevos y dedicados, EXPO_PUBLIC_STORAGE_WORKSHOP activa el nombre de base y llave cifrada por taller. Debe coincidir con EXPO_PUBLIC_WORKSHOP_ID. Mantener esta elección estable entre versiones. Sin la marca se conserva la base anterior. No activar en un origen con datos sin plan de traslado verificado. La reversión quita EXPO_PUBLIC_QUOTE_WORKSHOP y mantiene la misma base. No hay transferencia de registros, ni se borran copias. El escritor de propuestas exige cuenta vinculada, ámbito y credencial vigente. La invitada queda fuera de esta ruta.
