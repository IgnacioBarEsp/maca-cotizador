# Sistema de evidencia para el reporte final

## Decisión de documentación

No se creará un Word nuevo cada vez que termina una tarea: sería difícil de revisar, propenso a contradicciones y no garantiza que la evidencia corresponda al cambio. La fuente de trabajo será Markdown versionado en esta carpeta y sus enlaces a issue, OpenSpec, pruebas, PR y material autorizado. En los hitos administrativos y al cierre se generará una versión Word a partir de esa fuente revisada.

## Flujo por cambio SDD

1. El issue describe el resultado y se agrega al Project.
2. El cambio OpenSpec fija propuesta, diseño, requisitos, tareas, riesgos, pruebas y no-alcances.
3. Mientras se realiza el trabajo, se crea o actualiza una nota corta en [evidence](evidence/README.md) con enlaces y resultados.
4. Antes de archivar se revisa el paquete con una mirada adversarial: consistencia entre promesa, especificación, cambio, pruebas, horas y evidencia.
5. Tras PR/CI/merge, el issue se cierra y el Project se actualiza. La evidencia se vuelve material directo del reporte.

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

## Paquete para el reporte final

Al terminar cada hito, el reporte se compone desde cuatro capas:

| Capa | Fuente |
|---|---|
| Necesidad y alcance | Contexto, promesas, requisitos y decisiones vigentes. |
| Método de trabajo | Cambios OpenSpec, issues y PRs. |
| Resultados | Evidencia por cambio, pruebas y demostraciones autorizadas. |
| Administración | Backlog de 500 horas, horas reales, manuales, capacitación y actas. |

Antes de elaborar el Word final se ejecutará una revisión adversarial documental: verificar que cada afirmación de funcionalidad tenga evidencia, que ninguna promesa quede marcada como entregada sin prueba, que las horas no estén duplicadas y que no haya datos privados. El Word será una exportación del expediente revisado, no una segunda fuente de verdad.
