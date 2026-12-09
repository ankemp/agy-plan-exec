# AGY Plan & Exec (`agy-plan-exec`)

An end-to-end Antigravity plugin with zero external runtime dependencies for structured design, planning, and native Swarm execution. It connects a structured workflow—`/grill-me` + `brainstorming` (`design_spec.md`) → Strategic Goldfish pre-plan review → `/plan` + `writing-plans` (`implementation_plan.md`) → `verify-plan.mjs` structural check + Dual Goldfish plan review (automatic via adaptive gate or on-demand via `/plan-review`) → `/wave-exec` (parallel dependency waves) or `/serial-exec` (sequential task queue)—backed by always-on brain-artifact rules so specs and plans render with the native **Proceed** button while keeping target project repositories clean.

Rather than registering duplicate `/grill-me` or `/plan` slash commands, `agy-plan-exec` enhances Antigravity's built-in `/grill-me` and `/plan` slash commands through its always-on [`rules/AGENTS.md`](rules/AGENTS.md) pre-flight protocol and model-invoked `brainstorming` / `writing-plans` skills. Start with `/grill-me` to run a design interview directly, or start with `/plan`—if no `design_spec.md` exists and scope is open-ended, `writing-plans` asks upfront via `ask_question` whether to run a design spec first, plan directly, or treat it as a quick change.

## Workflow & Components

| Component | Invocation | Role | File |
| --- | --- | --- | --- |
| `brainstorming` | Model-invoked (enhances built-in `/grill-me`) | Socratic design exploration and `/grill-me` interviews with Tier 1 rules/skills grounding, combined A+B recommendation framing, native visuals (`generative_ui`), structured choices (`ask_question`), and Strategic Goldfish pre-plan review (`references/STRATEGIC-REVIEW.md`) to produce an approved `design_spec.md` brain artifact. | [`skills/brainstorming/SKILL.md`](skills/brainstorming/SKILL.md) |
| `writing-plans` | Model-invoked (enhances built-in `/plan`) | Triages scope via `ask_question` when `/plan` starts without a spec and intent is open-ended; turns an approved spec or settled requirements into Zero-Decision bite-sized tasks with right-sized verification (`red-green` TDD for executable logic, `edit-validate` for config/CI/infra/docs, `prune-verify` for removals), `Consumes`/`Produces` interfaces, `verify-plan.mjs` deterministic checks, adaptive Goldfish verification, and per-task commits in `implementation_plan.md`. | [`skills/writing-plans/SKILL.md`](skills/writing-plans/SKILL.md) |
| `/plan-review` | User-invoked (`/plan-review`) | Runs `verify-plan.mjs` and fresh-context Goldfish reviews (Readiness & Comprehension + Codebase Reality) on any implementation plan on demand. | [`skills/plan-review/SKILL.md`](skills/plan-review/SKILL.md) |
| `/wave-exec` | User-invoked (`/wave-exec`) | Executes an implementation plan in disjoint dependency waves via native Swarm workers (`workspace: "share"` mandatory for 2+ concurrent editing workers) and `plan.json` Swarm Overview state, landing worker-owned per-task commits. | [`skills/wave-exec/SKILL.md`](skills/wave-exec/SKILL.md) |
| `/serial-exec` | User-invoked (`/serial-exec`) | Executes an implementation plan sequentially task-by-task via native Swarm workers on the parent working copy with `plan.json` Swarm Overview state, preserving worker-owned per-task commits. | [`skills/serial-exec/SKILL.md`](skills/serial-exec/SKILL.md) |
| Strategic Zoom-Out Goldfish | Isolated agent (`strategic-zoom-out-goldfish`) | Fresh-context pre-plan auditor that verifies `design_spec.md` against Tier 1 rules/skills, live repository reality, problem altitude, YAGNI, and material spec gaps. | [`agents/strategic-zoom-out-goldfish.md`](agents/strategic-zoom-out-goldfish.md) |
| Inventive Catalyst Goldfish | Isolated agent (`inventive-catalyst-goldfish`) | Doc-only fresh-context auditor that inspects `design_spec.md` for accepted false compromises using a 10-pattern TRIZ catalog, exiting early when balanced. | [`agents/inventive-catalyst-goldfish.md`](agents/inventive-catalyst-goldfish.md) |
| Plan Readiness Goldfish | Isolated agent (`plan-readiness-goldfish`) | Doc-only cold-start auditor that verifies `implementation_plan.md` stands on its own for single-task Swarm workers via Paraphrase First, Zero-Decision, and interface checks. | [`agents/plan-readiness-goldfish.md`](agents/plan-readiness-goldfish.md) |
| Codebase Reality Goldfish | Isolated agent (`codebase-reality-goldfish`) | Live-repository auditor that verifies `implementation_plan.md` against Tier 1 rules/skills, `Modify:`/`Delete:` paths, existing symbols, and Tier-1-compliant reuse. | [`agents/codebase-reality-goldfish.md`](agents/codebase-reality-goldfish.md) |
| Plan Verification Script | Node CLI (`scripts/verify-plan.mjs`) | Deterministic zero-dependency Node script that validates plan structure, `specPath`, `AUTHORITATIVE_PATHS`, `Modify:`/`Delete:` existence, task dependencies, and Adaptive Gate heuristics before Goldfish dispatch. | [`scripts/verify-plan.mjs`](scripts/verify-plan.mjs) |
| Planning Rules | Always-on | Enforces `Pre-Flight Skill Protocol` (Tier 1 > Tier 2 rules/skills authority hierarchy and `[LEGACY DRIFT]` checks across built-in `/grill-me` and `/plan`) and `Plan Artifact Protocol` (`design_spec.md` and `implementation_plan.md` under `<appDataDir>/brain/<conversation-id>/` with `RequestFeedback: true`). | [`rules/AGENTS.md`](rules/AGENTS.md) |
| Strategic Review Reference | Shared reference | Single source of truth for fresh-context Strategic Goldfish pre-plan review (`strategic-zoom-out-goldfish` + `inventive-catalyst-goldfish`), fail-closed status, and one-round question triage used by `brainstorming`. | [`references/STRATEGIC-REVIEW.md`](references/STRATEGIC-REVIEW.md) |
| Plan Review Reference | Shared reference | Single source of truth for `verify-plan.mjs` gating, dual Goldfish review dispatch (`plan-readiness-goldfish` + `codebase-reality-goldfish`), `FIX`/`CONTEST`/`ESCALATE` triage, post-fix YAGNI guard, and `[UNVERIFIED]`/`[ACK: user — <reason>]` provenance shared by `writing-plans` and `/plan-review`. | [`references/PLAN-REVIEW.md`](references/PLAN-REVIEW.md) |
| Swarm Board Reference | Shared reference | Single source of truth for native Swarm startup, `.system_generated/swarm/plan.json` Swarm Overview state, board conventions, and warm quota recovery shared by `/wave-exec` and `/serial-exec`. | [`references/SWARM-BOARD.md`](references/SWARM-BOARD.md) |

Additional plugin files: [`plugin.json`](plugin.json) (manifest) and [`assets/logo.svg`](assets/logo.svg) (128×128 icon).

## Installation

This plugin has zero external runtime dependencies—no MCP servers, hooks, or build step (Node.js is only required to run `scripts/verify-plan.mjs` and its unit tests). Both the Antigravity app and the `agy` CLI share plugins installed under `~/.gemini/config/plugins/`.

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

Start a new session (or reload the Antigravity app and confirm **AGY Plan & Exec** is enabled under **Customizations**), then verify the plugin manifest, skills, agents, and rules from a terminal:

```bash
agy plugin list
agy plugin validate --strict ~/.gemini/config/plugins/agy-plan-exec
```

From a local clone, run the unit and CLI tests for `scripts/verify-plan.mjs` (requires Node.js):

```bash
node --test tests/verify-plan.test.mjs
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
