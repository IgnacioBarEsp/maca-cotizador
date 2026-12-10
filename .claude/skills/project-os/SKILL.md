---
name: project-os
description: Apply the repository's canonical engineering operating system and active evidence profiles.
---

Generated skill adapter. Canonical source: `.project-os/skills.json`. Do not edit directly.

### adversarial-review

Attempt to refute the implementation and classify findings before closure.

Estado: activa.

- Review from an independent or clean context.
- Classify findings as Blocker, Major, Minor, or Question.
- When the change touches anything visible, review both halves, code and design (docs/residencia/ux/08-protocolo-de-diseno.md), using its four questions and minimums.
- Correct all Blockers and Majors before closure.
- When the harness cannot invoke this skill, apply these same instructions as AGENTS.md lists them.

### evidence-capture

Collect the automatic and manual evidence that the change declares for its surfaces.

Estado: activa.

- Read .project-os/profiles.json.
- Run the validations of the active profiles and the evidence the change declares in readiness.json.
- Attach evidence references to the issue or pull request.
- Never convert missing, skipped, or cancelled evidence to PASS.

### flow-design

Place a screen in its flow before designing it, and keep the flow registry true.

Estado: activa.

- Find the task in docs/residencia/ux/10-flujos.md; if its flow is missing, write it there and in product/app/src/flows/registry.ts first.
- Write the flow as a strip before drawing: for each step, the screen, the action, its place (on the data, in a short sheet or on another screen) and the result.
- Count the taps of the usual and the long case, from an automated walkthrough when one exists.
- Choose where each action happens with rule 9 of docs/residencia/ux/08-protocolo-de-diseno.md, and declare how every action that deletes or moves money is reversed.
- Only then design the screens with 08, and keep npx vitest run src/flows green in product/app.

### issue-enrichment

Enrich an issue without replacing its original text.

Estado: activa.

- Append context, observable criteria, dependencies, surfaces, risks, evidence, rollback, and non-goals.
- Record owner, state, and manual gates.
- Search for duplicates before proposing a change.
