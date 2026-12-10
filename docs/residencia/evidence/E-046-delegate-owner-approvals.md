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

## Validaciones

RESUMEN_VALIDACIONES

## Revisión adversarial

RESUMEN_TABLA_REVISION

## Rollback

RESUMEN_ROLLBACK_E046
