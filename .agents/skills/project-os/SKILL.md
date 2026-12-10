---
name: project-os
description: Apply the repository's canonical engineering operating system and active evidence profiles.
---

Generated skill adapter. Canonical source: `.project-os/skills.json`. Do not edit directly.

### adversarial-review

Attempt to refute the implementation and classify findings before closure.

Estado: inactiva.

- Review from an independent or clean context.
- Classify findings as Blocker, Major, Minor, or Question.
- When the change touches anything visible, review both halves, code and design (docs/residencia/ux/08-protocolo-de-diseno.md), using its four questions and minimums.
- Correct all Blockers and Majors before closure.
- Use the adversarial checklist in AGENTS.md when the harness cannot invoke this skill.

### evidence-capture

Collect automatic and manual evidence using the active profile.

Estado: inactiva.

- Read .project-os/profiles.json.
- Run only validations from active profiles.
- Attach evidence references to the issue or pull request.
- Never convert missing, skipped, or cancelled evidence to PASS.

### issue-enrichment

Enrich an issue without replacing its original text.

Estado: inactiva.

- Append context, observable criteria, dependencies, surfaces, risks, evidence, rollback, and non-goals.
- Record owner, state, and manual gates.
- Search for duplicates before proposing a change.
