# Sistema de evidencia para el reporte final

## Decisión de documentación

No se creará un Word nuevo cada vez que termina una tarea: sería difícil de revisar, propenso a contradicciones y no garantiza que la evidencia corresponda al cambio. La fuente de trabajo será Markdown versionado en esta carpeta y sus enlaces a issue, OpenSpec, pruebas, PR y material autorizado. En los hitos administrativos y al cierre se generará una versión Word a partir de esa fuente revisada.

## Flujo por cambio SDD

1. El issue describe el resultado y se agrega al Project.
2. El cambio OpenSpec fija propuesta, diseño, requisitos, tareas, riesgos, pruebas y no-alcances.
3. Mientras se realiza el trabajo, se crea o actualiza una nota corta en [evidence](evidence/README.md) con enlaces y resultados.
4. Antes de archivar se revisa el paquete con una mirada adversarial: consistencia entre promesa, especificación, cambio, pruebas, horas y evidencia.
5. El change crea `residency-state-review.json` y revisa las seis [guías para Ignacio](<guia/00 EMPIEZA AQUI.md>). Cada guía queda `updated`, `reviewed-no-change` o `not-applicable`, siempre con una justificación y una evidencia existente.
6. `npm run sdd:ready:archive -- --change <nombre> --run-local` valida primero esa revisión y después ejecuta el gate original de Project Engineering OS.
7. Tras PR/CI/merge, el issue se cierra y el Project se actualiza. La evidencia se vuelve material directo del reporte.

El control automático comprueba que el artefacto, las guías, sus fuentes y la evidencia existan y sean coherentes en estructura. No puede decidir por sí solo si una afirmación humana es verdadera; esa responsabilidad permanece en la evidencia y la revisión adversarial.

El artefacto mínimo usa esta forma:

```json
{
  "schemaVersion": "1.0.0",
  "change": "nombre-del-change",
  "issue": 123,
  "reviewedOn": "YYYY-MM-DD",
  "evidenceRef": "docs/residencia/evidence/E-000-ejemplo.md",
  "reviews": [
    {
      "guide": "docs/residencia/guia/00 EMPIEZA AQUI.md",
      "status": "updated",
      "rationale": "Qué se revisó y por qué cambió o permaneció igual.",
      "canonicalSources": ["docs/residencia/README.md"]
    }
  ]
}
```

El arreglo real debe contener exactamente las seis guías. `not-applicable` no permite omitir una entrada ni dejar su razón vacía.

## Registro mínimo por evidencia

Cada archivo de evidencia debe incluir:

```md
# E-<número> — <resultado verificable>

- Fecha:
- Issue / Project:
- Cambio OpenSpec:
- Objetivo y promesa relacionada:
- Qué se hizo:
- Resultado verificable y enlaces:
- Pruebas / revisión adversarial:
- Horas reales invertidas:
- Riesgos, límites y siguientes pasos:
- Datos privados: ninguno / descripción sanitizada de la autorización:
```

## Horas reales

Las horas reales se registran a diario en una **bitácora privada** fuera de Git: fecha, actividad, horas e issue relacionado. Cada evidencia consigna solo el **total** del change, con el número que proporciona Ignacio (D-025). El asistente no estima ni inventa horas; si falta el dato, la evidencia lo declara pendiente. Las horas de julio a septiembre se reconstruirán desde la bitácora, apoyándose en commits, issues y calendario.

## Paquete para el reporte final

Al terminar cada hito, el reporte se compone desde cinco capas:

| Capa | Fuente |
|---|---|
| Necesidad y alcance | Contexto, promesas, requisitos y decisiones vigentes. |
| Experiencia de usuario | Protopersonas, mapas de empatía, journeys e historias en [ux](ux/README.md). |
| Método de trabajo | Cambios OpenSpec, issues y PRs. |
| Resultados | Evidencia por cambio, pruebas y demostraciones autorizadas. |
| Administración | Backlog de 500 horas, totales de horas reales, manuales, capacitación y actas. |

Antes de elaborar el Word final se ejecutará una revisión adversarial documental: verificar que cada afirmación de funcionalidad tenga evidencia, que ninguna promesa quede marcada como entregada sin prueba, que las horas no estén duplicadas y que no haya datos privados. El Word será una exportación del expediente revisado, no una segunda fuente de verdad.
