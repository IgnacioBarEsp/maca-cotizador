# Diseño

## Decisiones

**La limpieza viaja con el registro.** `applyPullPage` y `applyPushResults` reciben el registro anonimizado y, en esa transacción, limpian sus rechazos y conflictos. El motor añade a la misma escritura las imágenes y la copia de «recuperados». Si la escritura falla, el cursor no avanza y el siguiente intento repite todo. Una tarea aparte podría quedar a medias y necesitaría recordar dónde iba.

**Solo el servidor decide el vencimiento.** El teléfono no calcula plazos: su reloj o su configuración pueden estar atrasados, y borraría antes de tiempo. Limpia cuando recibe `anonymizedAt`.

**Lo pendiente no se toca.** Una operación sin enviar conserva su texto y su registro local. Al enviarla, el servidor la rechaza como `anonymized` con el registro limpio, y esa respuesta termina la limpieza. Una foto en la cola de subida tampoco se borra.

**Los avisos se limpian, no se quitan.** El rechazo o conflicto sigue visible sin el dato personal. Quitarlo en silencio escondería que un cambio no entró.

**Un aviso sin quitar no detiene la limpieza.** Un rechazo retiene las ediciones siguientes del registro hasta que se corrige. Si el registro llega anonimizado y tiene cambios sin enviar, no reemplaza al local, pero su rechazo se limpia y deja de retener. La siguiente sincronización envía esos cambios: el servidor guarda los que aún valen, rechaza los personales, y su respuesta limpia el registro. Lo que siga a una venta que el servidor nunca guardó sí espera.

**El motivo cambia solo si el dato era personal.** Una cotización rechazada por el tamaño de su receta conserva su motivo, porque todavía se puede corregir.

**Imagen en uso.** Se conserva la que aparece en otro registro, en otra operación, en la cola o como `photoKey` o `sharePhotoKey`. Una imagen descargada solo se guarda si algún registro la usa al terminar. El servidor protege menos: en KV solo cuentan las fotos del catálogo y las compartidas, no la referencia de otro registro vigente. Ya era así y ninguna pantalla captura hoy `imageKeys`; se corrige antes de #92.

**El aviso.** «Pasó el plazo para guardar sus datos personales y se borraron. Este cambio ya no se puede guardar.» es la variante A, elegida por delegación. Sale en los rechazos y también en los conflictos: el servidor compara la revisión antes de mirar la retención, así que un pedido editado sin conexión llega como conflicto. En ese conflicto el teléfono ya no distingue si la edición era personal; una nota puede volver a escribirse aunque el aviso diga que ese cambio no.

## Riesgos

- Borrar de más: lo acotan las pruebas de catálogo, imagen compartida, cola y pendiente.
- IndexedDB puede conservar en disco, hasta compactar, valores ya borrados. Están cifrados.

## Hallazgos de la revisión que no se corrigen aquí

- **Foto en la cola de un registro vencido.** Se sube y queda sin registro que la nombre. Borrarla sería perder algo sin enviar; la regla se decide antes de #92.
- **Restos de una versión anterior.** El cursor ya pasó por esos registros. No hay datos reales cargados (D-039); si los hubiera, hace falta una pasada única al abrir.
- **«Recuperados» que el servidor ya no tiene.** La retención nunca les llega y ninguna pantalla los quita. Va con la pasada anterior.
- **Editor de insumos tras la desconexión.** Conserva precios, no datos personales. El arreglo está en `Root.tsx`, que editan #253 y #256.
- **Credencial perdida con cambios pendientes (M2).** Ya existía; pasa a #262.

## Preguntas de la revisión

1. **¿La retención debe esperar a que se cobre el saldo?** Este cambio no la altera: el servidor aplica los plazos de #97 sin mirar pagos, y conserva folio y montos. Recomendación: no anonimizar un pedido con saldo, ni a su clienta, porque sin teléfono no se puede cobrar. Es una regla del negocio que MACA confirma con los plazos (D-039), antes de #92.
2. **¿Se contradice la introducción de la sección?** Sí: «Se quedó lo que ya estaba guardado.» no vale cuando el motivo es el plazo. #256 ya la quita de la introducción y la pone junto a «Quitar aviso» (`failedNoticeAction`); al fusionar, ese dato va vacío si `record.fields.anonymizedAt` existe.

## Rollback

Revertir el commit. No hay migración ni cambio de formato: la versión anterior abre la misma base. Lo ya limpiado no vuelve, igual que en el servidor.

Regla de #268: si hay que revertir del lado del servidor, se corrige hacia adelante publicando un Worker nuevo; no se vuelve a un Worker anterior a #268 ni se restaura con un restaurador anterior ([guía 06](../../../../docs/residencia/guia/06%20RESPALDO%20Y%20RESTAURACION.md)).

## Evidencia local

11 de diciembre de 2026, datos ficticios. Detalle en [E-058](../../../../docs/residencia/evidence/E-058-device-personal-data.md).
