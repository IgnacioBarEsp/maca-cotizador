# E-004 — Spike Expo universal: evidencia web de persistencia y sincronización

- Fecha: 28 de agosto de 2026.
- Issue / Project: [#33](https://github.com/IgnacioBarEsp/maca-cotizador/issues/33) / [Residencia MACA 2026](https://github.com/users/IgnacioBarEsp/projects/2).
- Cambio OpenSpec: `spike-expo-universal-sync`.
- Objetivo y promesa relacionada: obtener evidencia técnica para que el sistema interno prometido pueda operar en Android, iPhone y web aun sin conexión; no entrega todavía un módulo de producto.
- Datos privados: ninguno. Todos los nombres, montos, operaciones y cuentas son ficticios.

## Qué se hizo

Se creó [`spikes/expo-universal-sync`](../../../spikes/expo-universal-sync/README.md), un subproyecto Expo Router aislado del producto. Usa SQLite mediante `expo-sqlite`, una interfaz de store, una outbox durable y un gateway remoto exclusivamente en memoria.

El núcleo no reutiliza código de PlanearIA. Sí aplica los principios previamente documentados: persistir el cambio antes de sincronizar, usar identificadores de operación, hacer push antes de pull, conservar la operación ante una caída y mostrar el conflicto en vez de sobrescribir datos sensibles.

| Caso ficticio | Regla ejercida | Resultado web de escritorio |
|---|---|---|
| Ramo / receta | El último cambio que acepta el gateway simulado prevalece. | Correcto; la secuencia aceptada y la revisión se actualizan. |
| Cotización | La edición con `baseRevision` antigua no sobrescribe. | Correcto; se conserva el registro vigente y se muestra un conflicto. |
| Pedido | Su transición también exige revisión vigente. | Correcto en prueba lógica; no se presentó como flujo de producto. |
| Anticipo / restante | Son operaciones independientes con `operationId`. | Correcto; se conservan dos anotaciones y un reintento no duplica la primera. |
| Borrado ficticio | La operación durable quita el registro y no reaparece después del pull del gateway. | Correcto en prueba lógica. |

## Resultado verificable

Se ejecutó el 28 de agosto de 2026, desde `spikes/expo-universal-sync`:

```text
npm test                 → 1 archivo, 8 pruebas aprobadas
npx tsc --noEmit         → aprobado
npm run lint             → aprobado
npx expo export --platform web → export estático aprobado
```

La comprobación de navegador abrió el servidor Expo web en Chrome de escritorio aislado, sin utilizar el perfil ni datos del usuario. Verificó en una sola ejecución: desconectar el gateway ficticio, crear un ramo en SQLite, comprobar la operación local pendiente, reconectar, sincronizar, crear una cotización, provocar su revisión antigua, confirmar el conflicto visible, agregar una anotación de pago, sincronizar y recargar la página. Después de la recarga permanecieron el ramo, la cotización vigente y la anotación de pago. Una segunda ejecución separada creó el ramo sin conexión y recargó antes de sincronizar; conservó la receta con revisión 0 y el indicador visible de una operación pendiente. El resultado automatizado fue:

```json
{
  "offlineQueueObserved": true,
  "recipeSynced": true,
  "quoteConflictVisible": true,
  "paymentSynced": true,
  "persistenceAfterReload": true,
  "consoleErrors": []
}
```

```json
{
  "recipeBeforeReload": true,
  "pendingMetricAfterReload": "1\nPendientes",
  "consoleErrors": []
}
```

El binario `agent-browser` no estaba instalado en esta estación. Para no sustituir una prueba visual por una suposición, la comprobación se hizo con Chrome headless y `playwright-core` ya disponible en el runtime local; no se añadió esa dependencia al repositorio.

## Compatibilidad observada y límite honesto

| Superficie | Estado | Evidencia / límite |
|---|---|---|
| Web de escritorio | Verificada | Chrome local, SQLite real, interfaz y recarga aprobadas. |
| Web móvil | Pendiente | Requiere abrir el mismo flujo en un navegador móvil real; no se infiere desde el viewport de escritorio. |
| Android físico | Pendiente | Requiere Expo Go y ejecución real en dispositivo. |
| iPhone físico | Pendiente | Requiere Expo Go y ejecución real en dispositivo; Windows no permite afirmar un simulador iOS. |
| Backend, identidad y sincronización entre cuentas reales | Fuera de alcance | El gateway fue serial e idempotente, pero vive sólo en memoria y no es HTTP, proveedor ni autenticación. |

La documentación de [Expo SQLite para SDK 54](https://docs.expo.dev/versions/v54.0.0/sdk/sqlite/) identifica web como alfa y exige configurar Metro para WASM y cabeceras COEP/COOP en el servidor de hosting. Metro se configuró para `.wasm` y el worker se empaquetó. En el servidor local de desarrollo, la respuesta no emitió dichas cabeceras y `crossOriginIsolated` fue `false`; SQLite funcionó para este smoke, pero eso **no** prueba una configuración de hosting. La decisión final debe fijar las cabeceras en el proveedor elegido y repetir la prueba desplegada.

También se detectó que `withExclusiveTransactionAsync` no está soportado por `expo-sqlite` web. El spike usa `withTransactionAsync` y el motor serializa sus mutaciones por instancia. Es suficiente para la evidencia local, pero obliga a probar concurrencia entre dispositivos y garantías de transacción del proveedor antes de prometer el comportamiento de producción.

## Dependencias, seguridad y costo

El lockfile fija Expo 54.0.37, `expo-sqlite` 16.0.10, Expo Router 6.0.24, React 19.1.0, React Native 0.81.5 y Vitest 4.1.11. Los seis paquetes inspeccionados declaran licencia MIT. No se contrató EAS, hosting, backend ni servicio de autenticación; por tanto no se introdujo costo operativo ni secreto.

`npm audit` del árbol de desarrollo reportó 19 vulnerabilidades transitorias (10 moderadas, 9 altas, 0 críticas), varias en CLI/Metro de Expo y entre ellas avisos de `image-size`, `postcss` y `uuid`. No se ejecutó `npm audit fix` automáticamente ni se aprobó un script de terceros: es un spike no desplegado y la corrección debe reevaluarse junto con la versión de Expo elegida en el ADR para evitar romper compatibilidad.

## Protocolo pendiente de Expo Go

Cuando haya dispositivos disponibles, ejecutar por separado en Android y en iPhone:

1. Instalar o actualizar Expo Go compatible con SDK 54 y confirmar que teléfono y computadora puedan alcanzar el servidor de desarrollo.
2. Desde `spikes/expo-universal-sync`, ejecutar `npx expo start`; abrir el QR desde Expo Go.
3. Activar “Sin conexión”, crear el ramo ficticio y confirmar que aparece como pendiente.
4. Cerrar por completo la app, abrirla otra vez y verificar que el ramo y la operación local permanecen.
5. Reactivar la conexión ficticia, sincronizar y verificar la aceptación del ramo.
6. Crear la cotización, sincronizarla, intentar la edición antigua y verificar que aparece el conflicto sin sobrescribir la cotización vigente.
7. Agregar dos anotaciones de pago ficticias y comprobar que ambas quedan visibles tras sincronizar.
8. Registrar por dispositivo: modelo, sistema operativo, versión de Expo Go, resultado de cada paso y cualquier mensaje de error. No registrar fotos, contactos, costos ni datos reales de MACA.

El mismo recorrido debe abrirse desde un navegador móvil real para separar su evidencia de la web de escritorio.

## Revisión adversarial

| Riesgo revisado | Resultado |
|---|---|
| Confundir el spike con la app comprometida | Mitigado: subproyecto aislado, UI etiquetada como prueba técnica y README explícito. |
| Exponer información de MACA | Mitigado: sólo `Ramo Aurora`, `Ana` y montos ficticios; no hay archivos privados ni red externa. |
| Perder un cambio cuando no hay red | Cubierto para el store local y el gateway simulado; aún pendiente en dispositivos y servidor reales. |
| Duplicar por respuesta perdida | Cubierto por `operationId` en pruebas lógicas. |
| Sobrescribir cotización o pedido sensible | Cubierto por conflicto de revisión en pruebas lógicas y por cotización visible en web. |
| Declarar soporte universal sin evidencia | Corregido: sólo web de escritorio se marca como verificada. |
| Convertir SQLite web alfa en una promesa | Corregido: el resultado es favorable, pero COEP/COOP, web móvil y hosting siguen como gates. |
| Ocultar riesgo de dependencias | Registrado: auditoría con 19 hallazgos; no se aplicó una actualización automática. |

## Horas reales, conclusión y siguiente paso

No se declara aquí una cifra de horas reales porque Ignacio no proporcionó un registro de tiempo personal para este hito. El issue #33 conserva sus **8 horas oficiales** dentro de la fase 2 de Diseño del backlog de 500 horas; este spike no crea una bolsa adicional.

Conclusión: Expo/React Native con SQLite local conserva su condición de candidato razonable para MACA y ya cuenta con evidencia web real de su núcleo local-first. No hay autorización técnica para iniciar el producto ni elegir proveedor. El próximo gate es completar el protocolo físico y, después, abrir un ADR SDD que compare almacenamiento web, backend, identidad, respaldo, seguridad, costos y rollback antes de cualquier implementación de producción.
