# OpenCode generated fallback

Owner: project-constructor. Canonical sources live under `.project-os/`.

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

- Before changing anything visible in the app, read docs/residencia/ux/08-protocolo-de-diseno.md (v2): roles and tokens, measurable minimums, ten rules, patterns with their scope, states, access, icons and images, motion and themes. The landing is closed (#195); its notes live in landing/README.md.
- Process is proportional. An adjustment (a value, text or alignment with no change of flow, scope or risk) gets a brief review with before and after captures. A structural change first asks whether a value or a name solves it, then compares 2-3 structures captured at 360 x 800, always correcting the four questions and the minimums before choosing. When chosen by delegation it gets an independent critique with recorded findings; it is polished until its Blockers and Majors are resolved (Minors are recorded) and is not coded while one is open. The choice (by delegation or by Ignacio) is recorded in docs/residencia/ux/11-galeria.md before code, naming the exact variant and its evidence. A justified exception to a rule or pattern competes, with its scope, reason and evidence, but never removes undo for deletions and payments or confirmation of what is irreversible.
- Reviews of visible changes always include the design half, using the four questions and the minimums of 08. In designContract.test.ts, accessibility and behavior invariants stay; shape regressions tied to a P-NN may be replaced in the same change while keeping behavior coverage.

### universal

Globs: `**/*`

- Preserve unrelated work and stop on overlapping changes.
- Never expose secret values; document only environment variable names.
- Use the evidence the change declares for its surfaces and keep rollback proportional.
- Do not mark work complete without observable evidence.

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

- `allow` `github:write`, `git:push`, `merge`, `release`, `secret:create-or-rotate`
  Motivo: Ignacio delegated delivery on 2026-12-09 (#227, D-051): push, merge on green CI after an adversarial review by a different seat in a clean context, release and project secrets whose values are never printed. Every step is logged so he can review or revert it at any time.
- `allow` `read:workspace`, `git:status`, `validate:local`, `test:local`
  Motivo: Read-only inspection and local evidence are normal work inside the approved repository scope.
- `ask` `service:purchase`, `paid-feature:enable`, `license:accept`
  Motivo: Money and legal terms need the owner's yes. The agent leaves them in the «Te espera a ti» list with a default and never stops other work for them.
- `ask` `auth:consent`, `branch-protection:change`
  Motivo: OAuth consent and branch protection grant or remove authority. The agent prepares them, lists them for Ignacio in the «Te espera a ti» list of the absence log issue (D-051) and keeps working on everything else.
- `ask` `deliverable:submit`, `document:sign`, `account:create-for-maca`
  Motivo: Submitting a deliverable, signing or opening an account in MACA's name acts for a person. The agent leaves the files ready and lists them in «Te espera a ti» (D-051).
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
