Originating issue: [#88](https://github.com/IgnacioBarEsp/maca-cotizador/issues/88)

Dependencias: [#39](https://github.com/IgnacioBarEsp/maca-cotizador/issues/39), [#33](https://github.com/IgnacioBarEsp/maca-cotizador/issues/33), [#85](https://github.com/IgnacioBarEsp/maca-cotizador/issues/85) y [#90](https://github.com/IgnacioBarEsp/maca-cotizador/issues/90), todas cerradas.

Plan maestro afectado: Residencia MACA 2026 ([backlog y horas](../../../../docs/residencia/05-backlog-and-hours.md) y [discovery técnico](../../../../docs/residencia/07-technical-discovery.md)).

## Why

El discovery está cerrado, y el spike aislado de Expo validó el núcleo local-first contra un gateway simulado en web, Android e iPhone. Todavía no hay decisión de producción para:
- la persistencia web;
- el backend y la identidad;
- la sincronización real;
- los respaldos;
- el hosting;
- la distribución.

Sin esa decisión no pueden empezar el modelo de datos (#32) ni los módulos: la secuencia operativa exige registrar el perfil técnico en una decisión versionada antes de instalar dependencias de producto.

La entrevista de diseño y el red team independiente del 30 de septiembre de 2026 produjeron una propuesta de USD 0. El red team encontró 28 hallazgos, 2 de ellos críticos, y la propuesta los resuelve todos. Ignacio pidió tres cosas:
- solo planes gratuitos;
- un alcance que una persona pueda terminar;
- un documento para escalar después.

Cuatro incógnitas deciden si la propuesta funciona, así que el ADR se aprueba con evidencia acotada y no solo con documentación:
- la atomicidad en D1 sin transacciones interactivas;
- la seguridad del vínculo con Firebase;
- la web sin conexión en iPhone;
- SQLCipher con Expo SDK 57 en Android.

## What Changes

- **ADR versionado** en [`08-architecture-decision.md`](../../../../docs/residencia/08-architecture-decision.md). Contiene:
  - el contexto, los criterios de decisión y la matriz de decisión, con las opciones descartadas y por qué;
  - la decisión de plataforma, distribución, almacenamiento local, servidor, identidad, protocolo de sincronización v1, imágenes, respaldos y restauración;
  - por componente: costo, límite gratuito, comportamiento al exceder ese límite, licencia o términos, salida y rollback;
  - los perfiles de evidencia que aplican y sus gates;
  - el aplazamiento de CodeGraph, GitNexus y los MCP;
  - lo que MACA decide en la sesión del 30 de octubre (#35).

  Nace como *Propuesto* y pasa a *Aprobado* solo con la evidencia de los spikes y la aprobación de Ignacio.
- **Documento de escalamiento** en [`09-scaling-path.md`](../../../../docs/residencia/09-scaling-path.md): disparadores, costos, pasos, qué no cambia en el código y quién aprueba cada pago.
- **Decisiones D-032 en adelante** en [`03-decisions.md`](../../../../docs/residencia/03-decisions.md), con dos ajustes:
  - el gate de D-019 se precisa para que aplique solo a datos personales;
  - la confirmación de D-029 pasa a la sesión del prototipo (#35), que ya estaba planeada, para permitir un piloto de 2 a 3 semanas con datos reales.
- **Actualizaciones de documentación:** discovery, requisitos, historia, backlog, índices de residencia y de evidencia, y revisión de las seis guías.
- **Micro-spikes aislados** en `spikes/production-architecture/`. Usan datos ficticios y cuentas de desarrollo de Ignacio, y cada uno tiene tiempo acotado y un fallback decidido de antemano:
  - núcleo de protocolo compartido;
  - servidor: Worker, D1, KV, vínculo con Firebase, protocolo v1 y simulador de convergencia;
  - cliente web: IndexedDB, service worker y arranque sin red;
  - build de desarrollo Android: SQLCipher, bloqueo, avisos locales y `allowBackup` en false.

  El build nativo de iPhone queda como gate posterior a la cuenta Apple.
- **Workflow de CI** que corre las pruebas del servidor y el simulador de convergencia.
- **Reglas de `.gitignore`** para los secretos locales y lo que generan los spikes.
- **Evidencia E-009:** resultados, versiones exactas, dispositivos, licencias y fallbacks usados.
- **Contexto de OpenSpec:** cuando se apruebe el ADR, se actualiza el contexto de `openspec/config.yaml`, que todavía dice que no hay nada seleccionado.

No hay código de producto, cuentas de MACA, datos reales, compras ni despliegue de producción. El change no agrega horas oficiales (#88 tiene 0 h); las horas reales van a la bitácora privada de Ignacio.

## Capabilities

### New Capabilities

- `production-architecture-decision`: contrato de la decisión versionada de arquitectura de producción. Exige:
  - aprobación del dueño respaldada por spikes;
  - costo, límites, licencia, salida y rollback por componente;
  - una base de costo cero con ruta de escalamiento;
  - spikes aislados, ficticios y sin secretos;
  - un simulador de convergencia;
  - casos negativos de identidad;
  - perfiles de evidencia declarados antes de activarse;
  - un gate de datos reales por tipo de dato.

### Modified Capabilities

- Ninguna. `technical-discovery-architecture` ya exige un change separado con el ADR, los perfiles, la decisión de costos y licencias, las reglas de privacidad y propiedad, las pruebas y el rollback antes de implementar. Este change cumple esa regla sin modificarla.

## Impact

- **Documentación:** el ADR, el documento de escalamiento, las decisiones, discovery, requisitos, historia, backlog, índices, guías y E-009.
- **Código:** subproyectos nuevos y aislados en `spikes/production-architecture/`, con dependencias fijadas exactamente y lockfiles. No hay código de producto.
- **Dependencias:** los spikes usan dependencias de código abierto con licencias permisivas, registradas en E-009.
- **Herramientas del repositorio:**
  - un workflow de CI nuevo y consultivo;
  - reglas de `.gitignore`;
  - el contexto de OpenSpec, después de la aprobación.

  El workflow que pertenece al constructor no se edita.
- **Sistemas externos:**
  - Ignacio crea cuentas de desarrollo gratuitas, sin tarjeta, en Cloudflare, Firebase y Expo;
  - el Worker de desarrollo en `workers.dev` y el proyecto Firebase de desarrollo solo tienen datos ficticios;
  - los builds de EAS usan la cuota mensual gratuita.

  Cada paso con cuentas es un gate manual.
- **GitHub:** #88 y su item del Project. El PR cierra #88 después de la aprobación.
- **Riesgos:**
  - el calendario;
  - tecnologías nuevas para Ignacio;
  - cambios en los planes gratuitos;
  - los secretos de desarrollo;
  - la deriva del constructor: el gate de readiness de `create-project-engineering-os` 0.2.0 exige que los perfiles activos sean exactamente `documentation` y `harness-tooling`, así que activar perfiles requiere una migración explícita.
- **Rollback:**
  - revertir el PR, lo que también elimina las carpetas de los spikes;
  - Ignacio borra los recursos de desarrollo;
  - no existen datos reales ni cuentas de MACA.
- **No objetivos:**
  - código de producto, cuentas de producción de MACA o datos reales;
  - comprar la cuenta Apple o publicar en las tiendas;
  - activar perfiles o actualizar el constructor;
  - instalar CodeGraph, GitNexus o servidores MCP.
