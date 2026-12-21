## Contexto

Reutilizar F-10 y los controles v1.17 verificados en [P-133](../../../../docs/residencia/ux/11-galeria.md). Hidratación y acuses pertenecen al taller y a la sesión vigentes. El producto debe seguir interpretando fichas emitidas por p7 y sus alias legados.

## Decisiones

1. Ficha principal y miembro conservan IDs, notas fuente y referencias. La vista reunida deduplica por ID y usa la ficha principal al iniciar un encargo. Separar vuelve a mostrar el historial original de cada integrante. Los encargos nuevos iniciados con la principal permanecen ahí.
2. Guardar membresía con identidad, principal, miembros y revisión. El recibo guarda referencias y auditoría mínima, sin copiar los campos personales. Usar un contrato autenticado aditivo que conserve la lectura de las fichas p7. La respuesta anterior confirma una operación exacta y no habilita cambios en otro taller, sesión revocada o época restaurada.
3. Garantizar revisión exacta de ambas fichas y del vínculo, permisos en la misma transacción y resultado idempotente. Reunir, separar, descartar sugerencia y deshacer tienen intención y acuse propios. El Club cuenta los miembros y alias una sola vez, y los cambios de membresía se coordinan con canjes y regalos. Si la atribución es incierta, mantener el recibo y explicar el bloqueo con los sellos intactos.
4. Considerar planes de envío en cola, otra sesión, Papelera, retención y copia diaria/mensual. Registrar vía de despliegue según forma final. Una recuperación posterior al primer registro agrupado usa un lector que entienda la relación. Antes de exponer escrituras, ensayar cierre de edición y lectura de los vínculos existentes con datos ficticios.

## Publicación y recuperación

La escritura de vínculos tiene su propia pausa. El lector p7 atiende las membresías existentes y deja operativos los demás flujos. La primera publicación desde main mantiene desactivada la variable de entorno protegida del escritor. Después de comprobar en salud el lector en pausa, se activa desde el mismo commit. La actualización usual conserva un lector compatible ya verificado. Si la primera activación falla, se recupera el lector en pausa de esa entrega. Una recuperación posterior conserva las dos fichas, los vínculos y los importes.

## Riesgos y evidencias

- Renglones repetidos, segunda unión concurrente, canje con miembros antiguos, permisos revocados, recuperación después de corte o de cambio de taller. Comprobar cada negativo con la operación exacta y sin cambios en pedidos, cotizaciones o pagos.
- Edge PC y WebKit móvil en la app real con taller aislado. Recorrer ambos caminos, esperar el acuse, comprobar foco y restaurar. Revisar lectores p7, copia diaria, exclusión mensual y recuperación compatible.
