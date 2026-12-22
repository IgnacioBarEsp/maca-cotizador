## Context

P-134 es el canon de la web del taller. La corrección #677 continúa los recorridos de #674 y mantiene las reglas de producto que ya protegen folios, cobros y datos. Las láminas, el HTML de referencia y los datos de laboratorio se revisan fuera del repositorio.

## Goals / Non-Goals

- Completar la paridad visual y funcional del taller web por grupos.
- Mantener un marco único, el acceso por teclado y los estados de error, espera y recuperación.
- Conservar el comportamiento existente del APK y la lectura de cotizaciones históricas.
- La publicación, las purgas y las compras son ajenas a esta integración.

## Decisions

- Vistas web específicas sobre los controladores y validadores del taller. El marco tiene una sola instancia y el editor conserva puntos de entrada e identidades de opción, receta, foto y talla. Los estilos se acotan a su pantalla o al marco común. La comparación detecta diferencias que una prueba funcional sola deja pasar.
- Se conserva el proveedor de despliegue y sincronización. Se usan recursos existentes o con origen y licencia comprobados. La integración no habilita servicios ni planes.
- El descuento se conserva por opción en metadata lateral. Un borrador cobrable mantiene la proyección fija que ya leen los clientes anteriores. El protocolo valida revisión, catálogo, ámbito y correspondencia de la metadata con la proyección. El guardado confirma ambos registros en la misma operación del taller.
- El pendiente de revisión carece de importe cobrable. Conserva la receta, la base y el descuento. La validación de preparar una tarjeta o un pedido rechaza ese estado. La ruta de corrección permanece disponible en el editor.
- Las revisiones se realizan en teléfono y computadora, de día y de noche, con los mismos casos sintéticos y sus estados abiertos. El origen y el motivo de cada diferencia quedan trazados. El código de la pantalla se acompaña de pruebas focales y el grupo se revisa con la batería completa, sin recortar dinero, permisos ni datos.

## Risks / Trade-offs

- Un cliente anterior puede guardar sin metadata. La validación de proyección evita reutilizar contexto obsoleto. Se verifica lectura con el cliente anterior y se documentan las operaciones que el cliente ya instalado no entiende.
- Si el catálogo cambia, las enviadas conservan la versión congelada. Se prueban tanto la vista como el rechazo del Worker.
- Los datos de ejemplo de la referencia pueden diferir del catálogo conectado. Los importes y permisos en el comparador deben proceder de registros reales del laboratorio.
- El contenido privado queda fuera de Git. Solo se adjuntan evidencias públicas sin datos o recursos privados tras revisión.

## Migration Plan

Los borradores con descuento antiguo siguen teniendo su precio previo hasta que la florista quite el descuento. La metadata de un borrador nuevo se valida y guarda con su proyección, y las operaciones viejas mantienen su forma. El rollback conserva los registros históricos y no purga las filas laterales. Primero se valida lectura, agenda y pagos tras revertir.

## Open Questions

Las dudas de diseño y flujos se resuelven en el buzón autorizado. El resultado de pruebas y aprobaciones se registra por grupo. El disparo manual de producción conserva una autorización aparte.
