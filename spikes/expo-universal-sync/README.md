# Spike Expo universal de MACA

Este subproyecto es evidencia técnica aislada para el issue [#33](https://github.com/IgnacioBarEsp/maca-cotizador/issues/33). No es la aplicación de MACA, no incluye datos reales y no selecciona una arquitectura de producción.

Comprueba una pantalla Expo/React Native con SQLite local, outbox durable, gateway remoto simulado, reintentos idempotentes y reglas de concurrencia sanitizadas:

- Recetas: gana el último cambio que el gateway ficticio acepta.
- Cotizaciones y pedidos: una revisión desactualizada crea un conflicto visible.
- Anotaciones de pago: operaciones independientes, no procesamiento de cobros.

## Ejecutar

```bash
npm install
npm test
npx tsc --noEmit
npm run lint
npx expo start --web
```

La pantalla se etiqueta como spike y utiliza exclusivamente registros ficticios. La evidencia, resultados por plataforma y protocolo de Expo Go están en `docs/residencia/evidence/E-004-expo-universal-sync-spike.md` en la raíz del repositorio.

## Límite web

`expo-sqlite` declara su soporte web como alfa. Esta prueba configura Metro para su archivo WASM, pero un hosting futuro debe suministrar las cabeceras COEP/COOP indicadas por Expo y volver a comprobar la persistencia. No hay fallback silencioso a almacenamiento en memoria.
