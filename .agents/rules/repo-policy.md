---
trigger: always_on
---

# Working on `agy-plan-exec`

Repo-local guidance for maintaining `agy-plan-exec` itself. (The shipped user-workspace plugin rule lives in `rules/AGENTS.md`.)

## Verification Policy

Match verification to the artifact — never add Node regex or prose tests for Markdown or manifest files:

- **Plugin manifest, skills, agents, rules, and docs** (`plugin.json`, `skills/`, `agents/`, `references/`, `rules/AGENTS.md`, `README.md`): validate natively with `agy plugin validate --strict .` and confirm relative links resolve.
- **Executable scripts** (`scripts/*.mjs`): cover with zero-dependency `node:test` unit/CLI tests under `tests/` (`node --test tests/*.test.mjs`).

## Authoring & Build Constraints

- Keep zero external runtime dependencies and no `package.json` or build step; `scripts/*.mjs` uses Node built-ins only.
- Keep `plugin.json` limited to Antigravity's supported top-level manifest keys (`plugin` skill).
- Keep `rules/AGENTS.md` concise (always-on context load), strip trigger lists from user-invoked skills (`disable-model-invocation: true`), and keep shared multi-skill protocols in `references/` as a single source of truth.
