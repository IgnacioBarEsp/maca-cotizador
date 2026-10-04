# Discovery técnico — arquitectura universal

Estado: **discovery cerrado. El 30 de septiembre de 2026 se propuso la arquitectura de producción en el [ADR-001](08-architecture-decision.md) (D-032 a D-041), actualizado del 1 al 3 de octubre, con evidencia de micro-spikes en [E-009](evidence/E-009-production-architecture-spikes.md); Ignacio lo aprobó el 3 de octubre de 2026 en #88. Antes de eso, la validación física del spike Expo/React Native se había completado. #85 pasó el recorrido en Galaxy S21 con Android 15 (Expo Go/Chrome) e iPhone 16 Pro con iOS 26.6.1 (Expo Go/Safari), incluidos conflictos repetidos sin bloqueo. Expo Go y Chrome eran las últimas versiones de tienda descargadas para la prueba, sin números de compilación capturados; la deuda menor de reproducibilidad se conserva en E-006. Los proveedores y cualquier instalación de producción esperan la aprobación del ADR-001**. El 29 de septiembre de 2026 se agregaron insumos nuevos para ese ADR a partir del proceso real de MACA (ver la sección "Insumos nuevos para el ADR").

## Hechos que la tecnología debe respetar

- Una sola experiencia funcional para Android y iPhone; Mayra y Stephanie podrán usar ambos sistemas.
- La web debe servir tanto en computadora como en celular.
- Mayra y Stephanie tienen identidad separada y capacidades equivalentes.
- El trabajo esencial continúa sin internet y se sincroniza al reconectarse.
- Pueden existir cambios simultáneos. La preferencia de Ignacio es que prevalezca el último cambio aceptado al sincronizar, sin confiar en el reloj del teléfono ni perder trazabilidad.
- Costos, recetas y datos de cliente son privados. La información compartida con un cliente excluye costos y márgenes.
- Es una residencia de 500 horas oficiales llevada por una sola persona; la operación, mantenimiento y costo deben ser proporcionales.

## Alternativas comparadas

| Alternativa | Fortalezas | Riesgos o costo de decisión | Lectura para MACA |
|---|---|---|---|
| A. Expo / React Native + núcleo de dominio compartido | Está orientado a Android/iOS, puede entregar web y su ecosistema ofrece módulos nativos. Expo es de código abierto y sus herramientas centrales tienen licencia MIT; sus servicios EAS son opcionales. | El soporte web de `expo-sqlite` está marcado como alpha y requiere configuración adicional; no se debe asumir que la persistencia web sea idéntica sin un spike. Sigue faltando decidir identidad, servidor y sincronización. | Candidato preferido porque sigue la dirección solicitada y permite probar una sola experiencia móvil/web, condicionado a resolver la capa de persistencia web. |
| B. Aplicación web/PWA React + Capacitor | Prioriza la web y Capacitor puede empaquetar una aplicación web existente para Android/iOS. La UI web y el acceso desde navegador son directos. | La aplicación nativa depende del bundle web y de su ciclo de sincronización con proyectos iOS/Android; se debe validar almacenamiento, compartir y comportamiento offline en dispositivos. | Alternativa viable si la web resulta la superficie principal, pero no aporta por sí sola una respuesta más simple a la operación local-first. |
| C. Flutter | Su documentación declara un mismo código para iOS, Android y navegador. | Introduce Dart y un ecosistema distinto al candidato pedido; implica una curva de mantenimiento adicional para una persona y no reduce la decisión de datos/sync. | Alternativa de control razonable, pero con costo de aprendizaje mayor para este contexto. |

Fuentes oficiales consultadas: [Expo: desarrollo y licencias](https://docs.expo.dev/workflow/overview/), [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/), [Capacitor: integración con una web existente](https://capacitorjs.com/docs/getting-started) y [Flutter web](https://docs.flutter.dev/platform-integration/web).

## Recomendación propuesta, no aprobada

Investigar primero la alternativa A: una aplicación Expo/React Native con un núcleo de dominio independiente de la interfaz, persistencia local detrás de una abstracción y un protocolo de sincronización que se defina después. En móvil, SQLite es un candidato local; para web se deberá probar y decidir una adaptación de persistencia porque la propia documentación de Expo marca el soporte web de `expo-sqlite` como alpha.

La recomendación no selecciona todavía una base de datos remota, proveedor de identidad, backend ni herramienta de sincronización. Tampoco activa perfiles UI, auth-security, data-migration-sync, backend-api o infra-deploy.

## Resultado del spike aislado #33

El 28 de agosto de 2026 se creó `spikes/expo-universal-sync` con Expo SDK 54 y `expo-sqlite` 16.0.10, datos completamente ficticios y un gateway en memoria. En Chrome de escritorio se verificaron: guardar una receta sin conexión, conservar su operación local, reconectar, reintentar de forma idempotente, proteger una cotización desactualizada como conflicto visible, mantener anotaciones de pago independientes y recuperar los registros tras recargar la página. Las pruebas lógicas, TypeScript, lint y el export estático web también pasaron.

El resultado es favorable para seguir evaluando Expo, pero no constituye una selección de arquitectura: el gateway no es HTTP ni proveedor real, no hay identidad y no se probó un conflicto entre dispositivos físicos. El 30 de agosto Ignacio confirmó el flujo base en Expo Go Android/iPhone y Chrome Android/Safari iPhone. Al repetir operaciones incompatibles, los conflictos quedaron visibles sin congelar la app ni sobrescribir la cotización; E-006 identifica modelos y sistemas, y registra como deuda menor la ausencia del número de build de Expo Go/Chrome. En web, `expo-sqlite` funcionó en el entorno de desarrollo con Metro configurado para WASM; la respuesta local no emitió COEP/COOP y `crossOriginIsolated` fue `false`. La documentación oficial aún exige esas cabeceras en el servidor de hosting, por lo que esa configuración y prueba de despliegue siguen siendo un gate explícito. Véase también [E-004](evidence/E-004-expo-universal-sync-spike.md).

## Aprendizaje de PlanearIA y política propuesta para MACA

PlanearIA ya resuelve correctamente la parte que MACA debe aprovechar: primero guarda localmente, agrega una operación durable a una cola por entidad, hace **push antes de pull** y reconcilia el pull sin reemplazar un create/update/delete que aún sigue pendiente. Si el pull falla, no toca los datos locales. La cola evita carreras dentro del mismo dispositivo, conserva operaciones sin penalizarlas cuando no hay red, detiene el ciclo si la sesión falló y deja los fallos permanentes en una cola visible.

Su límite actual es importante: el backend acepta actualizaciones completas sin una revisión de servidor que detecte dos ediciones concurrentes. Por tanto, en el mismo registro puede terminar ganando la última escritura que el servidor recibe; no existe un merge por campo ni un historial de versiones suficiente para recuperar la alternativa. Eso protege trabajo desconectado en el dispositivo, pero no es todavía una política de conflicto apta para una cotización, un pedido o un anticipo de MACA.

La propuesta para MACA conserva ese patrón local-first y lo hace explícito:

| Tipo de información | Regla propuesta al reconectar |
|---|---|
| Datos editables de catálogo y receta | Gana el último cambio que el servidor **acepta** para el mismo campo, no la hora que declare un dispositivo. Se conserva la revisión anterior con quién y cuándo la cambió, y se muestra un aviso breve si llegó un cambio de la otra cuenta. |
| Cotización | Se conserva como una revisión identificable. Si una usuaria edita una cotización que cambió en otra cuenta, el sistema avisa y permite conservar la última revisión aceptada o crear una nueva revisión antes de compartirla. Una cotización compartida no cambia silenciosamente para el cliente. |
| Pedido, estado y notas operativas | Se aplica una transición contra la revisión esperada. Si otra cuenta ya cambió el pedido, se informa antes de reemplazar un estado o una nota. |
| Anticipos, pagos anotados y ajustes de saldo | Nunca se resuelven reemplazando todo el registro: cada anotación es una operación independiente con identificador único, para que dos registros no se borren entre sí. Esto sigue siendo informativo; no procesa cobros. |
| Borrados | Se sincronizan como una marca durable, para que un pull atrasado no haga reaparecer un ramo o pedido eliminado. |

En términos sencillos, para los datos cotidianos se cumple la preferencia de “la última sincronización confirmada gana”. En los datos que afectan una entrega, un precio ya compartido o un saldo, el sistema no puede escoger silenciosamente entre dos cambios completos: conserva versiones o anotaciones y pide una decisión breve cuando verdaderamente hay choque.

## Insumos nuevos para el ADR (29 de septiembre de 2026)

El material de septiembre y las decisiones D-012 a D-030 ([E-007](evidence/E-007-maca-process-reconciliation.md)) agregan requisitos que el ADR #88 debe cubrir sin darlos por resueltos:

1. **Avisos locales (D-015):** notificaciones programadas en el dispositivo y recalculadas en cada sincronización, con resumen diario. Hay que considerar el límite de 64 avisos programados en iOS, los permisos negados y las alarmas exactas en Android. La web solo muestra alertas dentro de la app.
2. **Vinculación de dispositivos y folio (D-016):** el servidor asigna al vincular un código de dispositivo que nunca se reutiliza, y rechaza folios repetidos. El primer vínculo requiere conexión.
3. **Primitivas de sincronización (D-013, D-019):**
   - fusión de fichas de cliente por teléfono normalizado;
   - borrado y anonimización propagados como tombstones que ninguna fusión revive;
   - D-010 se conserva para cotizaciones, pedidos y pagos.
4. **Imágenes (D-022):** fotos de catálogo e imágenes de referencia comprimidas, con límites y cuotas por dispositivo.
5. **Web sin conexión (D-021):** solicitud de almacenamiento persistente, aviso permanente de pendientes y una prueba de desalojo. Por ejemplo, Safari borra el almacenamiento de un sitio no instalado tras 7 días sin visitarlo.
6. **Seguridad del dispositivo y de la conexión (D-020):** cifrado en tránsito y local, bloqueo con PIN o biometría, caducidad de sesión y revocación con borrado local al reconectar.
7. **Retención (D-019, D-029):** anonimización de clientes inactivos y de destinatarios, y borrado a petición. Los plazos propuestos son 24 meses sin compras para clientes y 30 días después de la entrega para destinatarios. No se cargan datos reales hasta que MACA los confirme.
8. **Evidencia de entrega (D-028):** solo nombre, parentesco, fecha y hora de quien recibe; no se almacenan fotos ni firmas. El nombre y el parentesco se anonimizan con los datos del destinatario (D-029).
9. **Operación (D-023):** cuentas y costos a nombre de MACA; prioridad a bajo costo y bajo mantenimiento; runbook de respaldo y restauración para la entrega.
10. **Superficies:** además de teléfonos y web, MACA cotiza hoy en una tablet con una hoja de cálculo en la nube.

## Gates antes de aprobar la arquitectura

1. Conservar #85 como evidencia física cerrada y capturar los builds exactos antes de una repetición futura; web de escritorio ya tiene evidencia automatizada en E-004.
2. Definir por diseño (D-027) cuáles acciones deben poder hacerse sin conexión y qué tan pronto necesitan ver el cambio de la otra usuaria, a partir de la evidencia: cotizan desde la tienda y desde casa, y a veces entre las dos. Ellas lo revisan en la prueba del prototipo (#35). Como el ADR se aprueba antes de esa prueba, se toma el supuesto más exigente, todas las acciones esenciales sin conexión (D-002), para que la revisión solo pueda relajarlo.
3. Repetir en Android y iPhone el spike de persistencia: crear, editar y recuperar datos locales después de cerrar la aplicación. Web de escritorio ya pasó la recarga con SQLite real.
4. Validar la política propuesta con dos dispositivos y un servicio remoto real: el gateway ficticio ya cubrió último cambio aceptado para información editable, revisiones para cotizaciones, transiciones protegidas para pedidos y operaciones anexas para anticipos/pagos.
5. Definir propiedad de datos, identidad, respaldo, retención y exportación de datos antes de operar con datos reales.
6. Comparar costos, límites, licencia y rollback de los proveedores candidatos antes de activar alguno.
7. El spike separado de Expo/React Native se realizó sin datos privados ni proveedores contratados; su resultado físico favorable no elimina el ADR ni los gates de producción.
8. Probar con datos ficticios, en Android e iPhone, los avisos locales recalculados tras sincronizar (D-015), y en web la persistencia ante desalojo del navegador (D-021).
9. Validar con dos dispositivos la fusión de clientes, los tombstones de borrado y anonimización, y la unicidad del folio tras reinstalar (D-013, D-016, D-019).
10. Confirmar que las cuentas, costos y el runbook de operación pueden quedar a nombre de MACA (D-023), y que no se cargarán datos reales sin plazos de retención (D-019).
11. Aprobar un ADR y los perfiles de evidencia correspondientes; solo entonces iniciar código de producto.

## Pruebas que debe exigir la decisión posterior

- Cotizar y registrar un pedido sin conexión; reiniciar la aplicación y recuperar el trabajo pendiente.
- Reconectar y sincronizar sin duplicar operaciones.
- Simular dos cambios sobre la misma receta, cotización y pedido desde cuentas distintas; comprobar el ganador, la revisión conservada y el aviso o confirmación que corresponda.
- Registrar dos anticipos sin conexión desde cuentas distintas; reconectar y confirmar que ambos permanecen sin duplicarse.
- Verificar que una salida compartida excluye costos internos en las tres plataformas.
- Restaurar una copia de seguridad o punto de recuperación sin perder datos confirmados.

## Confirmaciones y pregunta abierta

- Mayra y Stephanie usarán Android y iPhone.
- La web se usará en computadora y celular.
- La preferencia de conflicto es “última sincronización confirmada gana”; la política propuesta limita esa regla a información editable y protege cotizaciones, pedidos y anotaciones de pago como se describe arriba.
- El tiempo para que un cambio aparezca en la otra cuenta quedó definido en el ADR-001: el cambio se sube de inmediato y la otra cuenta lo ve en su siguiente consulta, cada 12 segundos con la app abierta (cadencia adoptada de PlanearIA, E-009).

## Aprobación registrada

El 3 de octubre de 2026 Ignacio aprobó el ADR-001 ([#88](https://github.com/IgnacioBarEsp/maca-cotizador/issues/88#issuecomment-5976333683)). Los gates que siguen pendientes están en la sección 12 del ADR.

El 30 de septiembre de 2026 Ignacio aprobó proponer el ADR #88 (Change 2) con base de USD 0, y el 1 de octubre se registraron los micro-spikes en E-009. Los gates que siguen pendientes están en la sección 12 del ADR.

El 28 de agosto de 2026 Ignacio aprobó abrir el spike acotado de Expo/React Native. Esta aprobación permite investigar y probar persistencia/sincronización multiplataforma con datos ficticios; no selecciona proveedor, no incorpora datos de MACA, no habilita cuentas reales ni autoriza una implementación de producción.
