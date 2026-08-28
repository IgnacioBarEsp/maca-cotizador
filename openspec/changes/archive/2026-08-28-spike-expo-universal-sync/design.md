## Context

El repositorio no contiene aún una aplicación de producto. El discovery archivado en #39 dejó Expo/React Native como candidato y exigió comprobar, no asumir, persistencia offline y concurrencia en Android, iPhone y web. Ignacio aprobó un spike aislado con datos ficticios; #33 conserva 8 horas oficiales de Diseño para este resultado.

La arquitectura de producción, los proveedores, identidad, seguridad, backups y perfiles técnicos siguen fuera de alcance. El spike debe producir evidencia honesta para esas decisiones, no una aplicación que parezca terminada.

## Goals / Non-Goals

**Goals:**

- Comprobar que un proyecto Expo puede ejecutar una misma pantalla mínima y almacenamiento local en el navegador.
- Diseñar y probar un núcleo de sincronización local-first reutilizable conceptualmente: outbox durable, push antes de pull, idempotencia y estado visible.
- Demostrar con dos cuentas ficticias las reglas acordadas para receta, cotización, pedido y pago.
- Entregar un protocolo accionable de Expo Go para Android/iPhone y separar esas pruebas manuales de la evidencia web automatizada.

**Non-Goals:**

- Elegir backend, proveedor, autenticación, base de datos remota, hosting o arquitectura de producto.
- Copiar código de PlanearIA, conectarse a Internet, guardar secretos o usar información de MACA.
- Implementar pantallas de catálogo, cotizador, pedidos o cobros reales.

## Decisions

### 1. Subproyecto Expo aislado y compatible con Expo Go

Se creará `spikes/expo-universal-sync` con `create-expo-app` y el template de Expo compatible con Expo Go. La pantalla vivirá en Expo Router y usará componentes React Native, `ScrollView` y estilos flexibles; es una herramienta de evidencia, no la UI final de MACA.

Se elige un subproyecto en vez de la raíz para que el rollback sea exactamente reversible y para impedir que una prueba se confunda con la aplicación comprometida. Se elige Expo sobre un PWA/Capacitor dentro de este spike porque fue el candidato aprobado y permite un mismo proyecto web/móvil; el spike conserva PWA/Capacitor como alternativa si la evidencia falla.

### 2. Persistencia SQLite detrás de una interfaz mínima

La interfaz `SpikeStore` guarda registros, la outbox y un log de conflictos. `SQLiteSpikeStore` usa `expo-sqlite` tanto en móvil como en web. La prueba web configuró Metro para WASM y no tiene fallback silencioso a memoria; SQLite persistió tras recargar. Expo sigue declarando web como alpha y exige COEP/COOP en el **servidor de hosting**: el servidor local no las emitió y el spike no lo interpreta como configuración de despliegue aprobada.

### 3. Modelo local-first y gateway simulado

Cada mutación recibirá `operationId`, actor, entidad, payload y estado. Primero se persiste localmente y después se encola. El gateway remoto simulado acepta operaciones una sola vez por `operationId`, asigna una secuencia de aceptación del servidor y permite emular caída temporal, rechazo y reconexión.

La sincronización hace push serial de pendientes antes de pull. Un pull fallido no escribe el store local. Los reintentos de red conservan la operación; un rechazo de contrato queda visible como error del spike. En web, `withExclusiveTransactionAsync` no existe; el store usa `withTransactionAsync` y el motor serializa las mutaciones de la instancia. Esta frontera simula el contrato futuro, no sustituye HTTP, autenticación ni proveedor.

### 4. Concurrencia por tipo de dato

Para una receta ficticia, la última mutación aceptada serialmente por el gateway gana para el campo editable y deja un log de la revisión anterior. El timestamp del teléfono nunca resuelve el orden.

Una cotización requiere `baseRevision`: si está desactualizada, el gateway devuelve conflicto y crea una revisión local visible en vez de sobrescribir. Un pedido aplica la misma guarda para su transición. Un pago es una anotación append-only con `operationId`; dos pagos distintos permanecen y repetir el mismo no duplica saldo.

### 5. Evidencia y límites de plataforma

Las pruebas unitarias usarán `MemorySpikeStore` y el gateway simulado para cubrir determinísticamente concurrencia y fallos. El smoke web usa el store SQLite real y verifica crear offline, recargar y recuperar, reconectar y mostrar resultado. Android/iPhone requieren Expo Go en hardware: se documentará una lista de pasos y solo se marcarán como verificados si alguien ejecuta y registra el resultado; Windows no puede afirmar un simulador iOS.

## Risks / Trade-offs

- [SQLite web alpha falla o no persiste] → Mantener el resultado como bloqueo explícito; evaluar un store web diferente o PWA/Capacitor en un change posterior.
- [El gateway en memoria ofrece una falsa seguridad de backend] → Limitar sus conclusiones al protocolo; el ADR posterior debe elegir y probar un proveedor real con perfiles de datos/seguridad activos.
- [Expo Go no soporta el SDK escogido en los dispositivos] → Registrar compatibilidad exacta y usar desarrollo nativo solo tras autorización/entorno correspondiente; no cambiar de SDK para ocultar el problema.
- [El UI del spike parece producto terminado] → Etiquetarlo como “Spike técnico”, usar datos evidentemente ficticios y documentar sus no-objetivos en pantalla y evidencia.
- [Dependencias añaden riesgo/costo] → Instalar solo paquetes oficiales necesarios, fijarlos en lockfile y registrar licencia/transitividad antes de archivar.

## Migration Plan

1. Crear el subproyecto y las pruebas sin tocar las fuentes de residencia ni los perfiles de producción.
2. Ejecutar pruebas unitarias y smoke web; registrar resultados positivos y negativos.
3. Entregar el protocolo de Expo Go para Android/iPhone; documentar sus resultados si hay dispositivos disponibles.
4. Proponer ADR únicamente con la evidencia del spike.

Rollback: borrar o revertir exclusivamente `spikes/expo-universal-sync` y su documentación. No hay migración, proveedor, datos externos ni usuarios que recuperar.

## Open Questions

- ¿SQLite web completa el smoke bajo los encabezados/WASM requeridos en el entorno local?
- ¿Qué versiones de Expo Go tienen los Android y iPhone disponibles para la comprobación manual?
- Después del spike, ¿la evidencia justifica una arquitectura Expo o conviene evaluar PWA/Capacitor?
- El ADR posterior deberá decidir propiedad de datos, proveedor, identidad, respaldo, retención, exportación y observabilidad.
