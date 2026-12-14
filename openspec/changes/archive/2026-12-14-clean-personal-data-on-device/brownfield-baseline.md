# Línea base

En `main` (`715a1b0`), la retención de [#97](https://github.com/IgnacioBarEsp/maca-cotizador/issues/97) limpia los campos personales y borra las imágenes de KV (`product/server/src/retention.ts`). El teléfono recibe el registro limpio en su siguiente sincronización y reemplaza el suyo. Quedan fuera de ese reemplazo:

- `failed` y `conflicts`: conservan lo escrito y el registro del servidor en ese momento, hasta que la florista quita el aviso.
- `recovered` en `meta`: la copia de una restauración se limpia con un borrado, pero no con una anonimización.
- `img:<llave>` en `meta`: ninguna ruta borra una imagen de referencia descargada, ni con retención ni con borrado.
- Una edición rechazada como `anonymized` pide «vuelve a guardar», que nunca puede funcionar, y retiene las ediciones siguientes del mismo registro.
- La caché de fotos en memoria (`useImage.ts`) depende de la base abierta, y la base es la misma tras desconectar el teléfono.
- Si la app se cierra entre borrar la base y borrar la credencial, la credencial queda guardada.

Las pruebas nuevas de `product/shared/test/retention-device.test.ts`, ejecutadas sobre una copia de `715a1b0`, fallan en 8 de 9 casos. El noveno, sin conexión no se borra nada, ya se cumplía.

La app no tiene «Cerrar sesión». Los datos de una cuenta salen del dispositivo por tres vías que ya existen: la cuenta desconecta el teléfono ([ADR-001](../../../../docs/residencia/08-architecture-decision.md), A18), se entra con otra cuenta, o se usa «Olvidé mi clave» en la web. Las tres borran la base, y la pantalla avisa antes cuando la decisión es de la florista.
