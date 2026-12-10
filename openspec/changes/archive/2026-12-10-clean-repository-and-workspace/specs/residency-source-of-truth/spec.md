## ADDED Requirements

### Requirement: Every entry of the project folder has an owner

The repository root and the main checkout SHALL keep every entry either versioned with a documented owner or ignored by a named rule in `.gitignore` or `.git/info/exclude`. Local configuration that an agent harness writes for one machine and local copies that a harness generates from versioned sources SHALL be ignored by exact paths or exact path prefixes. Work that exists only on disk SHALL be committed to a branch and pushed, or moved to a dated quarantine folder outside the repository, before any worktree, branch or folder that holds it is removed.

#### Scenario: A contributor checks the main checkout after a cleanup
- **WHEN** the contributor runs `git status` on `main`
- **THEN** it reports no modified files and no untracked entries that are not ignored
- **AND** the root README names the owner of every top-level folder that is not product code, documentation or OpenSpec.

#### Scenario: A worktree holds work that is not on origin
- **WHEN** a worktree has uncommitted changes, unpushed commits or private files that exist nowhere else
- **THEN** the changes go to a rescue branch that is pushed, and the private files are copied to the main checkout without overwriting any file
- **AND** a private file that exists on both sides with different content is kept next to the original as `<file>.desde-<worktree>`
- **AND** only then is the worktree removed.
