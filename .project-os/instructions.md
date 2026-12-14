# Universal Engineering Operating System

Bootstrap, technical discovery and the production architecture are closed: ADR-001 is in
`docs/residencia/08-architecture-decision.md`. Start every session at `docs/residencia/README.md` («Empieza aquí»).
Product code enters only through complete SDD changes that declare their surfaces (D-042). The constructor
`stage` value stays `environment-bootstrap` only because the installed constructor supports no other stage.

## SDD flow

Non-trivial repository changes follow:

```text
issue -> enrich -> DoR -> propose -> apply -> QA -> adversarial review
-> DoD -> archive/sync -> PR/CI/merge -> issue close
```

- Create or reuse the issue and its Project item; preserve the original issue text and append an enriched section.
- Run `npm run sdd:ready:propose -- --issue <number>` before creating change artifacts.
- Use local, exactly pinned OpenSpec; never fall back to a global or floating CLI.
- Requirements use SHALL and scenarios use WHEN/THEN.
- Every versionable change includes a concise TLDR, a bounded brownfield baseline, tasks, readiness
  metadata, expected evidence, rollback, risks, dependencies, and non-goals.
- Mark a task complete only when its evidence exists.
- Run `npm run sdd:ready:archive -- --change <kebab-case> --run-local` before archive.
- Archive with the local OpenSpec owner, then close through a pull request. Missing checks are not success.

Manual interviews, OAuth consent, cost approvals, branch protection, and irreversible decisions are
traceable gates. They are not fictitious OpenSpec changes unless they produce versioned repository output.

Each change declares its product surfaces (`ui`, `backend-api`, `data-migration-sync` and others) in
`readiness.json`, and the archive gate asks for their evidence (D-042). The constructor profiles below stay inactive
repository-wide until a published constructor verifies their records; «inactive» never makes that evidence optional.

## Sources of truth

Use this precedence and report contradictions instead of resolving them silently:

1. Current code, runtime behavior, and passing tests describe the real state.
2. Active specs describe expected behavior.
3. `AGENTS.md`, `.project-os/`, and local OpenSpec configuration describe operating rules.
4. The GitHub Project describes daily execution state.
5. CI runs provide automatic evidence.
6. Issues, pull requests, captures, reports, and approvals provide manual evidence.
7. Archived changes provide history; they are not automatically current policy.

The context map, with every source an agent loads and its owner, is `docs/engineering/MAPA_DE_CONTEXTO.md`.
Engineering rules start at `docs/engineering/README.md`. Prefer the smallest authoritative context and keep
critical documents within two links of `README.md` and `AGENTS.md`.

## Safety and evidence

- Read before writing; preserve unrelated work and stop on overlapping changes.
- Never publish secrets or print secret values. Refer to environment variables by name.
- Do not buy services, accept licenses, enable paid features, or weaken branch protection automatically.
- Do not repair, authenticate, install, update, reindex, or start services from the doctor.
- Treat scanners as investigation signals, not authorization to mutate or delete.
- Do not auto-delete dead code.
- Unexpected warnings and logs are test evidence and must be classified.
- Keep rollback concrete and proportional to the change.
- Use `PASS`, `FAIL`, `WARN`, and `SKIP` precisely. `SKIP` never means a check passed.
- Never stage `docs/residencia/private/`; `npm run residency:state:check` fails if a private file is tracked.

## Design gate (every visible change)

Anything visible in the app (screen, prototype, button, label, color or motion), however small, follows
`docs/residencia/ux/08-protocolo-de-diseno.md` (v2): ten rules, patterns with their scope, measurable minimums and
proportional process. An adjustment (a value, text or alignment with no change of flow, scope or risk) gets a brief
review with before and after evidence. A structural change compares variants, and a variant is chosen before any code:
by delegation after the four questions and an independent critique whose findings are recorded, or by Ignacio. It is
polished until its Blockers and Majors are resolved (Minors are recorded) and is not coded while one is open. The four questions and the
minimums are always corrected before choosing; a justified exception to a rule or pattern competes, with scope, reason
and evidence, but never removes undo for deletions and payments or confirmation of what is irreversible. Every choice is recorded in the gallery
`docs/residencia/ux/11-galeria.md`, naming the exact variant and its evidence, and Ignacio can swap it at any time.
Choose the best variant, weighing industry research and outside critiques above house habit. An adversarial review of
a visible change always has both halves, code and design.

## Research library

On Ignacio's PC, every piece of research (websites, libraries, articles, tools) is recorded in
`C:\Users\RitualDesktop\Documents\Projects\Investigaciones valiosas\README.md`: what it contains, what it was used
for (project, request and date), what was learned, what else it can serve, and license and limits when known. Check
it before searching again. Record only URLs and learnings: never captures, photos, client data, prices or private
links. Elsewhere, skip this step.
