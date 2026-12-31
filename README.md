# Planwave

Planwave (formerly `agy-plan-exec`) is a zero-dependency Antigravity plugin that checks design specs and implementation plans with fresh-context reviewers, then runs approved tasks in parallel Swarm worktrees or a sequential queue.

Specs and plans are saved as Antigravity brain artifacts so your target repository stays clean while the native **Proceed** button stays hidden until reviews finish.

## How It Works

Instead of registering duplicate `/grill-me` or `/plan` slash commands, Planwave extends Antigravity's built-in `/grill-me` and `/plan` commands through its always-on [`rules/AGENTS.md`](rules/AGENTS.md) rule and model-invoked `brainstorming` and `writing-plans` skills.

1. **Design (`/grill-me`):** Run a design interview grounded in your repo's rules, skills, and sibling features. Save `design_spec.md` and run a fresh-context Strategic Goldfish review on multi-part projects before you approve the spec.
2. **Plan (`/plan`):** Break an approved spec or settled requirements into small, concrete tasks with exact file paths, interface contracts, and matching checks (`red-green`, `edit-validate`, or `prune-verify`) in `implementation_plan.md`. On open-ended `/plan` requests with no spec, `writing-plans` asks whether to design first, plan directly, or make a quick change. Larger or riskier plans run Dual Goldfish reviews automatically; you can also run `/plan-review` anytime.
3. **Execute (`/wave-exec` or `/serial-exec`):** Run approved tasks through native Antigravity Swarm with live `plan.json` overview tracking. `/wave-exec` runs independent tasks concurrently in isolated `share` worktrees and cherry-picks verified commits onto your parent branch before cleanup; `/serial-exec` runs tasks one by one on your parent working copy.

## Workflow & Components

| Component | Invocation | Role | File |
| --- | --- | --- | --- |
| `brainstorming` | Model-invoked (extends `/grill-me`) | Runs Socratic design interviews grounded in `Tier 1 > Tier 2` repo rules and sibling features, opening with a minute-1 codebase mental-model playback and using selective visuals (`generative_ui`), structured choices (`ask_question`), and Strategic Goldfish review to produce `design_spec.md` with falsifiable acceptance criteria. | [`skills/brainstorming/SKILL.md`](skills/brainstorming/SKILL.md) |
| `writing-plans` | Model-invoked (extends `/plan`) | Triages open-ended requests without a spec, runs intent-based reuse and peer-divergence recon, carries `**Strategic Audit:**` status, and writes pinned-contract tasks with right-sized, falsifiable checks (`red-green`, `edit-validate`, `prune-verify`), Dual Goldfish risk gating, and per-task commits in `implementation_plan.md`. | [`skills/writing-plans/SKILL.md`](skills/writing-plans/SKILL.md) |
| `/plan-review` | User-invoked (`/plan-review`) | Runs fresh-context Plan Readiness and Codebase Reality reviews on any implementation plan on demand. | [`skills/plan-review/SKILL.md`](skills/plan-review/SKILL.md) |
| `/wave-exec` | User-invoked (`/wave-exec`) | Runs a plan in bounded disjoint parallel waves (up to 5 Swarm workers per wave, `workspace: "share"` for two or more concurrent editors), cherry-picking per-task commits before removing workers. | [`skills/wave-exec/SKILL.md`](skills/wave-exec/SKILL.md) |
| `/serial-exec` | User-invoked (`/serial-exec`) | Runs a plan sequentially task by task via Swarm workers on your parent working copy, keeping one commit per task. | [`skills/serial-exec/SKILL.md`](skills/serial-exec/SKILL.md) |
| Strategic Zoom-Out Goldfish | Isolated agent (`strategic-zoom-out-goldfish`) | Produces a cold-start comprehension playback and checks `design_spec.md` with zero chat history against repo rules, manifests, intent-based reuse, peer splits, YAGNI, and material spec gaps. | [`agents/strategic-zoom-out-goldfish.md`](agents/strategic-zoom-out-goldfish.md) |
| Plan Readiness Goldfish | Isolated agent (`plan-readiness-goldfish`) | Produces a cold-start comprehension playback and reviews `implementation_plan.md` from docs alone (shell disabled) to verify a single-task Swarm worker can run each task without chat history. | [`agents/plan-readiness-goldfish.md`](agents/plan-readiness-goldfish.md) |
| Codebase Reality Goldfish | Isolated agent (`codebase-reality-goldfish`) | Checks `implementation_plan.md` against live repo rules, skills, manifests, paths/symbols, transitive files, and commands—running execution-only checks when `**Strategic Audit:** Completed` and full intent-based reuse plus undocumented peer-split checks otherwise. | [`agents/codebase-reality-goldfish.md`](agents/codebase-reality-goldfish.md) |
| Planning Rules | Always-on | Enforces `Pre-Flight Skill Protocol` (`Tier 1 > Tier 2` authority and `[LEGACY DRIFT]`) and `Plan Artifact Protocol` (brain-artifact paths under `<appDataDir>/brain/<conversation-id>/` and `RequestFeedback` gating). | [`rules/AGENTS.md`](rules/AGENTS.md) |
| Strategic Review Reference | Shared reference | Defines Strategic Goldfish dispatch, fail-closed status, receipt-backed declines, and one-round question triage for `brainstorming`. | [`references/STRATEGIC-REVIEW.md`](references/STRATEGIC-REVIEW.md) |
| Plan Review Reference | Shared reference | Defines the Structural Risk Adaptive Gate, Dual Goldfish dispatch, disk-verified patching, receipt-backed `CONTEST`, and convergence re-audits for `writing-plans` and `/plan-review`. | [`references/PLAN-REVIEW.md`](references/PLAN-REVIEW.md) |
| Swarm Board Reference | Shared reference | Defines shared Swarm preflight, opt-in worker model routing, partial `[Tasks X-Y]` and cold-coordinator recovery, `plan.json` overview state, worker briefs, `[blocked]` handling, git recovery, and finalization (`walkthrough.md` review handoff with `<base-sha>..HEAD` and spec/plan paths, plus opt-in design promotion) for `/wave-exec` and `/serial-exec`. | [`references/SWARM-BOARD.md`](references/SWARM-BOARD.md) |

Supporting files: [`plugin.json`](plugin.json) (manifest), [`CHANGELOG.md`](CHANGELOG.md) (release history), [`assets/logo.svg`](assets/logo.svg) (`256×256` icon), and [`docs/index.html`](docs/index.html) (static overview site).

## Optional Model Routing

Swarm workers, Goldfish reviewers, and `research` subagents inherit your active conversation model by default. To keep planning, coordination, and repairs on a stronger model while delegating tasks or recon to a faster model, name the target model in your prompt or `~/.gemini/GEMINI.md`:

- **Swarm task workers (`/wave-exec`, `/serial-exec`):** Request a faster or specific worker model (for example, `/wave-exec using Gemini Helium (High) for workers`). Preflight resolves an exact available name through `swarm{action:"models"}` and uses it across waves, queued tasks, sharded pools, and replacements. Repair workers (`integrator-N`) stay on the coordinator's model unless you pin them too. If a worker hits quota and hot-swaps models, remaining task spawns adopt the replacement model.
- **Recon and Goldfish reviewers (`invoke_subagent`):** Keep Goldfish reviewers on `inherit` by default so audits match the parent model's reasoning strength. When you ask for tiered or named subagent models, `brainstorming` and `writing-plans` pass `Model: "flash"` (or your requested model) to `research`, and Goldfish dispatches accept portable tiers (`pro`, `flash`) or specific Gemini selector models on personal Google Accounts in the Antigravity desktop app (`v2.43+`, Gemini parent).

## Installation

Planwave has no build step, MCP servers, hooks, scripts, or external runtime dependencies. Both the Antigravity app and the `agy` CLI load plugins from `~/.gemini/config/plugins/`.

### Option 1: Install with the `agy` CLI (recommended)

```bash
agy plugin install https://github.com/ankemp/planwave
```

This clones the repository into `~/.gemini/config/plugins/planwave`. GitHub-installed plugins do not auto-update; to update later, run either:

```bash
# Pull new commits in place
git -C ~/.gemini/config/plugins/planwave pull

# Or replace the installed copy via agy
agy plugin install https://github.com/ankemp/planwave
```

### Option 2: Clone and symlink (local development)

Use an **absolute source path** in `ln -s` (relative targets resolve from `~/.gemini/config/plugins/`), and keep the symlink named `planwave` to match `plugin.json` because Antigravity keys plugin config on the directory name.

```bash
git clone https://github.com/ankemp/planwave.git /abs/path/to/planwave
mkdir -p ~/.gemini/config/plugins
ln -s /abs/path/to/planwave ~/.gemini/config/plugins/planwave
```

With a symlink, running `git pull` in `/abs/path/to/planwave` updates the installed plugin in place.

## Verify

Start a new session (or reload Antigravity and confirm **Planwave** is enabled under **Customizations**), then validate the installed plugin from a terminal:

```bash
agy plugin list
agy plugin validate --strict ~/.gemini/config/plugins/planwave
```

To validate the repository directly before installing:

```bash
agy plugin validate --strict https://github.com/ankemp/planwave
```

## Migrating

### From `agy-plan-exec` (rebrand)

Remove the previous `agy-plan-exec` directory or symlink before installing `planwave` so Antigravity does not load duplicate rules or skills:

```bash
rm -rf ~/.gemini/config/plugins/agy-plan-exec
agy plugin install https://github.com/ankemp/planwave
```

If you use a local clone, rename or re-create the symlink at `~/.gemini/config/plugins/planwave` and update its remote URL:

```bash
git -C /abs/path/to/planwave remote set-url origin https://github.com/ankemp/planwave.git
```

### From loose global skills

Antigravity deduplicates rules by file path (not content) and loads loose global skills alongside installed plugins. If you still have loose copies of these workflows, clean them up after installing Planwave:

1. Remove the migrated skill directories from `~/.gemini/config/skills/`:

   ```bash
   rm -rf \
     ~/.gemini/config/skills/brainstorming \
     ~/.gemini/config/skills/writing-plans \
     ~/.gemini/config/skills/wave-exec \
     ~/.gemini/config/skills/serial-exec
   ```

2. Remove the migrated `Pre-Flight Skill Protocol` and `Plan Artifact Protocol` sections from `~/.gemini/GEMINI.md` (leave unrelated global rules intact).
