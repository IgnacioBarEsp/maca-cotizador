## 1. Base aislada y dependencias

- [x] 1.1 Crear `spikes/expo-universal-sync` con el template Expo compatible con Expo Go y confirmar que permanece fuera de la aplicación MACA de producción.
- [x] 1.2 Instalar únicamente `expo-sqlite` y las herramientas de prueba necesarias, fijar el lockfile y registrar versión/licencia/transitividad sin secretos.
- [x] 1.3 Configurar la ruta web de SQLite (WASM y Metro), documentar las cabeceras de hosting que Expo exige y comprobar que un fallo de esa ruta no tenga fallback silencioso a memoria.

## 2. Núcleo local-first del spike

- [x] 2.1 Implementar el contrato de store y sus versiones SQLite real y memoria de prueba para registros, outbox y conflictos ficticios.
- [x] 2.2 Implementar operaciones con `operationId`, actor, entidad, payload y estado durable antes de cualquier llamada al gateway simulado.
- [x] 2.3 Implementar el gateway simulado serial con caída/reconexión, aceptación idempotente y push antes de pull sin modificar local durante un pull fallido.
- [x] 2.4 Implementar las reglas de receta, revisión de cotización, transición de pedido y pagos append-only acordadas en el discovery.

## 3. Pruebas y pantalla de evidencia

- [x] 3.1 Agregar pruebas automatizadas para persistencia lógica, reconexión, reintento idempotente, pull fallido, concurrencia de receta, conflicto de cotización/pedido y pagos sin duplicación.
- [x] 3.2 Construir una pantalla Expo mínima, responsive y etiquetada como spike que permita crear datos ficticios offline, sincronizar y observar estados/conflictos.
- [x] 3.3 Ejecutar el smoke web contra SQLite real: crear offline, recargar, recuperar, reconectar, sincronizar y comprobar estado visible.
- [x] 3.4 Preparar el protocolo Expo Go de Android/iPhone y registrar solo las ejecuciones físicas que realmente se realicen. El protocolo quedó en E-004; no se registró una ejecución física inexistente.

## 4. Decisión y cierre

- [x] 4.1 Documentar resultados, degradaciones, compatibilidad por plataforma, dependencias/licencias y recomendación de ADR en evidencia de Residencia.
- [x] 4.2 Realizar revisión adversarial de aislamiento, privacidad, datos perdidos, afirmaciones de plataforma, idempotencia y falsa selección de proveedor.
- [x] 4.3 Capturar assessment de deuda, preparar readiness, ejecutar las validaciones proporcionales y archivar únicamente con todos los gates en PASS.
