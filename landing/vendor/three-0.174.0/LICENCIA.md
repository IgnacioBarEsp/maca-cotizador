# Decodificador Draco de three 0.174.0

`examples/jsm/libs/draco/gltf/` del paquete de npm `three@0.174.0`, sin cambios: `draco_wasm_wrapper.js` y
`draco_decoder.wasm` (navegadores con WebAssembly) y `draco_decoder.js` (respaldo sin WebAssembly). Idénticos a los que
servía jsDelivr. Alojados aquí el 10 dic 2026 por la auditoría de seguridad X-02 (#247). Los usa `<model-viewer>` para
abrir los `.glb` comprimidos con Draco (`DRACO_DECODER_SRC` en `app.js`).

Licencias: three.js es MIT ([LICENSE](LICENSE)); el decodificador Draco es de Google, Apache-2.0,
como en el paquete de three. El texto completo de Apache-2.0 viaja en
[../model-viewer-4.0.0/LICENSE](../model-viewer-4.0.0/LICENSE) y es el mismo que publica Draco.
