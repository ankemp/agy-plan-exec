# AGY Plan & Exec (`agy-plan-exec`)

An end-to-end, pure-Markdown Antigravity plugin for structured design, planning, and native Swarm execution. It connects a structured workflow—`/grill-me` + `brainstorming` (`design_spec.md`) → Strategic Goldfish pre-plan review → `writing-plans` (`implementation_plan.md`) → Dual Goldfish plan review (automatic via adaptive gate or on-demand via `/plan-review`) → `/wave-exec` (parallel dependency waves) or `/serial-exec` (sequential task queue)—backed by always-on brain-artifact rules so specs and plans render with the native **Proceed** button while keeping target project repositories clean.

## Workflow & Components

| Component | Invocation | Role | File |
| --- | --- | --- | --- |
| `brainstorming` | Model-invoked | Socratic design exploration and `/grill-me` interviews with Tier 1 rules/skills grounding, combined A+B recommendation framing, native visuals (`generative_ui`), structured choices (`ask_question`), and Strategic Goldfish pre-plan review (`references/STRATEGIC-REVIEW.md`) to produce an approved `design_spec.md` brain artifact. | [`skills/brainstorming/SKILL.md`](skills/brainstorming/SKILL.md) |
| `writing-plans` | Model-invoked | Turns an approved spec or requirements into bite-sized TDD tasks with `Consumes`/`Produces` interfaces, inlined verification commands, adaptive Goldfish verification, and Step 5 per-task commits in `implementation_plan.md`. | [`skills/writing-plans/SKILL.md`](skills/writing-plans/SKILL.md) |
| `/plan-review` | User-invoked (`/plan-review`) | Runs fresh-context Goldfish reviews (Readiness & Comprehension + Codebase Reality) on any implementation plan on demand. | [`skills/plan-review/SKILL.md`](skills/plan-review/SKILL.md) |
| `/wave-exec` | User-invoked (`/wave-exec`) | Executes an implementation plan in dependency waves via native Swarm workers (`workspace: "share"` mandatory for 2+ concurrent editing workers), landing worker-owned per-task commits and keeping them by default. | [`skills/wave-exec/SKILL.md`](skills/wave-exec/SKILL.md) |
| `/serial-exec` | User-invoked (`/serial-exec`) | Executes an implementation plan sequentially task-by-task via native Swarm workers on the parent working copy, preserving worker-owned per-task commits by default. | [`skills/serial-exec/SKILL.md`](skills/serial-exec/SKILL.md) |
| Planning Rules | Always-on | Enforces `Pre-Flight Skill Protocol` (Tier 1 > Tier 2 rules/skills authority hierarchy and `[LEGACY DRIFT]` checks across `/grill-me` and `/plan`) and `Plan Artifact Protocol` (`design_spec.md` and `implementation_plan.md` under `<appDataDir>/brain/<conversation-id>/` with `RequestFeedback: true`). | [`rules/AGENTS.md`](rules/AGENTS.md) |
| Strategic Review Reference | Shared reference | Single source of truth for fresh-context Strategic Goldfish pre-plan review (Zoom-Out, Standards-Anchored Reuse & Spec Gaps + Inventive Catalyst TRIZ lens), fail-closed status, and one-round question triage used by `brainstorming`. | [`references/STRATEGIC-REVIEW.md`](references/STRATEGIC-REVIEW.md) |
| Plan Review Reference | Shared reference | Single source of truth for adaptive gating, dual Goldfish reviewer prompts, `FIX`/`CONTEST`/`ESCALATE` triage, post-fix YAGNI guard, and inline `[UNVERIFIED]`/`[ACK:]` tags shared by `writing-plans` and `/plan-review`. | [`references/PLAN-REVIEW.md`](references/PLAN-REVIEW.md) |
| Swarm Board Reference | Shared reference | Single source of truth for native Swarm startup, `view.json` Swarm Overview state, board conventions, and warm quota recovery shared by `/wave-exec` and `/serial-exec`. | [`references/SWARM-BOARD.md`](references/SWARM-BOARD.md) |

Additional plugin files: [`plugin.json`](plugin.json) (manifest) and [`assets/logo.svg`](assets/logo.svg) (128×128 icon).

## Installation

This is a pure-Markdown plugin with no external runtime dependencies, MCP servers, hooks, or build step. Both the Antigravity app and the `agy` CLI share plugins installed under `~/.gemini/config/plugins/`.

### Option 1: Install with the `agy` CLI (recommended)

```bash
agy plugin install https://github.com/ankemp/agy-plan-exec
```

This clones the repository into `~/.gemini/config/plugins/agy-plan-exec`. Plugins installed from a GitHub URL do not auto-update; to pull future updates, run either:

```bash
# Pull new commits in place
git -C ~/.gemini/config/plugins/agy-plan-exec pull

# Or replace the installed copy via agy
agy plugin install https://github.com/ankemp/agy-plan-exec
```

### Option 2: Clone and symlink (for local development)

Clone the repository anywhere on your machine and symlink it into `~/.gemini/config/plugins/agy-plan-exec`:

```bash
git clone https://github.com/ankemp/agy-plan-exec.git /abs/path/to/agy-plan-exec
mkdir -p ~/.gemini/config/plugins
ln -s /abs/path/to/agy-plan-exec ~/.gemini/config/plugins/agy-plan-exec
```

Use an **absolute source path** in `ln -s`, because relative symlink targets resolve from `~/.gemini/config/plugins/`. Keep the directory or symlink named `agy-plan-exec` to match `plugin.json`—Antigravity keys plugin configuration on the directory name. With a symlink, running `git pull` in `/abs/path/to/agy-plan-exec` updates the installed plugin in place.

## Verify

Start a new session (or reload the Antigravity app and confirm **AGY Plan & Exec** is enabled under **Customizations**), then verify the installation and static contract suite from a terminal:

```bash
agy plugin list
agy plugin validate --strict ~/.gemini/config/plugins/agy-plan-exec
```

From a local clone, you can also run the zero-dependency static contract tests (requires Node.js):

```bash
node --test tests/*.test.mjs
```

You can also validate the remote repository directly before installing:

```bash
agy plugin validate --strict https://github.com/ankemp/agy-plan-exec
```

## Migrating from Loose Customizations

Antigravity deduplicates rules by **file path** (not by content) and discovers loose global skills alongside installed plugins. If you previously maintained loose copies of these workflows, clean them up after installing `agy-plan-exec` to avoid duplicate skill entries and double rule injection:

1. Remove the migrated loose skill directories from `~/.gemini/config/skills/`:

   ```bash
   rm -rf \
     ~/.gemini/config/skills/brainstorming \
     ~/.gemini/config/skills/writing-plans \
     ~/.gemini/config/skills/wave-exec \
     ~/.gemini/config/skills/serial-exec
   ```

2. Prune the migrated `Pre-Flight Skill Protocol` and `Plan Artifact Protocol` sections from `~/.gemini/GEMINI.md` (keeping any unrelated global rules such as subagent delegation or tool selection intact).
