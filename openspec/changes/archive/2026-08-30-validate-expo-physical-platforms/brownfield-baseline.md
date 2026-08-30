# Brownfield baseline — validación física Expo MACA

## 1. Estado actual

`spikes/expo-universal-sync/` es un subproyecto aislado con Expo SDK 54, SQLite local, outbox durable y gateway simulado. E-004 verificó el recorrido en Chrome de escritorio; Android, iPhone y web móvil no tienen evidencia física todavía.

## 2. Superficie tocada

- `openspec/changes/validate-expo-physical-platforms/` para diseño, tareas y readiness del cambio #85.
- `docs/residencia/evidence/E-006-physical-expo-platform-validation.md` y enlaces de documentación de Residencia.
- Ejecución temporal, sin cambios de código, de `spikes/expo-universal-sync/` en dispositivos y navegador móvil.

## 3. Comportamiento actual

El spike permite crear datos ficticios sin conexión, mantener una operación pendiente, sincronizar contra su gateway en memoria, observar conflicto de cotización y guardar pagos independientes. Sólo web de escritorio comprobó estos comportamientos de extremo a extremo.

## 4. Comportamiento objetivo

Cada superficie física tendrá un registro separado con datos técnicos mínimos y los resultados del mismo flujo. Ninguna conclusión superará el dispositivo, versión y paso que realmente se ejecutaron.

## 5. Compatibilidad y legado

No se migra código, almacenamiento, proveedores ni datos. Expo Go actual para SDK 54 y las rutas de navegador móvil se observan como herramientas de prueba; un resultado no altera la arquitectura pendiente ni el soporte web alfa de SQLite.

## 6. Owner y fuentes

Owner: Ignacio Barboza Espinoza. Fuentes: issue #85, [E-004](../../../../docs/residencia/evidence/E-004-expo-universal-sync-spike.md), [discovery técnico](../../../../docs/residencia/07-technical-discovery.md) y README del spike.

## 7. Evidencia prevista

E-006, registro de pruebas lógicas existentes, revisión adversarial y resultados visibles de Expo Go/navegador móvil. Las horas reales sólo se consignan si Ignacio las proporciona.

## 8. Exclusiones

Datos de MACA, autenticación, backend, proveedor, despliegue, selección de arquitectura, pagos reales, sincronización entre teléfonos y cambios al producto prometido.
