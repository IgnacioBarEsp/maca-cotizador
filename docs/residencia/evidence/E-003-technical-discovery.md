# E-003 — Discovery técnico universal

- Fecha: 28 de agosto de 2026.
- Issue / Project: [#39](https://github.com/IgnacioBarEsp/maca-cotizador/issues/39) / [Residencia MACA 2026](https://github.com/users/IgnacioBarEsp/projects/2).
- Cambio OpenSpec: `discover-universal-product-architecture`.

## Resultado

Se compararon Expo/React Native, web/PWA con Capacitor y Flutter frente a las necesidades confirmadas de Android, iPhone, web en computadora y celular, offline, cuentas separadas equivalentes y sincronización posterior. Expo/React Native queda como candidato recomendado para un spike, no como tecnología aprobada.

La razón determinante es que Expo se alinea con la dirección ya solicitada y puede cubrir Android/iOS/web, pero hay un riesgo explícito: su propia documentación califica el soporte web de `expo-sqlite` como alpha. Por ello la recomendación exige una abstracción de persistencia y pruebas antes de seleccionar herramientas, proveedores o dependencias.

## Fuentes y límites

- [Expo workflow](https://docs.expo.dev/workflow/overview/): herramientas open source MIT; EAS no es obligatorio y puede sustituirse por flujo local/propio.
- [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/): persistencia local móvil; web alpha y requisitos adicionales de WASM/headers.
- [Capacitor](https://capacitorjs.com/docs/getting-started): empaqueta una aplicación web existente y sincroniza el bundle hacia proyectos nativos.
- [Flutter web](https://docs.flutter.dev/platform-integration/web): mismo código para iOS, Android y navegador, con costo de adoptar Dart.

No se instalaron SDKs, no se activaron perfiles de producto y no se contrató ningún servicio. La aprobación de arquitectura sigue siendo una decisión manual de Ignacio.

## Consulta local de PlanearIA

El 28 de agosto se revisó el motor vigente de PlanearIA mediante su guía, su documentación de sincronización y su exploración estructural con índice actualizado. La observación es evidencia de diseño, no código reutilizado ni una dependencia entre proyectos.

- `src/sync/services/syncEngine.ts` mantiene una cola durable por entidad, con identificador por operación, bloqueo por entidad, deduplicación de updates, borrado que reemplaza operaciones pendientes del mismo recurso y un máximo de cinco reintentos para errores no atribuibles a red. Los fallos de red o de sesión permanecen en cola sin gastar reintentos; los errores de cliente permanentes pasan a una cola fallida visible.
- `src/sync/services/entitySync.ts` hace push de esa cola antes del pull y conserva localmente updates y deletes pendientes al reconciliar la lista remota. Un pull fallido no modifica el storage local.
- `src/context/SyncContext.tsx` ejecuta el ciclo al iniciar, iniciar sesión, recuperar conexión, volver a primer plano, mediante polling activo y manualmente; comunica conexión, cambios pendientes, error de servidor y sesión expirada.
- El backend de entidades usa upsert idempotente y un timestamp de modificación, pero no compara una revisión de servidor ni fusiona campos. Dos ediciones completas concurrentes pueden acabar como la última escritura recibida por el servidor.

Por ello MACA debe reutilizar los principios de cola, push antes de pull, reconciliación de pendientes y estado visible, pero añadir control de revisión y operaciones anexas para información sensible. La propuesta documentada es: último cambio **aceptado por servidor** para un campo común, versiones para cotizaciones, transiciones con revisión esperada para pedidos y anotaciones independientes para anticipos/pagos. El reloj del dispositivo no decide el resultado.

## Revisión adversarial

| Riesgo revisado | Resultado |
|---|---|
| Confundir un framework universal con una solución completa de datos y sincronización | Corregido. Expo/React Native sigue siendo candidato; no hay proveedor, backend, identidad ni dependencia aprobada. |
| Prometer la misma persistencia web sin evidencia | Bloqueado por el spike. `expo-sqlite` en web sigue tratado como alpha, no como capacidad prometida. |
| Aplicar “última sincronización gana” a todo un pedido | Corregido. Solo aplica a información común editable; cotizaciones, estados y pagos requieren revisión u operación independiente. |
| Decidir con la hora del teléfono | Corregido. El orden relevante será la aceptación serial del servidor, y se conservará trazabilidad. |
| Perder trabajo offline durante un pull fallido o una reconexión | Cubierto en la propuesta por cola durable, push antes de pull, reconciliación de operaciones pendientes y pruebas negativas. |
| Duplicar anticipos/pagos por reintentos | Cubierto como requisito: cada anotación futura tendrá identificador único e idempotencia de servidor. |
| Introducir información privada de MACA o un costo no autorizado | No ocurrió. Solo se documentó comportamiento y no se copió ningún insumo privado ni se contrató servicio. |

Resultado: la recomendación pasó la revisión y puede ser aprobada solo para un spike. Los riesgos pendientes son precisamente los que el ADR y el spike deberán medir.

## Próximo gate

La información de dispositivos, uso web y preferencia de conflicto quedó incorporada en `07-technical-discovery.md`. El 28 de agosto de 2026 Ignacio aprobó el spike aislado de Expo/React Native; el siguiente cambio SDD probará persistencia/sincronización con datos ficticios y preparará el ADR, sin seleccionar todavía un proveedor ni una arquitectura de producción.
