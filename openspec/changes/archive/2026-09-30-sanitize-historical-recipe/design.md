## Context

- `docs/residencia/history/README-pre-bootstrap.md` es el README original anterior al bootstrap. `04-history.md` lo presenta como antecedente que se conserva.
- Dos de sus líneas describen la receta de un modelo de MACA con sus cantidades. Una revisión independiente las comparó con la transcripción privada de los audios de julio: coinciden en valor y en orden. El modelo no tiene ficha técnica.
- D-007 y la regla de archivos originales de `00-context-and-sources.md` prohíben versionar recetas completas. El texto está en `main` desde el 17 de agosto de 2026.
- Un barrido privado de firmas de receta en los 244 archivos rastreados solo encontró ese pasaje. Las firmas salen de las 22 fichas técnicas y de la receta del audio de julio.
- El repositorio es privado.

## Goals / Non-Goals

**Goals:**

- Quitar las cantidades de la receta del archivo vigente sin cambiar el resto del documento histórico.
- Dejar una regla versionada (D-031) para futuros casos.
- Verificar con el barrido privado que no queda otra receta en los archivos rastreados.

**Non-Goals:**

- Reescribir el historial de Git, hacer force-push o purgar commits anteriores.
- Corregir otros contenidos del README histórico.
- Versionar las firmas de receta o el script del barrido, porque se derivan de fuentes privadas.

## Decisions

### Sustitución con nota visible, no borrado del pasaje

Se sustituye solo el paréntesis con las cantidades por una descripción genérica, y se agrega una nota de sanitización con la fecha y la decisión. El documento conserva su sentido: el sistema guarda cada modelo como receta.

Alternativas descartadas:
- **Borrar el archivo histórico:** pierde contexto de la historia del proyecto.
- **Moverlo a la carpeta privada:** rompe el enlace desde `04-history.md` y quita a la historia su antecedente público.

### No reescribir el historial de Git

El texto anterior sigue en commits previos. Reescribir el historial requiere force-push, está prohibido por los permisos del proyecto (`git:push-force`) y rompe clones y referencias. El repositorio es privado, así que el riesgo residual es bajo y queda aceptado en D-031. El riesgo tiene un disparador: antes de hacer público el repositorio o de dar acceso a terceros, Ignacio decide si se sanea el historial o si se entrega una copia sin historial.

### La regla se registra como decisión (D-031)

La excepción a conservar el texto histórico se versiona como decisión numerada. Así cualquier sanitización futura tiene un procedimiento: sustituir con nota, registrarlo en la historia, no reescribir Git y no copiar los valores a issues, commits, PRs ni evidencia.

### El barrido de firmas no se versiona

El barrido compara los archivos rastreados con pares cantidad-material de las recetas privadas. Versionarlo publicaría justamente esas firmas. Por eso vive fuera del repositorio y en la evidencia solo se registran conteos.

## Risks / Trade-offs

- [Se reproducen los valores en otro artefacto] → Descripciones genéricas en issue, commits, PR y evidencia. El barrido privado corre antes del archivo y hay una revisión adversarial independiente.
- [La sustitución altera el sentido del documento] → Solo se cambia el paréntesis y se deja nota. La revisión adversarial lo verifica.
- [El historial de Git sigue guardando el texto anterior] → Riesgo aceptado en D-031, porque el repositorio es privado.
- [El barrido no detecta una receta escrita de otra forma] → Además del barrido se hace una búsqueda de datos privados por patrones, y la revisión adversarial usa su propia búsqueda.

## Migration Plan

1. Sustituir el pasaje y agregar la nota en el README histórico.
2. Registrar D-031 en `03-decisions.md` y la sustitución en `04-history.md`.
3. Crear E-008 y enlazarla desde el índice de evidencia.
4. Ejecutar el barrido privado, la búsqueda de datos privados y las validaciones del perfil.
5. Hacer la revisión adversarial, archivar e integrar por PR.

**Rollback:** Revertir las demás ediciones documentales del PR **sin deshacer la sustitución del pasaje**, porque revertirla restauraría la receta (D-007, D-031). Si la redacción genérica o la nota tuvieran un problema, se corrigen en un change nuevo.

## Open Questions

Ninguna.
