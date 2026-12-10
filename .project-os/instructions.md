# Universal Engineering Operating System

Environment bootstrap and technical discovery are closed, and the production architecture is approved in
`docs/residencia/08-architecture-decision.md` (ADR-001). Product dependencies and product code enter only
through complete SDD changes that declare their product surfaces (D-042); the residency context starts at
`docs/residencia/README.md`. The constructor `stage` value stays `environment-bootstrap` only because the
installed constructor supports no other stage.

## Required sequence

1. Bootstrap the universal core and run the read-only doctor.
2. Complete manual repository, GitHub Project, permission, and secret gates.
3. Verify harness parity with `sync --check`.
4. Start product discovery only after the bootstrap evidence is accepted.
5. Compare technical options only after discovery is approved.
6. Record the selected technical profile as a versioned decision before installing product dependencies.
7. Start product code through a complete SDD change.

## SDD flow

Non-trivial repository changes follow:

```text
issue -> enrich -> DoR -> propose -> apply -> QA -> adversarial review
-> DoD -> archive/sync -> PR/CI/merge -> issue close
```

- Create or reuse the issue and Project item before proposing.
- Preserve the original issue text and append an enriched section.
- Run `npm run sdd:ready:propose -- --issue <number>` before creating change artifacts.
- Keep one large change active at a time.
- Use local, exactly pinned OpenSpec; never fall back to a global or floating CLI.
- Requirements use SHALL and scenarios use WHEN/THEN.
- Every versionable change includes a concise TLDR, a bounded brownfield baseline, tasks, readiness
  metadata, expected evidence, rollback, risks, dependencies, and non-goals.
- Mark a task complete only when its evidence exists.
- Run `npm run sdd:ready:archive -- --change <kebab-case> --run-local` before archive.
- Archive with the local OpenSpec owner, then close through a pull request. Missing checks are not success.

Manual interviews, OAuth consent, cost approvals, branch protection, and irreversible decisions are
traceable gates. They are not fictitious OpenSpec changes unless they produce versioned repository output.

## Sources of truth

Use this precedence and report contradictions instead of resolving them silently:

1. Current code, runtime behavior, and passing tests describe the real state.
2. Active specs describe expected behavior.
3. `AGENTS.md`, `.project-os/`, and local OpenSpec configuration describe operating rules.
4. The GitHub Project describes daily execution state.
5. CI runs provide automatic evidence.
6. Issues, pull requests, captures, reports, and approvals provide manual evidence.
7. Archived changes provide history; they are not automatically current policy.

See `docs/engineering/SOURCES_OF_TRUTH.md`.

## Working modes

- **NORMAL:** use for architecture, scope, product, risk, maintenance, evidence, and trade-off decisions.
- **CAVEMAN:** use only after design/spec approval for mechanical file generation, imports, fixtures,
  defined tests, lint/type corrections, validations, and checkbox updates.

If a new decision appears during CAVEMAN, return to NORMAL and update the approved artifacts first.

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

## Design gate (every visible change)

Any request that creates or changes something visible (a screen, prototype, button, label, color or
motion) follows `docs/residencia/ux/08-protocolo-de-diseno.md` before code and before showing it to
Ignacio. Size and timing do not matter: a small request in the middle of a conversation follows it too.

1. Ask first whether fixing a value or a name solves the problem; then write the florists' mental model,
   with its source.
2. One task per screen: at most 12 visible elements and no how-to lines; the title states the purpose.
3. Cold-open and first-glance tests are signals, not gates (`npm run design:cold-open ... --orden`): a
   florist who knows the shop but not this screen sees only the screenshot and states its purpose and main
   action; on a blurred copy the action must not be seen before what matters. Record the real verdict; a
   FALLA on a design Ignacio chose is recorded as accepted by him. Copy the sizes of the closest approved
   screen instead of inventing new ones.
4. Use the house patterns and keep one gold moment with an existing house gesture; no new ornaments.
5. Round one has 2-3 alternatives, one of them the simplest house version, plus an outside critique; later
   rounds change only what Ignacio asked; after 3 rounds without agreement, show the simplest version next
   to the best variant. Ignacio chooses before any code.
6. Attach the step-5 audit table. Lessons: `docs/residencia/ux/09-aprendizajes-121.md`.

An adversarial review of a change that touches anything visible always has both halves, code and
design. Never request or accept only one half.

## Context engineering

Start from `docs/engineering/README.md`. Prefer the smallest authoritative
context and keep critical documents within two links of `README.md` and `AGENTS.md`. Use structural code
intelligence for architecture and impact when it is healthy, line-level tools only when needed, and direct
reads for documentation and generated files.

## Research library

Every piece of research (websites, libraries, articles, tools) is recorded in Ignacio's research library,
`C:\Users\RitualDesktop\Documents\Projects\Investigaciones valiosas\README.md`, with what it contains, what
it was used for (project, request and date), what was learned and what else it can serve, plus license and
limits when known. Check the library before searching again. Record only URLs and learnings: never captures,
photos, client data, prices or private links.

The library exists only on Ignacio's PC; elsewhere, skip this step. The rule was found uncommitted in the main
checkout on 9 Dec 2026 and versioned by #217.

## Universal architecture guidance

Use lightweight strategic domain modeling only when product discovery justifies it: glossary, bounded
contexts, entity owners, invariants, and contracts between contexts. Do not infer distributed services,
command/query separation, event streams, or any other implementation pattern from that modeling.

Conditional profiles remain inactive until an approved technical decision enables them.
