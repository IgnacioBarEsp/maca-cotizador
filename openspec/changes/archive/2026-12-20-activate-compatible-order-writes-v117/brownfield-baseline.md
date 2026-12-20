# Base existente

- D-063 publica la web y Worker aislado del taller con sondas del paquete, protección de respaldo y retorno.
- `PROTOCOL_VERSION` es 5. La API valida la versión de la petición y la cola guarda la versión propia de cada operación.
- El plan de precios admite versiones 3 y 4 y la vigente. El corte debe preservar el formato p5 al subir el transporte.
- Las guardas de escritura de los pedidos se activan solo con el valor literal acordado. Presentaciones ya opera en la versión activa.
- Los recorridos de pedidos se revisan en #560, #622, #94 y #624. Las pruebas de este corte verifican su interfaz con el contrato de publicación.
