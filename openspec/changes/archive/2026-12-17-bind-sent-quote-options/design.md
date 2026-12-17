## Context

El análisis empezó en 3380e3d1. La base de implementación 0a9d9915 incorpora la prueba y especificación de #434, sin cambios en quote.ts, order.ts ni en el registro de flujos. El módulo quote.ts congela una receta tras enviar y compara la versión aceptada. order.ts proyecta la receta recibida. #93 cubrió el folio de pedido. El código existente no identifica varias opciones en una misma versión enviada.

## Goals / Non-Goals

Resolver la identidad exacta de taller, propuesta, versión, opción y variante con precio en centavos. Una consulta no altera lo aceptado. Rechazar una versión ajena u obsoleta y una segunda elección contradictoria. Una copia cambia la identidad y no hereda aceptación. Congelar los valores enviados y rechazar identidades inválidas o duplicadas. Reservar un folio por versión en el taller. Reintentar la misma operación sin duplicar. Rechazar colisiones, vincular una sola vez y conservar el historial de anulación sin reutilización. Se excluye lo siguiente. Interfaz, persistencia, emisión real, acceso público, pagos y cambios a escritores o políticas de negocio.

## Decisions

La versión enviada fija una instantánea mínima de identificadores y precios. Las recetas completas y validez siguen bajo quote.ts y ACCEPTED_VERSION. Recuperar la receta por la clave completa será tarea del escritor. Copiar genera claves nuevas antes de enviar y no traslada folio ni aceptación. La consulta es local, no forma parte del comando. La aceptación exacta se puede repetir sin alterar la decisión. Se rechaza una distinta.

Reservar en un registro de un solo taller. La operación se identifica por dispositivo y clave de reintento. La versión y el folio son únicos dentro de ese registro. Vincular a un pedido solo después de la aceptación. La anulación conserva la asociación previa y jamás libera el número. El adaptador futuro debe leer la versión vigente y ejecutar la transición dentro de una transacción con restricción única y control de concurrencia. No hay un segundo escritor aquí.

### Tira objetivo, todavía sin interfaz

1. Cotizar, sobre la receta. Ajustar dos opciones y sus tamaños para formar la propuesta.
2. Compartir, en la revisión. Fijar la versión y reservar una vez si se marca Incluir folio. Un fallo conserva la operación para reintento.
3. Por responder, sobre la propuesta. Consultar A y registrar explícitamente B de la misma versión. Aceptar no cobra ni aparta.
4. Pedido, sobre el registro aceptado. Vincular el folio anterior al pedido una vez. Revertir conserva el número y el vínculo histórico. Los cobros requieren su propia operación reversible.

La tira objetivo se registra en docs/residencia/ux/10-flujos.md junto a F-05 y F-06. Los recorridos medidos siguen en registry.ts. Registrar los pasos nuevos y medir ambos casos antes de activar pantallas.

## Risks / Trade-offs

Aplicar una elección a otro taller, duplicar folios o confundir un contrato en memoria con una garantía transaccional. Revertir el módulo aislado, sus pruebas y su documentación. Comprobar la suite previa sin el módulo. Ningún dato que migrar. No requiere licencias, servicios, dependencias nuevas ni migración. [Evidencia](tasks.md).

### Frontera de entrada

Las transiciones operan sobre los estados inmutables producidos por el propio módulo. La coincidencia por claves y precio sobrevive al transporte como JSON. No hay deserializador de confianza. Un adaptador de almacenamiento deberá validar y reconstruir el estado inmutable y sus listas antes de entregar valores a estas funciones. No se deben compartir con las transiciones objetos mutables del almacenamiento.
