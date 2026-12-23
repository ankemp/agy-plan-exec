---
trigger: always_on
---

# Working on `agy-plan-exec`

Repo-local guidance for maintaining `agy-plan-exec` itself. (The shipped user-workspace plugin rule lives in `rules/AGENTS.md`.)

## Verification Policy

Never add Node regex or prose tests for Markdown or manifest files:

- **Plugin manifest, skills, agents, rules, and docs** (`plugin.json`, `skills/`, `agents/`, `references/`, `rules/AGENTS.md`, `README.md`): validate natively with `agy plugin validate --strict .` and confirm relative links resolve.

## Authoring & Build Constraints

- Keep zero external runtime dependencies and no `package.json`, scripts, or build step.
- Keep `plugin.json` limited to Antigravity's supported top-level manifest keys (`plugin` skill).
- Keep `rules/AGENTS.md` concise (always-on context load), strip trigger lists from user-invoked skills (`disable-model-invocation: true`), and keep shared multi-skill protocols in `references/` as a single source of truth.
