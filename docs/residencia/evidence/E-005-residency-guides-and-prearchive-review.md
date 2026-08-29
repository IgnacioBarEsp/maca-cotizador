# E-005 — guías vigentes y revisión documental pre-archive

- **Fecha:** 28 de agosto de 2026
- **Issue / Project:** [#83](https://github.com/IgnacioBarEsp/maca-cotizador/issues/83) / [Residencia MACA 2026](https://github.com/users/IgnacioBarEsp/projects/2)
- **Cambio OpenSpec:** `keep-residency-guides-current`
- **Objetivo:** conservar actualizadas las vistas que Ignacio usa para orientarse y exigir su revisión antes de archivar trabajo SDD.
- **Horas reales invertidas:** pendientes de dato proporcionado por Ignacio; no se registra cero ni una estimación como tiempo real.
- **Datos privados:** ninguno. Sólo se compararon estructura, clasificación y estado sanitizado; no se copiaron recetas, costos, contactos, audio, fotografías ni valores de los archivos de MACA.

## Deriva detectada

Los seis documentos históricos del Desktop tenían fecha del 24 de agosto y seguían siendo útiles como formato, pero no como estado actual:

| Tema | Documento histórico | Fuente vigente aplicada |
|---|---|---|
| Resumen de materiales y reportes de temporada | Los clasificaba como trabajo futuro. | Son promesas internas según `01-promise-registry.md` y D-005. |
| Horas | Usaba siete grupos 60/55/55/80/140/55/55. | El plan único actual usa nueve fases y 500 horas en tareas hoja. |
| Plataforma | Excluía aplicación móvil nativa y asumía una sola web. | La dirección vigente es universal Android/iPhone/web; arquitectura final aún pendiente. |
| Reunión | Presentaba una observación amplia como siguiente bloqueo general. | Sólo la validación de reglas ambiguas bloquea el motor; dispositivos, arquitectura y normalización pueden avanzar. |
| Estado técnico | No incluía discovery ni spike. | Web de escritorio ya tiene evidencia E-004; pruebas físicas y ADR siguen pendientes. |

Los originales no se editaron ni borraron. Las seis vistas vigentes se crearon en `docs/residencia/guia` y enlazan las fuentes canónicas en lugar de copiar sus detalles completos.

## Contrato implementado

Cada change activo incorpora `residency-state-review.json` con identidad, issue, fecha, evidencia y una entrada por guía. Los estados permitidos son:

- `updated`: el contenido cambió por efecto del change;
- `reviewed-no-change`: se comparó y continúa correcto;
- `not-applicable`: se revisó la frontera y se explica por qué no aplica.

El validador Node comprueba confinamiento, JSON, identidad, fecha, evidencia, las seis rutas exactas, unicidad, estados, justificaciones y existencia de fuentes canónicas. `sdd:ready:archive` lo ejecuta antes del readiness original de Project Engineering OS.

## Evidencia automática

- La primera ejecución real sin artefacto terminó con exit code 1 y el mensaje `Falta .../residency-state-review.json`; esto demuestra que el gate no deja pasar una revisión omitida.
- `npm run residency:state:test`: 11 pruebas, 11 PASS, 0 FAIL. Incluye caso válido, recuperación al restaurar el artefacto y rechazos por artefacto ausente, path traversal, estado desconocido, guía duplicada, justificación vacía, fuente faltante, evidencia faltante, fuente no enlazada y guía ausente del índice.
- `npm run residency:state:check`: PASS para el artefacto real de `keep-residency-guides-current`.
- `npm run openspec:validate`: 4 items PASS, 0 FAIL.
- Verificación de enlaces relativos: 29 Markdown antes del archivo y 30 después del archivo, con 0 destinos faltantes al cierre.
- `npm run project-os:check`: sync, ownership/OPSX y deuda en PASS después de sincronizar el state generado esperado.
- `npm run project-os:doctor:json`: 12 PASS, 0 FAIL, 4 WARN esperados y 13 SKIP de perfiles inactivos.
- `npm run project-os:bootstrap` y la comprobación posterior: `IN_SYNC`, sin mutación ni drift.
- `git diff --check`: PASS.
- Escaneo acotado de literales privados en guías, E-005, change y scripts: sin coincidencias.
- `npm run sdd:ready:archive -- --change keep-residency-guides-current --run-local`: revisión de guías PASS seguida de Project OS con 18 PASS, 0 FAIL y 0 EXCEPTION.
- OpenSpec sincronizó cuatro requisitos a `openspec/specs/residency-document-maintenance/spec.md` y archivó el change como `2026-08-29-keep-residency-guides-current`.

## Limitación honesta

El validador prueba integridad y trazabilidad, no puede comprender por sí solo si una frase representa fielmente una conversación o decisión. Por eso siguen siendo obligatorias la evidencia enlazada y la revisión adversarial. La fecha de modificación nunca se usa como sustituto de revisión.

## Rollback

Revertir conjuntamente las seis guías, `scripts/check-residency-state.mjs`, sus pruebas y los comandos de `package.json`. Las fuentes canónicas anteriores, los documentos históricos del Desktop y el readiness original permanecen intactos y recuperables.

La prueba de recuperación retiró el artefacto dentro de un fixture temporal, comprobó el fallo y restauró exactamente el JSON; la misma validación volvió a PASS. No se eliminó ni modificó información real.

## Revisión adversarial

| Hallazgo intentado | Clasificación inicial | Resolución |
|---|---|---|
| El README raíz aún afirmaba que product discovery no había empezado. | Major | Corregido para separar discovery/spike terminados de implementación y arquitectura de producción pendientes. |
| El primer validador comprobaba fuentes existentes, pero una guía podía omitir el enlace y seguir pasando. | Major | Corregido: ahora analiza enlaces locales, exige cada fuente canónica y comprueba los dos saltos desde el README raíz. |
| Un timestamp podría presentarse falsamente como prueba de vigencia. | Question | El contrato usa revisión explícita por guía y documenta que la verdad semántica requiere evidencia/revisión humana. |
| `not-applicable` podría convertirse en una omisión silenciosa. | Major | Corregido en contrato y pruebas: no permite omitir la entrada ni dejar la justificación vacía. |
| El nuevo comando podría sustituir o perder argumentos del gate oficial. | Major | La ejecución real mostró primero `PASS residency-state-review` y después Project OS recibió `--change keep-residency-guides-current`; el gate oficial conserva ownership. |
| Los documentos migrados podrían publicar material privado. | Blocker | El contenido es sanitizado y el escaneo acotado no encontró identificadores; los originales permanecen fuera de Git. |
| Al mover el change a `archive`, el enlace relativo del proposal podía conservar la profundidad anterior. | Minor | El chequeo post-archive lo detectó, se añadió un nivel a la ruta y la revisión de 30 Markdown terminó sin enlaces faltantes. |

Resultado final: **0 Blockers y 0 Majors abiertos**. Permanece una limitación aceptada: ninguna validación estructural puede certificar por sí sola la veracidad de una afirmación humana; se conserva la revisión adversarial y la evidencia enlazada como controles complementarios.

## Degradaciones declaradas

- El doctor marca el working tree como WARN porque contiene este change activo; es evidencia esperada, no drift sin clasificar.
- GitHub Project, CI local y sincronización GitHub de deuda no tienen recibos opt-in del doctor. La pertenencia de #83 al Project sí pasó el DoR y la CI se verificará después del push/PR.
- Trece perfiles de producto permanecen en SKIP porque este change sólo activa documentación y harness-tooling; no se interpretan como PASS.
