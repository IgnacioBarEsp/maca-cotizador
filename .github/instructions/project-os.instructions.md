---
applyTo: "**/*"
---

Generated mirror from `.project-os/`. Do not edit directly.

Reglas por ruta: se aplican cuando coinciden sus patrones; el índice no activa sus cuerpos.

- [documentation](project-os-documentation.instructions.md): `**/*.md`, `docs/**/*`
- [governance](project-os-governance.instructions.md): `.project-os/**/*`, `.project-constructor/**/*`, `openspec/**/*`, `.github/**/*`
- [tests](project-os-tests.instructions.md): `**/*.test.*`, `**/*.spec.*`, `test/**/*`, `tests/**/*`
- [ui-design](project-os-ui-design.instructions.md): `product/app/src/ui/**/*`, `product/app/src/shell/**/*`, `**/prototipo-*.html`, `docs/residencia/ux/**/*`, `landing/**/*.html`, `landing/**/*.css`, `landing/**/*.js`
- [universal](project-os-universal.instructions.md): `**/*`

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
