Cada spike tiene un tiempo acotado que se mide en horas de trabajo de Ignacio, incluido revisar y probar lo que prepara el asistente:

| Spike | Grupos | Tiempo |
|---|---|---|
| Backend | 3 y 5 | 16 h, más 8 h de simulador |
| Web | 6 | 8 h |
| Android | 7 | 8 h |

Si un spike se pasa de su tiempo, se aplica el fallback de [design.md](design.md) y se registra en E-009.

## 1. Preparación del change

- [x] 1.1 Crear `TLDR.md`, `brownfield-baseline.md` y un `readiness.json` pendiente, y validar en estricto el change con la CLI local de OpenSpec.
- [x] 1.2 Agregar a `.gitignore` las reglas de los spikes: `.dev.vars`, `.wrangler/`, `dist/`, las carpetas nativas generadas, `.expo/` y las llaves locales. Comprobarlas con `git check-ignore`, más un caso negativo: un archivo de secretos de prueba no debe quedar rastreable.

## 2. Núcleo de protocolo (`protocol/`)

- [x] 2.1 Definir los tipos del protocolo v1: operación, resultado por operación, taxonomía de errores, época, versión de protocolo y folio.
- [x] 2.2 Implementar la interfaz `RecordStore`, el store en memoria y una suite de contrato reutilizable que cubra:
  - el outbox ordenado por una columna local;
  - los acuses que borran la operación;
  - los conflictos;
  - las operaciones fallidas visibles;
  - los metadatos.
- [x] 2.3 Implementar el motor del cliente:
  - serialización y push antes de pull;
  - lotes de 20 y páginas de 500;
  - la cadena `prevOpId`;
  - un manejo distinto por cada código de error;
  - registros con pendientes que el pull no sobrescribe;
  - el procedimiento de cambio de época.

## 3. Servidor del spike en local (`server/`)

- [x] 3.1 Crear el proyecto Wrangler con dependencias fijadas, D1 y KV locales y la migración inicial. Las pruebas corren en `workerd` sin cuenta.
- [x] 3.2 Probar primero la atomicidad: `batch()` con la guarda de `changes()`, donde un duplicado y un conflicto deshacen el lote completo. Con ese resultado se decide entre D1 y el Durable Object, y la decisión queda registrada.
- [x] 3.3 Implementar el vínculo:
  - verificación del token con `jose`;
  - allowlist;
  - credencial de dispositivo guardada como hash;
  - código de dispositivo que no se reutiliza.

  Pruebas negativas: cuenta fuera del allowlist, token de otro proyecto, token vencido y `auth_time` antiguo.
- [x] 3.4 Implementar el push y el pull:
  - idempotencia;
  - revisión protegida y `prevOpId` en cotizaciones;
  - cambios por campo en materiales;
  - pedidos con `UNIQUE(quote_id)`;
  - pagos por anexión y reversa;
  - el borrado gana (410);
  - fusión de clientes con alias;
  - folio con marca del servidor y sufijo.
- [x] 3.5 Implementar la caducidad y la revocación en el servidor, la época del dataset y la versión de protocolo (426). Pruebas: un dispositivo revocado, y uno caducado que conserva su outbox.
- [x] 3.6 Construir el simulador de convergencia: semilla, fallas inyectadas e invariantes. Incluir un caso negativo: el simulador debe detectar una regresión introducida a propósito, por ejemplo sin idempotencia; después la regresión se retira.
- [x] 3.7 Agregar el workflow consultivo de CI que corre las pruebas y el simulador sobre `spikes/production-architecture/**`, sin tocar el workflow del constructor:
  - acciones fijadas a los mismos SHA que el workflow del constructor;
  - `contents: read`, sin secretos y con `timeout-minutes: 15` por job;
  - sus pasos (`npm ci`, typecheck, pruebas y exportación web) se reprodujeron en local con Node 24 (E-009).

  La primera ejecución en GitHub, con Node 22, solo puede ocurrir en el PR. Se registra en el cierre del repositorio, y un check ausente o cancelado no cuenta como éxito.

## 4. Cuentas de desarrollo (gate de Ignacio)

- [x] 4.1 Ignacio crea a su nombre, sin tarjeta, las cuentas gratuitas de Cloudflare, Firebase y Expo, acepta sus términos e inicia sesión en `wrangler` y `eas`. Se registra la fecha, sin identificadores de cuenta.
- [x] 4.2 Configurar el proyecto Firebase de desarrollo: dos usuarias ficticias creadas a mano, que vincularon dispositivos reales, y ningún secreto fuera de Wrangler o de archivos ignorados. **No se confirmaron** el registro deshabilitado ni la protección contra enumeración de correos; pasan al gate de las cuentas de producción (ADR, sección 12).

## 5. Servidor desplegado (spike de backend, parte remota)

- [x] 5.1 Desplegar el Worker de desarrollo con D1 y KV en `workers.dev`, con datos ficticios, y registrar la versión.
- [x] 5.2 Hacer el vínculo real con el Firebase de desarrollo (D3, D4, D10 y D11) y repetir contra el despliegue las pruebas negativas: token mal formado, token firmado por una llave desconocida, dispositivo revocado y dispositivo caducado. **No se ejecutaron** contra el despliegue la cuenta nueva fuera del allowlist ni un token auténtico de otro proyecto, porque Ignacio decidió avanzar sin ellas el 1 de octubre de 2026. Las cubren las pruebas locales (`link.test.ts`) y quedan como gate de las cuentas de producción.
- [x] 5.3 Revisar con dos dispositivos: ediciones concurrentes de una cotización, un tombstone que se propaga y el folio. Los resultados van a E-009. La edición concurrente con dispositivos físicos consta como reporte de Ignacio. En D1 real, la concurrencia también se probó con ráfagas automatizadas (revisión adversarial).

## 6. Cliente web (spike web)

- [x] 6.1 Crear la app Expo SDK 57 con el `RecordStore` de IndexedDB. La suite de contrato debe pasar en Node con `fake-indexeddb`.
- [x] 6.2 Agregar a la app:
  - service worker y exportación `single`;
  - `persist()` con su resultado visible;
  - una sola pestaña activa;
  - detección de `standalone`.

  El Worker la sirve en el mismo origen.
- [x] 6.3 Probar en el Chrome de escritorio del panel: arranque sin red y recarga con pendientes, sin perder nada.
- [x] 6.4 Ignacio prueba en Chrome Android: vínculo, captura sin conexión con la página abierta y sincronización (E-009). El arranque en frío sin red en Chrome Android, criterio de #88, pasó en la prueba de Ignacio del 3 de octubre de 2026 (revisión adversarial A5). **La prueba del iPhone en modo de pantalla de inicio no se ejecutó**, porque Ignacio la pospuso el 1 de octubre de 2026. Queda registrada como no ejecutada y como gate previo al piloto, y mientras tanto la web sin conexión en iPhone no se promete.

## 7. Build Android (spike Android)

- [x] 7.1 Configurar el build de desarrollo: SQLCipher, SecureStore, biometría, avisos y `allowBackup` en false. Agregar el `.easignore` y verificar con `eas build:inspect` que solo se sube la carpeta del spike.
- [x] 7.2 Compilar en EAS con la cuota gratuita. Ignacio lo instala en el Galaxy S21.
- [x] 7.3 Comprobar en el Galaxy S21:
  - la suite de contrato de SQLCipher pasa (8 de 8);
  - la llave de SecureStore abre la base, también después de un reinicio en frío con datos cifrados (prueba de Ignacio del 3 de octubre de 2026; revisión adversarial A16);
  - el bloqueo con huella funciona;
  - un aviso genérico se programa y se recalcula después de sincronizar;
  - una reinstalación pide vincular de nuevo y entrega un código nuevo (D11).

  **La alineación de 16 KB no se revisó en el APK de desarrollo**, porque no estaba en la computadora. Se revisa con `scripts/check-16kb-alignment.mjs` (autoprueba PASA) sobre el APK de producción, como gate previo al primer build de producción.

## 8. Documentación y decisiones

- [x] 8.1 Redactar el ADR `08-architecture-decision.md`, en estado *Propuesto*, con:
  - la matriz de decisión;
  - las fichas de componente;
  - los perfiles;
  - las herramientas;
  - lo que se decide en la sesión con MACA.
- [x] 8.2 Redactar `09-scaling-path.md`.
- [x] 8.3 Registrar D-032 en adelante en `03-decisions.md`, incluidas la precisión del gate de D-019 y el nuevo momento de D-029. Actualizar requisitos, discovery, historia, backlog e índices.
- [x] 8.4 Redactar E-009 con resultados, versiones, licencias, dispositivos, fallbacks y lo que no se ejecutó.
- [x] 8.5 Revisar las seis guías y registrar el resultado en `residency-state-review.json`.

## 9. Calidad, revisión y aprobación

- [x] 9.1 Validar la documentación: OpenSpec estricto, `residency:state:check`, enlaces relativos, que todo se encuentre en dos saltos y neutralidad.
- [x] 9.2 Validar el harness: `sync check`, `opsx check`, doctor JSON y una segunda ejecución sin deriva.
- [x] 9.3 Barrer datos privados y secretos en los archivos rastreados y nuevos, en el issue y en los mensajes de commit.
- [x] 9.4 Hacer una revisión adversarial independiente y corregir sus Blockers y Majors.
- [x] 9.5 Obtener la aprobación del ADR por Ignacio (estado *Aprobado*, con fecha y evidencia) y actualizar el contexto de `openspec/config.yaml`. Aprobado el 3 de octubre de 2026 ([#88](https://github.com/IgnacioBarEsp/maca-cotizador/issues/88#issuecomment-5976333683)).
- [x] 9.6 Capturar la deuda, completar el readiness y pasar `npm run sdd:ready:archive -- --change select-universal-production-architecture --run-local` sin FAIL. Después, archivar con la CLI local.

## Cierre del repositorio

Este paso queda fuera de la lista de tareas, como en los changes anteriores:
1. commits por rutas explícitas;
2. PR con `Closes #88`;
3. CI;
4. merge con aprobación de Ignacio;
5. #88 en `Completado` en el Project;
6. el issue de la migración de perfiles de evidencia (D-038), registrado como dependencia de #32 (revisión adversarial, A21).

Cada mutación remota necesita la aprobación de Ignacio en su momento.
