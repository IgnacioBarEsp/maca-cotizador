---
paths: ["product/app/src/ui/**/*","product/app/src/shell/**/*","**/prototipo-*.html","docs/residencia/ux/**/*","landing/**/*.html","landing/**/*.css","landing/**/*.js"]
---

# Project OS: ui-design

Generated from `.project-os/path-rules.json`; edit the canonical source.

- Before changing anything visible in the app, read docs/residencia/ux/08-protocolo-de-diseno.md (v2): roles and tokens, measurable minimums, ten rules, patterns with their scope, states, access, icons and images, motion and themes. The landing is closed (#195); its notes live in landing/README.md.
- Process is proportional. An adjustment (a value, text or alignment with no change of flow, scope or risk) gets a brief review with before and after captures. A structural change first asks whether a value or a name solves it, then compares 2-3 structures captured at 360 x 800, always correcting the four questions and the minimums before choosing. When chosen by delegation it gets an independent critique with recorded findings; it is polished until its Blockers and Majors are resolved (Minors are recorded) and is not coded while one is open. The choice (by delegation or by Ignacio) is recorded in docs/residencia/ux/11-galeria.md before code, naming the exact variant and its evidence. A justified exception to a rule or pattern competes, with its scope, reason and evidence, but never removes undo for deletions and payments or confirmation of what is irreversible.
- Reviews of visible changes always include the design half, using the four questions and the minimums of 08. In designContract.test.ts, accessibility and behavior invariants stay; shape regressions tied to a P-NN may be replaced in the same change while keeping behavior coverage.
