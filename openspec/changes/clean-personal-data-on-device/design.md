# Diseño

## Decisiones

**La limpieza viaja con el registro.** `applyPullPage` y `applyPushResults` reciben el registro anonimizado y, en esa transacción, limpian sus rechazos y conflictos. El motor añade a la misma escritura las imágenes y la copia de «recuperados». Si la escritura falla, el cursor no avanza y el siguiente intento repite todo. Una tarea aparte podría quedar a medias y necesitaría recordar dónde iba.

**Solo el servidor decide el vencimiento.** El teléfono no calcula plazos: su reloj o su configuración pueden estar atrasados, y borraría antes de tiempo. Limpia cuando recibe `anonymizedAt`.

**Lo pendiente no se toca.** Una operación sin enviar conserva su texto y su registro local. Al enviarla, el servidor la rechaza como `anonymized` con el registro limpio, y esa respuesta termina la limpieza. Una foto en la cola de subida tampoco se borra.

**Los avisos se limpian, no se quitan.** El rechazo o conflicto sigue visible sin el dato personal. Quitarlo en silencio escondería que un cambio no entró.

**Un rechazo definitivo no retiene.** Los demás rechazos retienen las ediciones siguientes del registro hasta que se corrigen. En `anonymized` no hay nada que corregir. Solo aplica a ediciones: lo que siga a una venta rechazada sí espera.

**Imagen en uso.** Se conserva la que aparece en otro registro, en otra operación, en la cola o como `photoKey` o `sharePhotoKey`. Es la misma regla de KV en el servidor.

**El aviso.** «Ficha. Se quedó lo que ya estaba guardado.» reutiliza la frase de la sección y sustituye una instrucción imposible. Un texto que explique el plazo sería nuevo y pasa antes por [08](../../../docs/residencia/ux/08-protocolo-de-diseno.md).

## Riesgos

- Borrar de más: lo acotan las pruebas de catálogo, imagen compartida, cola y pendiente.
- Una descarga de imagen que termina justo después de la limpieza puede volver a guardarla hasta el siguiente borrado de la base. El servidor ya no la entrega, así que la ventana es la de una descarga en curso.
- IndexedDB puede conservar en disco, hasta compactar, valores ya borrados. Están cifrados.

## Rollback

Revertir el commit. No hay migración ni cambio de formato: la versión anterior abre la misma base. Lo ya limpiado no vuelve, igual que en el servidor.

## Evidencia local

11 de diciembre de 2026, datos ficticios. Detalle en [E-058](../../../docs/residencia/evidence/E-058-device-personal-data.md).
