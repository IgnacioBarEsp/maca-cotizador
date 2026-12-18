## Why

El borrador de #488 conserva hasta dos opciones solo en memoria. El escritor actual de cotizaciones guarda una receta por registro protegido. optionGroupId no garantiza una escritura atómica entre dos registros y el diccionario limita el tamaño de cada campo. Hace falta una representación privada y acotada que recupere la pareja completa o rechace el conjunto antes de tocar el almacenamiento.

## What Changes

- Codificar en memoria una instantánea privada y versionada de las opciones del borrador para el taller y la propuesta de origen, sin identidad de sesión, memoria de deshacer, credenciales, contacto ni contenido multimedia.
- Decodificar el conjunto con sesión nueva y revisión inicial controlada. Aplicar una lista cerrada de propiedades y comprobar los límites en bytes y el recálculo de importes antes de proponer un cambio del diccionario.

## Capabilities

### Modified Capabilities

- `product-quoting` · Formato privado para recuperar las opciones del borrador.

## Impact

[#492](https://github.com/IgnacioBarEsp/maca-cotizador/issues/492). Contrato puro de lectura y escritura en memoria. Queda fuera lo siguiente. Cambiar el esquema, crear una migración, activar un escritor, subir adjuntos, enviar cotizaciones o alterar pantallas.
