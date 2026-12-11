## Why

El plazo de conservación solo se cumple si el dato sale de todos los lugares donde está. [#222](https://github.com/IgnacioBarEsp/maca-cotizador/issues/222) señala las copias que la retención no alcanza en el teléfono.

## What Changes

- Al recibir un registro anonimizado, el teléfono quita sus datos personales también de los cambios rechazados, los conflictos y los «recuperados», en la misma transacción.
- Al recibir un registro anonimizado o borrado, quita las imágenes de referencia que ya no usa ningún otro registro, operación pendiente, foto del catálogo ni cola de subida. Borrar desde el propio teléfono hace lo mismo.
- Un cambio rechazado porque el registro ya está anonimizado se guarda sin el dato, dice que pasó el plazo y no retiene las ediciones siguientes. Un rechazo anterior tampoco las retiene una vez vencido el registro.
- Un pago o una venta sin guardar conserva su monto y su motivo.
- Abrir la app sin un teléfono vinculado borra la credencial y las imágenes compartidas que una desconexión interrumpida haya dejado.
- Las fotos en memoria se sueltan al cambiar de sesión. SQLite sobrescribe lo borrado (`secure_delete`).

## Capabilities

### Modified Capabilities

- `product-data-model` extiende la retención a las copias del dispositivo.
- `product-foundation` añade el cierre de una desconexión interrumpida.

## Impact

Protocolo compartido (motor, contrato y los tres almacenes), apertura de sesión y un aviso existente. No cambian el esquema, la versión del protocolo, el Worker, las dependencias ni ninguna pantalla. Un aviso existente cambia de texto: dice que pasó el plazo.

## Non-Goals

- Un botón «Cerrar sesión» o cambios en Ajustes: son de [#256](https://github.com/IgnacioBarEsp/maca-cotizador/issues/256).
- Borrar el archivo cifrado y su llave al desconectar el teléfono, previsto en A17.
- Los temporales que el sistema crea al elegir o recortar una foto.
- Cargar datos personales reales (#92).
