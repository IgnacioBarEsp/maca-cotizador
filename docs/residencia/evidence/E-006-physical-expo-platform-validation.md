# E-006 — Validación física del spike Expo universal

- Estado: **validación física y flujo SDD completados**. El change quedó archivado, el [PR #86](https://github.com/IgnacioBarEsp/maca-cotizador/pull/86) se integró y el issue #85 quedó cerrado en el Project. El flujo base y el manejo de conflictos repetidos se reportaron correctos e iguales en las cuatro superficies el 30 de agosto de 2026: Galaxy S21 con Android 15 e iPhone 16 Pro con iOS 26.6.1, mediante Expo Go y sus navegadores recién actualizados desde sus tiendas. No se registró el número de compilación exacto de Expo Go/Chrome; esa limitación queda explícita.
- Issue / Project: [#85](https://github.com/IgnacioBarEsp/maca-cotizador/issues/85) / [Residencia MACA 2026](https://github.com/users/IgnacioBarEsp/projects/2).
- Cambio OpenSpec: `validate-expo-physical-platforms`.
- Antecedente: [E-004 — spike Expo universal](E-004-expo-universal-sync-spike.md) verificó sólo web de escritorio.
- Datos privados: ninguno. Se usarán únicamente los registros ficticios del spike.

## Objetivo

Ejecutar por separado el recorrido local-first del spike en Expo Go Android, Expo Go iPhone, Chrome Android y Safari iPhone. La evidencia confirma como máximo el dispositivo, versión y pasos que realmente se registren; no elige la arquitectura ni un proveedor de producción.

## Protocolo controlado

Antes de comenzar, instalar o actualizar Expo Go compatible con SDK 54, mantener teléfono y computadora en la misma red local y abrir el QR de `npx expo start` desde `spikes/expo-universal-sync/`. Si LAN no es accesible, se documentará el error antes de intentar el modo `--tunnel` oficial de Expo.

En cada superficie se ejecutan estos pasos con datos ficticios:

1. Activar **Sin conexión** y crear un ramo ficticio.
2. Confirmar que la operación aparece como pendiente.
3. Cerrar por completo y reabrir la aplicación o navegador; confirmar que el ramo y la operación local permanecen.
4. Reactivar la conexión ficticia, sincronizar y confirmar la aceptación del ramo.
5. Crear y sincronizar una cotización; provocar una edición antigua y confirmar conflicto sin sobrescribir la cotización vigente.
6. Registrar dos anotaciones de pago ficticias y confirmar que ambas quedan visibles tras sincronizar.

`PASS` significa que el paso se observó; `FAIL` que se ejecutó y no cumplió; `BLOCKED` que una causa técnica impidió ejecutarlo; `SKIP` que no se intentó. Ningún valor distinto de `PASS` prueba compatibilidad.

## Matriz de resultados físicos

| Superficie | Dispositivo / sistema | Runtime y versión | Conexión | Resultado | Observaciones / error |
|---|---|---|---|---|---|
| Expo Go Android | Samsung Galaxy S21; Android 15 | Última versión disponible en la tienda, descargada el 30 ago 2026; número exacto no registrado | LAN | PASS reportado | Funcionó igual que las otras tres superficies, incluidos conflictos repetidos y limpieza de datos. |
| Expo Go iPhone | iPhone 16 Pro; iOS 26.6.1 | Última versión disponible en la tienda, descargada el 30 ago 2026; número exacto no registrado | LAN | PASS reportado | Funcionó igual que las otras tres superficies, incluidos conflictos repetidos y limpieza de datos. |
| Chrome Android | Samsung Galaxy S21; Android 15 | Última versión disponible en la tienda, descargada el 30 ago 2026; número exacto no registrado | LAN | PASS reportado | Funcionó igual que Expo Go Android y las superficies iPhone, incluidos conflictos repetidos y limpieza de datos. |
| Safari iPhone | iPhone 16 Pro; iOS 26.6.1 | Safari integrado en iOS 26.6.1 | LAN | PASS reportado | Funcionó igual que Expo Go iPhone y las superficies Android, incluidos conflictos repetidos y limpieza de datos. |

El `PASS` anterior sólo refleja el reporte de Ignacio de que el recorrido solicitado fue correcto. La constancia fechada de "última versión disponible en la tienda" satisface la trazabilidad acotada de este change, pero no permite repetir la prueba contra el build exacto; la deuda menor `debt-a8ae49a63472` conserva esa mejora futura. Ninguna superficie se presentará como soporte definitivo.

## Comportamiento repetido: contraste controlado y evidencia física

El 30 de agosto de 2026 se repitió desde Chrome local una secuencia más exigente que el protocolo mínimo: crear una cotización, crear **tres** ediciones antiguas y pulsar sincronizar dos veces consecutivas. El primer sync completó con `0` pendientes y `3` conflictos visibles; el segundo terminó con `0` envíos y `0` conflictos nuevos. La cotización vigente se mantuvo en revisión 1 y no hubo errores de consola.

La captura Android proporcionada por Ignacio confirma el mismo resultado en dispositivo físico tras pulsaciones repetidas: `0` pendientes, `7` conflictos y una cotización vigente en revisión `2`/aceptación `2`. Las primeras operaciones reportan la revisión vigente `1` y las posteriores la revisión `2`, lo que demuestra que el gateway ficticio las procesó en orden y conservó cada choque en vez de sobrescribirlo. La pantalla siguió operable y **Limpiar datos ficticios** funcionó. La imagen no se copia al repositorio; se conserva esta descripción sanitizada y suficiente para el reporte.

Por tanto, ver varios conflictos visibles o que una segunda sincronización no haga envíos **es esperado en este spike**: cada edición con revisión antigua se conserva como conflicto y deja de estar pendiente. No se observó cierre, congelamiento ni mensaje de error en ninguna de las cuatro superficies reportadas.

## Registro por paso

Ignacio reportó el mismo resultado correcto en Galaxy S21 con Expo Go/Chrome y en iPhone 16 Pro con Expo Go/Safari. Cada `PASS` siguiente es evidencia manual declarada por el operador; no se incluyeron datos de MACA ni se sustituyó una prueba física por un emulador o viewport de escritorio.

| Paso del protocolo | Expo Go Android | Expo Go iPhone | Chrome Android | Safari iPhone |
|---|---|---|---|---|
| Crear ramo ficticio con **Sin conexión** | PASS | PASS | PASS | PASS |
| Observar la operación pendiente | PASS | PASS | PASS | PASS |
| Cerrar/reabrir y recuperar los datos locales | PASS | PASS | PASS | PASS |
| Reconectar y sincronizar el ramo | PASS | PASS | PASS | PASS |
| Crear cotización, provocar edición antigua y conservar conflicto visible sin sobrescritura | PASS | PASS | PASS | PASS |
| Anotar dos pagos ficticios, sincronizarlos y limpiar datos ficticios | PASS | PASS | PASS | PASS |

## Control automático previo

Ejecutado el 28 de agosto de 2026 desde `spikes/expo-universal-sync/`:

```text
npm test                     → 1 archivo y 8 pruebas aprobadas
npx tsc --noEmit             → aprobado
npm run lint                 → aprobado
npx expo export --platform web → export estático aprobado (3 rutas)
```

El resultado conserva el control automático que ya apoyaba E-004. No reemplaza las pruebas físicas ni convierte una exportación web en evidencia de navegador móvil.

## QA proporcional

Ejecutado el 30 de agosto de 2026:

```text
npm test (spike)                         → 8/8 pruebas aprobadas
npx tsc --noEmit (spike)                 → aprobado
npm run lint (spike)                     → aprobado
npx expo export --platform web (spike)   → export estático aprobado, 3 rutas
npm run openspec:validate                → 5/5 specs y changes válidos
npm run residency:state:test             → 11/11 pruebas aprobadas
npm run project-os:check                 → IN_SYNC y todos los checks activos aprobados
git diff --check                         → aprobado
```

`project-os doctor --json` devolvió `PASS` con 12 PASS, 0 FAIL, 4 WARN y 13 SKIP. Los WARN no se declaran aprobados por ausencia de error: corresponden al árbol activo de este mismo change y a recibos opt-in que el doctor no ejecuta (sincronización de deuda GitHub, Project y CI local). Los SKIP pertenecen a perfiles de producto, despliegue, seguridad y servicios todavía inactivos; no prueban esas superficies.

## Revisión adversarial

Revisión realizada el 30 de agosto de 2026 contra el checklist local de SDD, porque la habilidad de revisión adversarial independiente no estaba activa en este entorno: se intentó refutar la afirmación de compatibilidad, el aislamiento del spike, la conservación de datos, la idempotencia, el manejo de conflicto, la privacidad, el rollback y una selección técnica prematura.

| Frente refutado | Resultado y clasificación |
|---|---|
| Presentar el spike como sistema de MACA | Mitigado. La UI, E-004 y E-006 declaran datos ficticios, gateway en memoria y no-producto. **PASS**. |
| Declarar soporte universal por una sola superficie | Mitigado parcialmente. Hay cuatro superficies físicas: Galaxy S21 Android 15 y iPhone 16 Pro iOS 26.6.1, cada una en Expo Go o navegador. La conclusión se limita a esos dispositivos y fecha. **Minor**: no se capturó el número de build de Expo Go/Chrome; se conserva la constancia fechada de última versión de tienda. |
| Perder o sobrescribir una cotización al repetir acciones | Mitigado en el alcance del spike. La captura física muestra 0 pendientes, 7 conflictos y una cotización vigente; el control Chrome repitió tres ediciones antiguas y dos sync sin error. **PASS**. |
| Ocultar conflicto como fallo o como éxito silencioso | Mitigado. Cada operación antigua queda visible, no pendiente y no reemplaza la revisión aceptada. **PASS**. |
| Confundir este resultado con sincronización entre usuarias reales | Límite preservado. El gateway no es HTTP, no hay autenticación ni dos dispositivos sincronizando contra un servidor real. **Question** para el ADR posterior; no se presenta como funcionalidad entregada. |
| Exponer datos privados en evidencia | Mitigado. Sólo se usaron registros ficticios; la captura se describió sin copiarla a Git. **PASS**. |
| Aplicar un cambio irreversible o sin rollback | Mitigado. Sólo se agregan documentos; `Limpiar datos ficticios` afectó SQLite del spike y el rollback es revertir los archivos de este change. **PASS**. |
| Convertir evidencia favorable en selección de Expo/proveedor | Mitigado. Expo sigue siendo candidato; proveedor, identidad, backup, COEP/COOP y despliegue siguen fuera de alcance. **PASS**. |

Resultado: **0 Blockers, 0 Majors, 1 Minor y 1 Question**. El Minor queda capturado como `debt-a8ae49a63472` y no impide el cierre porque está delimitado y no falsifica el resultado; el Question es un gate explícito del ADR posterior, no deuda oculta del spike.

## Límites, horas y siguiente paso

No hay proveedor, autenticación, backend, hosting de producción, sincronización entre teléfonos ni datos de MACA. Las horas oficiales adicionales son **0**; las horas reales no se han informado todavía.

Siguiente paso: usar esta evidencia como entrada del ADR de arquitectura universal. Si se repite el spike en el futuro, se capturarán los números de compilación antes de ejecutarlo; Safari queda identificado por iOS 26.6.1.
