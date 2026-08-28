---
applyTo: "**/*"
---

Generated mirror from `.project-os/`. Do not edit directly.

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

### universal

Globs: `**/*`

- Preserve unrelated work and stop on overlapping changes.
- Never expose secret values; document only environment variable names.
- Use the active evidence profile and keep rollback proportional.
- Do not mark work complete without observable evidence.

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
