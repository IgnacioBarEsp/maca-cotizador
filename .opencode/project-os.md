# OpenCode generated fallback

Owner: project-constructor. Canonical sources live under `.project-os/`.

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

### documentation

Globs: `**/*.md`, `docs/**/*`

- Keep claims linked to a current source of truth.
- Use relative links and keep critical operational documents within two links of repository entry points.
- Record drift explicitly instead of silently choosing between contradictory sources.

### governance

Globs: `.project-os/**/*`, `.project-constructor/**/*`, `openspec/**/*`, `.github/**/*`

- Preserve declared ownership boundaries.
- Use exact local tool versions and deterministic output.
- Treat remote mutations and authentication as manual gates unless separately authorized.

### tests

Globs: `**/*.test.*`, `**/*.spec.*`, `test/**/*`, `tests/**/*`

- Include a failing or negative case when behavior can regress.
- Treat unexpected warnings or logs as evidence to classify.
- Do not weaken assertions merely to make a suite pass.

### ui-design

Globs: `product/app/src/ui/**/*`, `product/app/src/shell/**/*`, `**/prototipo-*.html`, `docs/residencia/ux/**/*`, `landing/**/*.html`, `landing/**/*.css`, `landing/**/*.js`

- Before changing anything visible, even for a small request, read docs/residencia/ux/08-protocolo-de-diseno.md.
- First ask whether fixing a value or a name solves it. Run the cold-open and first-glance tests as signals: a florist who knows the shop states the purpose, and on a blurred copy the action is not seen before what matters; record the real verdict.
- Stay within 12 visible elements, no how-to lines, the sizes of the closest approved screen, one existing gold gesture and the house patterns.
- Alternatives only in round one (one is the simplest house version), then change only what Ignacio asked; he chooses before code.
- Reviews of visible changes always include the design half.

### universal

Globs: `**/*`

- Preserve unrelated work and stop on overlapping changes.
- Never expose secret values; document only environment variable names.
- Use the active evidence profile and keep rollback proportional.
- Do not mark work complete without observable evidence.

### adversarial-review

Attempt to refute the implementation and classify findings before closure.

Estado: inactiva.

- Review from an independent or clean context.
- Classify findings as Blocker, Major, Minor, or Question.
- When the change touches anything visible, review both halves, code and design (docs/residencia/ux/08-protocolo-de-diseno.md), including the cold-open test.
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

- `allow` `read:workspace`, `git:status`, `validate:local`, `test:local`
  Motivo: Read-only inspection and local evidence are normal work inside the approved repository scope.
- `ask` `service:purchase`, `paid-feature:enable`, `license:accept`, `secret:create-or-rotate`
  Motivo: Cost, legal terms, and secret lifecycle need attributable owner approval.
- `ask` `auth:consent`, `github:write`, `git:push`, `branch-protection:change`, `merge`, `release`
  Motivo: Authentication and remote mutations grant authority or change shared state.
- `deny` `git:push-force`, `git:reset-hard`, `git:clean-force`, `unmerged-work:delete`
  Motivo: Destructive history and filesystem operations can discard work or recovery evidence.
- `deny` `doctor:install`, `doctor:repair`, `doctor:authenticate`, `doctor:update`, `doctor:reindex`, `doctor:start-process`
  Motivo: The doctor contract is strictly read-only.
- `deny` `secret:print-value`, `secret:commit`, `private-key:copy-to-evidence`
  Motivo: Evidence and generated configuration may name environment variables but never reveal values.

No hay MCP universales activos.

Perfiles activos: documentation, harness-tooling.

- `ai`: inactivo; gate: All outputs are reviewable, provider failures are bounded, secrets stay server-side, and cost limits are evidenced.
- `auth-security`: inactivo; gate: Threats, negative authorization cases, secret handling, and recovery evidence are complete.
- `backend-api`: inactivo; gate: Contracts, failures, compatibility, and operational evidence are verified.
- `data-migration-sync`: inactivo; gate: Integrity, interruption, rollback, ownership, and retention evidence are complete.
- `documentation`: activo; gate: Critical documents are current, linked within two hops, neutral, and free of unresolved ownership drift.
- `harness-tooling`: activo; gate: Five harnesses match the capability matrix, the doctor has no unjustified FAIL, and a second run has no drift.
- `infra-deploy`: inactivo; gate: Cost, environment, health, observability, and rollback evidence are approved.
- `library-cli`: inactivo; gate: Artifact, compatibility, licenses, migration, multi-platform behavior, and rollback are evidenced.
- `ui`: inactivo; gate: Functional, accessibility, state, ground-truth, and platform evidence are approved.

| Harness | Capacidad | Estado | Destino | Validación | Versión mínima | Configuración | Startup | Tool listing | Smoke | Fallback |
|---|---|---|---|---|---|---|---|---|---|---|
| claude-code | instructions | native | CLAUDE.md | mirror-content | undetermined | fixture:claude-instructions | no verificado | no verificado | no verificado | AGENTS.md |
| claude-code | pathRules | generated | .claude/rules/project-os.md | path-rule-collection | undetermined | fixture:path-rule-collection | no verificado | no verificado | no verificado | AGENTS.md |
| claude-code | skills | native | .claude/skills/project-os/SKILL.md | frontmatter-and-content | undetermined | fixture:agent-skill-frontmatter | no verificado | no verificado | no verificado | AGENTS.md |
| claude-code | permissions | documented | AGENTS.md | fallback-visible | undetermined | not-applicable | no verificado | no verificado | no verificado | AGENTS.md |
| claude-code | mcp | native | .mcp.json | mcp-structural-parity | undetermined | fixture:json-mcp-servers | no verificado | no verificado | no verificado | AGENTS.md |
| claude-code | profiles | documented | AGENTS.md | fallback-visible | undetermined | not-applicable | no verificado | no verificado | no verificado | AGENTS.md |
| codex | instructions | native | AGENTS.md | mirror-content | undetermined | fixture:codex-instructions | no verificado | no verificado | no verificado | AGENTS.md |
| codex | pathRules | documented | AGENTS.md | fallback-visible | undetermined | not-applicable | no verificado | no verificado | no verificado | AGENTS.md |
| codex | skills | native | .agents/skills/project-os/SKILL.md | frontmatter-and-content | undetermined | fixture:agent-skill-frontmatter | no verificado | no verificado | no verificado | AGENTS.md |
| codex | permissions | documented | AGENTS.md | fallback-visible | undetermined | not-applicable | no verificado | no verificado | no verificado | AGENTS.md |
| codex | mcp | native | .codex/config.toml | toml-mcp-structural-parity | undetermined | fixture:codex-toml-mcp-servers | no verificado | no verificado | no verificado | AGENTS.md |
| codex | profiles | documented | AGENTS.md | fallback-visible | undetermined | not-applicable | no verificado | no verificado | no verificado | AGENTS.md |
| cursor | instructions | native | .cursor/rules/project-os.mdc | mirror-content | undetermined | fixture:cursor-rule-frontmatter | no verificado | no verificado | no verificado | AGENTS.md |
| cursor | pathRules | generated | .cursor/rules/project-os.mdc | path-rule-collection | undetermined | fixture:path-rule-collection | no verificado | no verificado | no verificado | AGENTS.md |
| cursor | skills | native | .agents/skills/project-os/SKILL.md | frontmatter-and-content | undetermined | fixture:agent-skill-frontmatter | no verificado | no verificado | no verificado | AGENTS.md |
| cursor | permissions | documented | AGENTS.md | fallback-visible | undetermined | not-applicable | no verificado | no verificado | no verificado | AGENTS.md |
| cursor | mcp | native | .cursor/mcp.json | json-mcp-structural-parity | undetermined | fixture:json-mcp-servers | no verificado | no verificado | no verificado | AGENTS.md |
| cursor | profiles | documented | AGENTS.md | fallback-visible | undetermined | not-applicable | no verificado | no verificado | no verificado | AGENTS.md |
| github-copilot | instructions | native | .github/copilot-instructions.md | mirror-content | unversioned-service | fixture:copilot-instructions | no verificado | no verificado | no verificado | AGENTS.md |
| github-copilot | pathRules | generated | .github/instructions/project-os.instructions.md | path-rule-collection | unversioned-service | fixture:path-rule-collection | no verificado | no verificado | no verificado | AGENTS.md |
| github-copilot | skills | native | .agents/skills/project-os/SKILL.md | frontmatter-and-content | unversioned-service | fixture:agent-skill-frontmatter | no verificado | no verificado | no verificado | AGENTS.md |
| github-copilot | permissions | documented | AGENTS.md | fallback-visible | unversioned-service | not-applicable | no verificado | no verificado | no verificado | AGENTS.md |
| github-copilot | mcp | generated | .mcp.json | json-mcp-structural-parity | unversioned-service | fixture:json-mcp-servers | no verificado | no verificado | no verificado | AGENTS.md |
| github-copilot | profiles | documented | .github/copilot-instructions.md | fallback-visible | unversioned-service | not-applicable | no verificado | no verificado | no verificado | AGENTS.md |
| opencode | instructions | generated | opencode.json | json-structure | undetermined | fixture:opencode-instructions | no verificado | no verificado | no verificado | AGENTS.md |
| opencode | pathRules | documented | .opencode/project-os.md | fallback-visible | undetermined | not-applicable | no verificado | no verificado | no verificado | AGENTS.md |
| opencode | skills | native | .agents/skills/project-os/SKILL.md | frontmatter-and-content | undetermined | fixture:agent-skill-frontmatter | no verificado | no verificado | no verificado | AGENTS.md |
| opencode | permissions | documented | AGENTS.md | fallback-visible | undetermined | not-applicable | no verificado | no verificado | no verificado | AGENTS.md |
| opencode | mcp | native | opencode.json | json-mcp-structural-parity | undetermined | fixture:opencode-mcp-servers | no verificado | no verificado | no verificado | AGENTS.md |
| opencode | profiles | documented | .opencode/project-os.md | fallback-visible | undetermined | not-applicable | no verificado | no verificado | no verificado | AGENTS.md |

Configuración, startup, tool listing y smoke son señales distintas. La configuración la produce una
fixture offline; startup, tool listing y smoke solo pueden declararse con un receipt opt-in vigente y
nunca los genera la CI. Una celda `native` describe el rendering en la superficie oficial documentada,
no que un agente la haya cargado.

### Superficies divergentes

| Harness | Capacidad | Superficies que consumen | Superficies sin archivo versionado |
|---|---|---|---|
| github-copilot | pathRules | copilot-cli, copilot-cloud-agent, copilot-code-review, copilot-jetbrains, copilot-visual-studio, copilot-vs-code, copilot-xcode | copilot-chat, copilot-eclipse-chat |
| github-copilot | mcp | copilot-cli | copilot-chat, copilot-cloud-agent, copilot-code-review, copilot-jetbrains, copilot-vs-code |

### Fuentes oficiales consultadas

| Harness | Capacidad | Fuente | Consultada |
|---|---|---|---|
| claude-code | instructions | https://code.claude.com/docs/en/memory | 2026-08-19 |
| claude-code | pathRules | https://code.claude.com/docs/en/memory | 2026-09-05 |
| claude-code | skills | https://code.claude.com/docs/en/skills | 2026-08-19 |
| claude-code | permissions | https://code.claude.com/docs/en/settings | 2026-08-19 |
| claude-code | mcp | https://code.claude.com/docs/en/mcp | 2026-08-19 |
| claude-code | profiles | https://code.claude.com/docs/en/memory | 2026-08-19 |
| codex | instructions | https://learn.chatgpt.com/docs/build-skills | 2026-08-19 |
| codex | pathRules | https://learn.chatgpt.com/docs/build-skills | 2026-08-19 |
| codex | skills | https://learn.chatgpt.com/docs/build-skills | 2026-08-19 |
| codex | permissions | https://learn.chatgpt.com/docs/extend/mcp?surface=cli | 2026-08-19 |
| codex | mcp | https://learn.chatgpt.com/docs/extend/mcp?surface=cli | 2026-08-19 |
| codex | profiles | https://learn.chatgpt.com/docs/build-skills | 2026-08-19 |
| cursor | instructions | https://cursor.com/docs/rules | 2026-08-19 |
| cursor | pathRules | https://cursor.com/docs/context/rules | 2026-09-05 |
| cursor | skills | https://cursor.com/docs/skills | 2026-08-19 |
| cursor | permissions | https://cursor.com/docs/rules | 2026-08-19 |
| cursor | mcp | https://cursor.com/docs/mcp | 2026-08-19 |
| cursor | profiles | https://cursor.com/docs/rules | 2026-08-19 |
| github-copilot | instructions | https://docs.github.com/en/copilot/reference/custom-instructions-support | 2026-08-19 |
| github-copilot | pathRules | https://docs.github.com/en/copilot/reference/custom-instructions-support | 2026-10-04 |
| github-copilot | skills | https://docs.github.com/en/copilot/concepts/agents/about-agent-skills | 2026-08-19 |
| github-copilot | permissions | https://docs.github.com/en/copilot/reference/custom-instructions-support | 2026-08-19 |
| github-copilot | mcp | https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers | 2026-08-19 |
| github-copilot | profiles | https://docs.github.com/en/copilot/reference/custom-instructions-support | 2026-08-19 |
| opencode | instructions | https://opencode.ai/docs/rules | 2026-08-19 |
| opencode | pathRules | https://opencode.ai/docs/rules | 2026-08-19 |
| opencode | skills | https://opencode.ai/docs/skills | 2026-08-19 |
| opencode | permissions | https://opencode.ai/docs/permissions | 2026-08-19 |
| opencode | mcp | https://opencode.ai/docs/mcp-servers | 2026-08-19 |
| opencode | profiles | https://opencode.ai/docs/rules | 2026-08-19 |
