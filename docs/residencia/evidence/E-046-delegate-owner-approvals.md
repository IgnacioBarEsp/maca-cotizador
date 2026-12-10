# E-046: delegar en lugar de esperar

Issue: [#227](https://github.com/IgnacioBarEsp/maca-cotizador/issues/227). Change: `delegate-owner-approvals`. Fecha: 9 de diciembre de 2026.

## Qué cambió

Ninguna regla del repositorio espera ya a Ignacio, salvo el dinero, los términos legales, el consentimiento OAuth, la protección de ramas, las cuentas a nombre de MACA y lo que se entrega o firma a su nombre ([D-051](../03-decisions.md)). Lo demás lo decide el agente y queda a la vista para cambiarlo: la [galería de variantes](../ux/11-galeria.md), la bitácora y el PR.

| Pieza | Antes | Después |
|---|---|---|
| 08, paso 3 | «Ignacio elige» | Elige el agente por delegación, después de las cuatro preguntas y de una crítica externa; queda en la galería con su P-NN |
| 08, principio | Las diez reglas como límite | «Gana la mejor variante, no la más obediente»: la investigación y las críticas externas pesan más que la costumbre; una regla rota se anota y, si vale para todo, se reescribe |
| Gate de archivo | Solo «Elegido por Ignacio» | También «Elegido por delegación» con su P-NN; sin número, o con «pendiente», falla |
| Instrucciones, `ui-design` y hook | «Ignacio chooses before any code» | La misma regla nueva en los cinco arneses |
| Permisos | `ask` para push, fusión, escritura en GitHub, release y secretos | `allow-delegated-delivery`; el dinero, las licencias, el OAuth y la protección de ramas siguen en `ask` sin detener el resto |
| Landing, pendiente 1 | Esperaba la autorización de MACA | Hecho: lo confirmó Ignacio el 9 de diciembre |

## Búsqueda de reglas restantes

Búsqueda en el árbol vigente, sin historia, evidencias, tesis, privados ni archivo de changes:

```text
Ignacio (elige|chooses|approves|aprueba|decide antes) | elegido por Ignacio | owner approval | su autorización
```

Lo que queda, y por qué se queda:

- **Las elecciones pasadas de Ignacio en `product-experience`** (por ejemplo, «Ignacio chose this design in round 1 of #201»). Registran decisiones ya tomadas y no detienen nada. Se cambian por la galería como cualquier otra.
- **`production-architecture-decision`, «A provider asks for a card or a paid plan… Ignacio decides».** Es dinero.
- **`technical-discovery-architecture`, «owner approval»** para activar un perfil. El ADR ya se aprobó (#88), y los perfiles se declaran por change (D-042).
- **`docs/engineering/TOOLS_POLICY.md`, «owner approval».** Es un archivo del constructor; D-051 dice quién decide.
- **`07-contrato-visual.md`.** Es historia desde #216.
- **El gate acepta «Elegido por Ignacio».** No obliga a esperarlo.
- **`PROMPT_00_BOOTSTRAP_ENTORNO.md` y `PROMPT_ROUTER_INICIO.md`** piden autorización para publicar en GitHub y para registrar el estado de onboarding. Son prompts del arranque, ya cerrado, y del constructor. Se quedan igual: D-051 manda y el arreglo va en #224.

Lo que la revisión encontró y se cambió:
- `maca-process-reconciliation`: el escenario «A restructuring action lacks approval» conserva su nombre y ahora ejecuta bajo D-051 y registra la lista, con un delta.
- `ACTIVAR_DESPLIEGUE_Y_RELEASES.md`: la versión sale con la CI en verde y la revisión sin Blockers ni Majors, y la publica Ignacio o el agente.
- `10-flujos.md`: el rediseño del detalle se elige por delegación.

## Validaciones

| Validación | Resultado |
|---|---|
| `npm run openspec:validate` | 20 de 20 |
| `npm run residency:state:test` | 33 de 33, con la prueba nueva de la galería |
| `npm run design:test` | 19 de 19 |
| `npm run project-os:check` | IN_SYNC, opsx sin FAIL y deuda en PASS |
| `node scripts/check-residency-state.mjs --change delegate-owner-approvals` | PASS |
| Gate de archivo (`readiness-check --phase archive`) | PASS 20 y FAIL 0 |
| `npm run project-os:doctor` | PASS 15, FAIL 0, WARN 1 y SKIP 13 |
| Enlaces | 155 y 0 rotos |

## Revisión adversarial

Revisión independiente en contexto limpio: OpenCode con big-pickle, una silla distinta del autor, sobre `dec5146`. Resultado: 2 Blockers, 9 Majors, 5 minors y 1 pregunta. El informe completo está en la carpeta privada de orquestación.

| ID | Hallazgo | Corrección |
|---|---|---|
| B1 | La evidencia y el `readiness.json` tenían texto de relleno | Llenados con los resultados reales |
| B2 | Faltaba la evaluación de deuda del change | `.project-os/debt/assessments/delegate-owner-approvals.json` |
| M1 | El gate aceptaba un P-NN que no existe en la galería | `galleryNumbers()`: el número debe tener su fila; prueba con P-99 |
| M2 | «por definir» o «a definir» pasaban como elección | `PENDING` ampliado, con su prueba |
| M3 | La ronda 2 programaba la más simple | Se programa la mejor y la simple queda de respaldo |
| M4 | «Romper una regla» alcanzaba los mínimos de accesibilidad | Los mínimos no se rompen; `designContract` se corrige en el mismo change |
| M5 | `10-flujos.md` decía «decisión de Ignacio» | Por delegación, con la galería |
| M6 | `maca-process-reconciliation` exigía su aprobación | Delta: la reestructuración se delega y se registra |
| M7 | `TOOLS_POLICY.md` conserva «owner approval» | Deriva registrada: archivo del constructor; D-051 manda y el arreglo va en #224 |
| M8 | El runbook de releases pedía una «versión aprobada» | Criterio nuevo: CI en verde y revisión sin Blockers ni Majors |
| M9 | «Te espera a ti» y la bitácora no tenían lugar | D-051: un issue de GitHub; permiso nuevo `ask-in-owner-name` |
| m1 y m2 | La galería no guardaba críticas, reglas rotas ni letras | Dos columnas nuevas, las letras A a D y quién publica el artifact |
| m3 | El «Hecho» de la landing sin referencia | Ya cita #227 |
| m4 | Dos prompts del constructor piden autorización | Listados arriba con su veredicto |
| m5 | ¿Toda elección lleva P-NN? | Toda elección entra en la galería; el gate lo exige en las delegadas |
| Q1 | ¿Quién acredita que la revisión fue independiente? | D-051 y los permisos piden otra silla, contexto limpio y el commit nombrado en la evidencia, como esta tabla |

## Rollback

Ensayo en una worktree temporal: git revert de dec5146, 672a618 y d8d7f45 deja el árbol idéntico a main 8986663 (git diff vacío), que estaba IN_SYNC y con el doctor en PASS. Se abortó y se quitó la worktree. Rollback real: revertir el PR y correr `project-os sync`.
