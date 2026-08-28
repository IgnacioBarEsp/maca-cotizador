Originating issue: [#33](https://github.com/IgnacioBarEsp/maca-cotizador/issues/33)

Dependency: [#39](https://github.com/IgnacioBarEsp/maca-cotizador/issues/39), closed after the approved architecture discovery.

Affected master plan: [docs/residencia/05-backlog-and-hours.md](../../../../docs/residencia/05-backlog-and-hours.md)

## Why

MACA necesita trabajar con el mismo sistema desde Android, iPhone y web aun cuando no haya conexión. El discovery aprobó investigar Expo/React Native, pero dejó explícito que la persistencia web y los conflictos de sincronización no se deben prometer sin evidencia práctica.

Este spike acotado obtiene esa evidencia con datos ficticios antes de elegir proveedor, arquitectura de producción, perfiles técnicos o módulos reales.

## What Changes

- Crear `spikes/expo-universal-sync`, una aplicación Expo/React Native aislada con una pantalla de pruebas responsive.
- Probar persistencia local, operaciones offline, reconexión, reintentos idempotentes y estado visible mediante un gateway remoto simulado.
- Probar la política de concurrencia: último cambio aceptado por servidor para recetas, revisiones para cotizaciones, transiciones protegidas para pedidos y anotaciones independientes para pagos.
- Ejecutar smoke en web y dejar protocolo de Expo Go para Android/iPhone, declarando con precisión lo que no se haya comprobado físicamente.
- Registrar los hallazgos, límites, licencia/dependencias, recomendación de ADR y rollback para el reporte final.

## Capabilities

### New Capabilities

- `isolated-universal-sync-spike`: Contrato de evidencia para validar una prueba Expo aislada de persistencia y sincronización sin datos ni servicios de producción.

### Modified Capabilities

- Ninguna. El discovery técnico ya exige un change separado y evidencia antes de seleccionar arquitectura; este spike la produce sin modificar esa regla.

## Impact

Se añadirá un subproyecto local `spikes/expo-universal-sync`, sus dependencias fijadas y pruebas, documentación de evidencia y artefactos OpenSpec. No se expone una API, no hay proveedor, autenticación, hosting, cuentas reales, secretos, datos de MACA ni modificación del producto prometido.
