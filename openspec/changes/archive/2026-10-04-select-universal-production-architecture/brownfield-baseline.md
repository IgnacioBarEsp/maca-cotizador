# Brownfield baseline — ADR de la arquitectura universal de producción

## 1. Estado actual

- [`07-technical-discovery.md`](../../../../docs/residencia/07-technical-discovery.md):
  - recomienda Expo / React Native, sin aprobar una arquitectura de producción;
  - lista los insumos 1 a 10 y los gates 1 a 11 del ADR;
  - registra que el soporte web de `expo-sqlite` está en alfa.
- `spikes/expo-universal-sync` (Expo SDK 54, `expo-sqlite` 16.0.10) cubre lo siguiente:
  - **outbox y orden:** hay un outbox con push antes de pull, pero solo maneja `OfflineError` y ordena los pendientes por la hora del dispositivo;
  - **gateway:** es simulado; borra los registros sin tombstones y protege la revisión de cotizaciones y pedidos;
  - **evidencia:** E-004 y E-006 tienen los resultados en web, Android e iPhone.
- [`03-decisions.md`](../../../../docs/residencia/03-decisions.md) llega hasta D-031. Dos decisiones condicionan este change:
  - D-019 impide cargar datos reales sin plazos de retención;
  - D-029 deja esa confirmación para la capacitación (#70).
- `.project-os/profiles.json` y `.project-constructor/config.json` tienen activos solo `documentation` y `harness-tooling`. El gate de readiness de `create-project-engineering-os` 0.2.0 exige exactamente ese conjunto, y `config.json` sigue en la etapa `environment-bootstrap`.
- `openspec/config.yaml` dice que no hay producto, framework, base de datos ni proveedor seleccionado.
- No existe código de producto, servidor, cuenta de proveedor ni workflow de CI para spikes.

## 2. Superficie tocada

- `openspec/changes/select-universal-production-architecture/`: artefactos, readiness, revisión de guías y deuda.
- Nuevos:
  - `docs/residencia/08-architecture-decision.md`;
  - `docs/residencia/09-scaling-path.md`;
  - `docs/residencia/evidence/E-009-...`.
- Actualizados:
  - `03-decisions.md`, `02-requirements.md` y `07-technical-discovery.md`;
  - `04-history.md` y `05-backlog-and-hours.md`;
  - los índices de residencia y de evidencia, y las seis guías.
- `spikes/production-architecture/`: `protocol/`, `server/`, `client/` y su README.
- Configuración del repositorio:
  - `.github/workflows/spikes-production-architecture.yml` (nuevo);
  - `.gitignore`;
  - `.easignore`;
  - el contexto de `openspec/config.yaml`, después de la aprobación.
- La spec principal `production-architecture-decision`, al archivar.
- Externo:
  - #88 y su item del Project;
  - las cuentas de desarrollo de Ignacio (Cloudflare, Firebase y Expo), con datos ficticios.

## 3. Comportamiento actual

- La sincronización solo existe contra un gateway en memoria. No hay identidad, idempotencia en un servidor real, tombstones, folio ni época.
- La web depende de un módulo en alfa y no arranca sin red, porque no hay service worker.
- No hay una decisión de costos, cuentas, respaldos ni escalamiento.

## 4. Comportamiento objetivo

- **ADR:** aprobado con evidencia, con costo, límite, licencia, salida y rollback por componente, y con los perfiles declarados.
- **Simulador de convergencia:** pasa en CI con fallas inyectadas.
- **Identidad:** las pruebas negativas pasan.
- **Web:** arranca sin red en Chrome, y en iPhone en modo de pantalla de inicio o con el fallback declarado.
- **Android:** el build abre la base cifrada y programa un aviso con texto genérico.
- **Escalamiento:** el documento existe, y las decisiones D-032 en adelante están registradas.

## 5. Fuera de alcance

- Código de producto, cuentas de producción, datos reales y compras.
- Activar perfiles, cambiar la etapa del constructor o actualizarlo.
- Los respaldos automáticos funcionando, porque su ensayo es un gate previo a los datos reales.
- El build nativo de iPhone.
