# Línea base: reglas que esperaban a Ignacio, al 9 de diciembre de 2026

Fuente: `main` en 8986663, con #216, #218 y #219 fusionados.

| Fuente | Antes |
|---|---|
| `08-protocolo-de-diseno.md` | Paso 3 «Ignacio elige»; paso 4 «él decide»; paso 6 «Elegido por Ignacio»; 105 líneas |
| `scripts/check-residency-state.mjs` | `CHOSEN = /elegid[oa] por Ignacio/i`; un change `ui` no se archiva sin esa fila |
| `.project-os/instructions.md` y `path-rules.json` | «Ignacio chooses before any code» en los cinco arneses y en la regla `ui-design` |
| `scripts/design/hooks.mjs` | El aviso dice «Ignacio elige antes del código» |
| `.project-os/permissions.json` | `ask` para `github:write`, `git:push`, `merge`, `release` y `secret:create-or-rotate` |
| `openspec/specs/product-experience` | «Visual ground truth» pide «Ignacio's choice» |
| `landing/README.md` | El pendiente 1 espera la autorización de MACA |

## Derivas registradas

1. **`docs/engineering/TOOLS_POLICY.md`.** Pide «owner approval» para cualquier servicio, pero es un archivo administrado por el constructor. El sync se negó a escribir con el archivo editado, así que se deja igual. D-051 dice quién decide: Ignacio si cuesta dinero o acepta términos, y el agente en lo demás.
2. **`PROMPT_00_BOOTSTRAP_ENTORNO.md` y `PROMPT_ROUTER_INICIO.md`.** También son del constructor y piden autorización para publicar en GitHub y para registrar el estado de onboarding. Son prompts del arranque, que ya cerró. Se quedan igual; D-051 manda y el arreglo va en #224.
3. **`docs/residencia/ux/07-contrato-visual.md`.** Todavía dice «prototipo con elección de Ignacio», pero es historia desde #216 y no se lee para diseñar. No se toca.
