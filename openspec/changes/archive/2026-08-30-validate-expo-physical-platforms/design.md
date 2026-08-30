## Context

El bounded context afectado es **validación y evidencia de plataforma universal**. Su owner es Ignacio Barboza Espinoza. El contrato de este contexto consiste en transformar una ejecución manual observada en evidencia versionada, precisa y privada; no crea ni modifica un contexto de producto.

El issue [#33](https://github.com/IgnacioBarEsp/maca-cotizador/issues/33) verificó en web de escritorio un spike aislado Expo SDK 54 con SQLite local, outbox durable y gateway simulado. E-004 dejó Android, iPhone y navegador móvil pendientes. El issue [#85](https://github.com/IgnacioBarEsp/maca-cotizador/issues/85) formaliza completar esa evidencia ahora que los dos teléfonos están disponibles.

Las partes involucradas son Ignacio, que ejecuta y registra los resultados, y los documentos de Residencia, que sólo pueden declarar la evidencia obtenida. El spike trabaja con ramos, cotizaciones y pagos evidentemente ficticios; no se conecta a MACA ni a un proveedor remoto.

## Goals / Non-Goals

**Goals:**

- Repetir un mismo recorrido observable en Expo Go Android, Expo Go iPhone, Chrome Android y Safari iPhone cuando estén disponibles.
- Separar los resultados por superficie, dispositivo y versión para no convertir un éxito de una plataforma en éxito de otra.
- Capturar en E-006 éxitos, fallos, bloqueos y pasos no ejecutados; actualizar sólo las conclusiones documentales que esa evidencia respalde.
- Conservar las pruebas lógicas del spike como control automático y el protocolo físico como evidencia manual complementaria.

**Non-Goals:**

- Elegir Expo como arquitectura definitiva, ni elegir proveedor, backend, identidad, almacenamiento remoto, hosting o despliegue.
- Probar sincronización entre dos dispositivos, recuperación de producción, seguridad, costos, acceso concurrente real o datos de MACA.
- Reemplazar el protocolo con screenshots de un navegador de escritorio, emulador o viewport reducido.
- Registrar imágenes, contactos, precios, recetas, pedidos o archivos reales de la florería.

## Decisions

### Matriz estructurada, no una narración libre

E-006 contendrá una fila por superficie: Expo Go Android, Expo Go iPhone, Chrome Android y Safari iPhone. Cada fila incluirá modelo, versión de sistema, versión numérica de Expo Go o navegador cuando se haya capturado; si no se registró, conservará la fecha y la constancia de que se instaló la última versión oficial de tienda, marcada explícitamente como limitación. También incluirá modo de conexión, los siete pasos del recorrido y mensajes de error resumidos. Los resultados permitidos son `PASS`, `FAIL`, `BLOCKED` o `SKIP`, con una explicación para cualquier resultado distinto de `PASS`.

Se eligió una matriz porque permite comparar la misma prueba y conserva el resultado negativo. Una narración libre sería más rápida, pero ocultaría qué pasó en cada paso y plataforma.

### Expo Go y LAN como primer camino; túnel oficial sólo como contingencia

El primer intento usará Expo Go compatible con SDK 54 y `npx expo start` en una red local compartida. Si el bundle no es accesible, se registrará el error y se podrá intentar `npx expo start --tunnel`, mecanismo documentado por Expo. Se registrará el modo usado porque un resultado mediante túnel no prueba la red LAN.

Se descartó construir un development client: eso añadiría configuración, costo de tiempo y otra variable cuando el objetivo actual es ejecutar el spike que ya es compatible con Expo Go.

### Mismo conjunto mínimo ficticio en todas las superficies

El recorrido será: activar `Sin conexión`; crear un ramo ficticio; verificar pendiente; cerrar y reabrir; reconectar y sincronizar; crear y sincronizar cotización; provocar edición antigua y verificar conflicto sin sobrescritura; registrar dos pagos ficticios y verificar que ambos persisten después de sincronizar. Se limpia la base ficticia del spike entre superficies si es necesario para que una sesión no altere la siguiente.

Esta repetición controla la variable de plataforma. Probar funciones distintas en cada teléfono produciría evidencia no comparable.

### Decisión de compatibilidad permanece fuera de este change

Un `PASS` físico confirma únicamente el comportamiento del spike, dispositivo, sistema y runtime anotados. Si falta su número de compilación, la conclusión conserva la fecha y la constancia de última versión de tienda, pero no afirma reproducibilidad por build exacto. Un `FAIL`, `BLOCKED` o `SKIP` mantiene la superficie sin verificar. Aunque todas las filas pasen, Expo continúa como candidato hasta el ADR posterior, que debe decidir el proveedor, datos, seguridad y sincronización reales.

## Risks / Trade-offs

- [El teléfono no alcanza el servidor local] → Registrar el modo y error exactos; intentar el túnel oficial sólo como contingencia y distinguir su resultado.
- [Expo Go instalado no corresponde a SDK 54] → Registrar la versión numérica o la constancia fechada de última versión de tienda y su limitación; no cambiar el SDK del spike ni instalar una alternativa no aprobada para ocultar la incompatibilidad.
- [Una fila se omite por tiempo o dispositivo] → Declararla `SKIP` o `BLOCKED` con razón; no marcar la cobertura universal como completa.
- [Datos locales de una sesión contaminan otra] → Usar únicamente datos ficticios, reiniciar o limpiar el store del spike cuando corresponda y anotar la preparación.
- [La evidencia se interpreta como promesa de producción] → Repetir el límite en E-006, discovery y guías: no hay proveedor, servidor, autenticación ni prueba entre dispositivos.

## Migration Plan

1. Preparar los artefactos SDD, el formato inicial de E-006 y el checklist manual sin alterar el spike.
2. Ejecutar desde `spikes/expo-universal-sync/` las validaciones lógicas existentes y levantar Expo para la ejecución física.
3. Registrar inmediatamente cada resultado por plataforma, incluido cualquier bloqueo; detener el cambio si aparece información privada o una decisión técnica nueva.
4. Actualizar evidencia y documentos canónicos, revisar guías, ejecutar validaciones, revisión adversarial y readiness de archive.
5. Si la evidencia es insuficiente, conservar el change abierto con las tareas físicas pendientes; si se detecta una conclusión excesiva, revertir sólo la documentación afectada y corregir el registro.

Rollback: el change sólo añade evidencia y documentación; se revierten esos archivos en conjunto. La función de limpieza del spike elimina únicamente registros SQLite ficticios locales y no tiene acceso a datos de MACA.

## Open Questions

- ¿Qué modelo, versión de sistema e identificador de runtime reporta cada teléfono durante la ejecución? Si falta el build numérico, ¿queda registrada la instalación de última versión de tienda y su fecha?
- ¿La red LAN permite abrir el bundle en ambos dispositivos o se necesita el túnel oficial en alguno?
- ¿Chrome Android y Safari iPhone completan el mismo recorrido con SQLite web en condiciones reales?
- Un resultado físico favorable, ¿justifica abrir el ADR de arquitectura? La respuesta se decidirá después de registrar E-006; este change no la anticipa.
