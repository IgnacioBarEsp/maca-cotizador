## Why

#459 comprobó el encuadre con los medios exactos del ensayo privado. #463 admite las dos imágenes opcionales pero todavía no las conecta al compilar. #137 trata del tutorial y no cubre este ajuste. El único diseño aprobado es P-85 junto con las correcciones de textos P-87.

## What Changes

- Conectar foto y adorno de Bienvenida en compilaciones privadas de la instalación elegida. Verificar las dos huellas exactas antes de su uso sin subir los medios ni sus rutas al repositorio.
- Mantener encuadre, colores y comportamiento de la referencia con entrega local y sin solicitudes remotas. Comparar antes y después en la entrada conectada y los formularios.

## Capabilities

### Modified Capabilities

- `product-experience` conserva los medios de la referencia en la entrada privada.

## Impact

[#467](https://github.com/IgnacioBarEsp/maca-cotizador/issues/467). Interfaz y preparación del paquete. Riesgos. Incluir medios en otra instalación, perder la fidelidad de la referencia, mezclar cachés, realizar solicitudes externas o comprometer datos locales. Queda fuera de alcance lo siguiente. Publicar la imagen, cambiar la landing, entregar a MACA, crear usuarios, modificar el HTML o alterar la navegación.
