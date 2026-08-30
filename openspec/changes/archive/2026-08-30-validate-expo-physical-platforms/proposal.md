## Why

El spike `spike-expo-universal-sync` comprobó el núcleo local-first únicamente en web de escritorio. Ahora que Ignacio dispone de Android y iPhone, falta evidencia física independiente para no convertir una prueba de escritorio en una afirmación de compatibilidad universal.

Este cambio ejecuta y deja trazable el protocolo pendiente del issue [#85](https://github.com/IgnacioBarEsp/maca-cotizador/issues/85), dentro del plan maestro de Residencia MACA 2026. Su resultado será evidencia para la futura decisión técnica, no una selección de arquitectura ni una entrega de producto.

## What Changes

- Definir un protocolo reproducible y acotado para comprobar el spike ficticio en Android, iPhone y navegadores móviles reales.
- Registrar en la evidencia E-006 el dispositivo, sistema, identificador de runtime, conexión, resultado de cada paso y errores observados, sin datos privados de MACA. El identificador será una versión numérica o, si no se capturó, una constancia fechada de que se instaló la última versión oficial de tienda junto con esa limitación.
- Actualizar el discovery y las guías de Residencia sólo con conclusiones que soporten los resultados realmente obtenidos.
- Conservar explícitamente como pendientes cualquier superficie que no pueda ejecutarse o que falle; un `SKIP`, bloqueo de red o incompatibilidad no se interpreta como compatibilidad.

No hay cambio de dependencias, producto, proveedor, autenticación, backend, hosting ni contrato de sincronización. El cambio no agrega horas oficiales al plan de 500 horas; las horas reales permanecen pendientes hasta que Ignacio proporcione su registro.

## Capabilities

### New Capabilities

- `physical-universal-platform-validation`: evidencia trazable, privada y no exagerada del protocolo local-first del spike en hardware y navegadores móviles.

### Modified Capabilities

- Ninguna. El discovery técnico conserva Expo como candidato; esta ejecución aporta evidencia y no cambia sus requisitos ni selecciona la arquitectura de producción.

## Impact

- **Documentación:** nuevo registro E-006, actualización proporcional de discovery, plan de acción, registro de actualizaciones y auditoría de alcance cuando existan resultados.
- **Harness técnico:** se usa el subproyecto aislado `spikes/expo-universal-sync/` sin modificarlo; se repetirán sus validaciones lógicas actuales como control.
- **Dependencias:** depende del issue #33 cerrado, Expo Go compatible con SDK 54 y conectividad de desarrollo entre computadora y dispositivos. No incorpora dependencias, costos, licencias, secretos ni cuentas.
- **Riesgos:** incompatibilidad de Expo Go, red local inaccesible y diferencias por plataforma. La mitigación es registrar el resultado exacto por superficie, usar sólo el mecanismo oficial de conexión y no ocultar fallos.
- **Rollback:** revertir exclusivamente los artefactos, evidencia y actualizaciones documentales de este change. La limpieza del spike borra sólo SQLite ficticio del dispositivo y no toca datos de MACA.
