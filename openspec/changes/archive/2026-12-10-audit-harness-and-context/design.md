## Contexto

Ignacio pidió una auditoría de todo lo que un agente carga o lo detiene, para trabajar en un chat limpio «sin saber que me voy a estar tropezando contra una pared». #216 resolvió las reglas de diseño; este change resuelve el resto.

## Decisiones

1. **El mapa vive en `docs/engineering/`.** Ahí están las reglas de ingeniería, pero `docs/engineering/README.md` es del constructor (`state.json` lo gestiona). Por eso el mapa se enlaza desde el `README.md` raíz, desde las instrucciones y desde «Empieza aquí». `AGENTS.md` sigue en la excepción debt-bf0200baa373 para los dos saltos.
2. **Las skills se activan, los perfiles no.** Las tres skills describen lo que el flujo SDD ya exige: activarlas solo cambia qué ven los arneses. Los perfiles siguen D-042: su evidencia se exige por change y cada uno se activa en todo el repositorio cuando una versión publicada del constructor verifique sus expedientes. `ui` pediría pruebas automáticas de accesibilidad, visuales y responsivas que el constructor instalado no verifica. Las instrucciones dicen que «inactivo» nunca vuelve opcional esa evidencia.
3. **Se quita lo que no tiene mecanismo ni uso.** Salen la secuencia de bootstrap (etapas cerradas, ADR-001), los modos NORMAL y CAVEMAN, la guía de modelado previa al ADR y «un change grande activo a la vez». La sección «Context engineering» sale de las instrucciones porque `TOOLS_POLICY.md` la conserva. La regla de la carpeta privada tenía mecanismo y no estaba escrita: entra.
4. **Lo gestionado por el constructor no se edita.** La matriz de arneses, la tabla de fuentes oficiales y los prompts de etapas cerradas en `docs/engineering/` se quedan. El mapa los marca como historia y como límites para reportar arriba.
5. **La entrada es el repositorio.** `docs/residencia/README.md` abre con «Empieza aquí». La guía `00 EMPIEZA AQUI.md` sigue siendo la entrada práctica de Ignacio, pero su estado es del 27 de noviembre y llama al deck «verdad visual»: gana una línea que apunta a «Empieza aquí» y a 08. #144 y #127 reciben un comentario que apunta ahí; su texto no se toca.
6. **La memoria del agente es local.** La consolidación de la memoria de Claude Code no se versiona: se registra en la evidencia y lo reemplazado va a la cuarentena de #217.
7. **Specs contra código, acotado.** Se buscan en `openspec/specs/` las piezas que el código retiró. Dos requisitos de `product-experience` todavía pedían el deck como verdad visual: se modifican hacia 08, porque una spec activa gana a 08 mientras diga otra cosa. Lo que choca con `designContract.test.ts` cambia pantallas y sigue en #127 (E-043).
8. **El contexto de OpenSpec es una fuente más.** OpenSpec inyecta `openspec/config.yaml` en cada artefacto, así que se corrige igual que las instrucciones.
9. **Lo que no se corrige aquí tiene issue.** Los límites del constructor y las pruebas que solo corren en local quedan en #224, no en una nota sin dueño.
