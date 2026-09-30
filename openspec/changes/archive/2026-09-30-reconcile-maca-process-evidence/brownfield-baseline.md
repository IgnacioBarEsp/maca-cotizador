# Brownfield baseline — reconciliación del proceso real de MACA

## 1. Estado actual

- La documentación de residencia (D-001 a D-011, promesas, requisitos, backlog de 500 horas y discovery) es del 27 al 30 de agosto de 2026.
- El material de MACA del 1 al 28 de septiembre vive en `docs/Residencia documentos tal cual/`, ignorada por Git mediante una regla local sin commit. El hash de `.gitignore` está registrado en `.project-constructor/state.json`.
- El spec aprobado vive en `docs/residencia/private/`, también ignorado.
- No existen protopersonas, mapas de empatía, journeys ni historias de usuario de MACA; solo hay ejemplos académicos de otra materia.
- No hay código de producto.

## 2. Superficie tocada

- `openspec/changes/reconcile-maca-process-evidence/`: artefactos, readiness, plan de reestructura y revisión de guías.
- `docs/residencia/`: `00` a `07`, la nueva `evidence/E-007-...`, las seis guías y el nuevo `ux/`.
- `scripts/check-residency-state.mjs` y `scripts/check-residency-state.test.mjs`.
- `.gitignore` y `.project-constructor/state.json`; este último solo se modifica mediante el sync del constructor.
- Issues y campos del GitHub Project #2, tras aprobación explícita.

## 3. Comportamiento actual

- El validador de residencia comprueba el artefacto de revisión de guías, pero no verifica que las carpetas privadas estén ignoradas.
- El registro de promesas conoce una sola posibilidad condicionada.
- D-004 excluye cualquier registro de clientes.
- El backlog tiene tareas vencidas cuyo contenido el material ya resolvió en parte.

## 4. Comportamiento objetivo

- El validador falla si una carpeta privada designada deja de estar ignorada o tiene archivos rastreados.
- La documentación distingue promesas, posibilidades condicionadas (catálogo y enlace de seguimiento) y fuera de alcance, con D-012 a D-026 trazables al material.
- Los entregables UX son localizables a dos saltos y cada afirmación cita evidencia o se marca como supuesto.
- El Project refleja la reestructura aprobada con 500 horas en tareas hoja.

## 5. Compatibilidad y legado

- **Decisiones anteriores:** D-004 se conserva como historia, marcada como sustituida; ninguna otra se contradice.
- **Validador:** conserva sus 11 pruebas y su interfaz actual; la nueva comprobación no requiere que existan las carpetas privadas, así que funciona en CI y en otra computadora.
- **Issues:** los cerrados siguen consultables.

## 6. Owner y fuentes

Owner: Ignacio Barboza Espinoza. Fuentes:
- el issue [#90](https://github.com/IgnacioBarEsp/maca-cotizador/issues/90);
- el spec privado aprobado el 29 de septiembre de 2026 (fuera de Git);
- [decisiones](../../../../docs/residencia/03-decisions.md);
- [promesas](../../../../docs/residencia/01-promise-registry.md);
- [backlog y horas](../../../../docs/residencia/05-backlog-and-hours.md);
- [discovery](../../../../docs/residencia/07-technical-discovery.md).

## 7. Evidencia prevista

- E-007 y los entregables UX;
- la prueba negativa del validador;
- la verificación de horas del Project;
- las validaciones del perfil activo;
- `residency-state-review.json`;
- la revisión adversarial independiente;
- `debt-assessment.json`.

Las horas reales solo se consignan si Ignacio las proporciona.

## 8. Exclusiones

- Código de producto, arquitectura, proveedor y perfiles técnicos.
- Datos reales de MACA y cuestionarios o respuestas de MACA como condición de cierre (D-027).
- Aviso de privacidad legal.
- Integraciones con plataformas externas.
