# Changelog

Notable changes to Planwave (formerly `agy-plan-exec`), ordered newest first.

## 2.4.0 (2026-12-31)

### Added
- `design_spec.md` and `implementation_plan.md` now carry a `**Strategic Audit:**` field (`Completed`, `Skipped (Small change)`, `Not run`, or `Pending (direct /plan)`) so downstream planning and review know whether a strategic audit already ran.

### Changed
- `codebase-reality-goldfish` now adapts its audit depth to `**Strategic Audit:**`. It runs execution-only checks when a strategic audit already completed, and full reuse plus undocumented peer-split checks (including shared test infrastructure and standalone `ESCALATE` reporting) otherwise.
- `brainstorming`, `writing-plans`, and `strategic-zoom-out-goldfish` now sample 3-5 peers using `git log` recency, run capability and intent searches with `rg` or `git grep`, and route undocumented peer splits or unconfirmed repo defaults to user confirmation.
- Updated `docs/index.html` footer and workflow descriptions to match 2.4.0.

## 2.3.0 (2026-12-31)

### Breaking & Migration
- Renamed the plugin from `agy-plan-exec` (`AGY Plan & Exec`) to `planwave` (`Planwave`), moved the repository to `https://github.com/ankemp/planwave`, and replaced the icon with a `256x256` goldfish-on-waves logo. Remove `~/.gemini/config/plugins/agy-plan-exec` before installing `planwave` (or rename your local symlink to `planwave` and run `git remote set-url origin https://github.com/ankemp/planwave.git`) so Antigravity does not load duplicate rules or skills.

### Added
- Added a static overview site under `docs/` with interactive pipeline stages, sample Goldfish audit walkthroughs, light/dark/system themes, a goldfish easter egg, and automatic GitHub Pages deployment via `.github/workflows/deploy-pages.yml`.
- Added cold-start `## Comprehension Playback` sections to `plan-readiness-goldfish` and `strategic-zoom-out-goldfish`, paired with triage checks in `PLAN-REVIEW.md` and `STRATEGIC-REVIEW.md` that flag silent spec or plan misreadings even when findings return `LGTM`.
- Added a 3-5 bullet Current System Mental Model opening and `research` subagent delegation (`> 2` files) to `brainstorming`.
- Added falsifiable acceptance criteria and skeptical proof checks across `brainstorming` and `writing-plans`.
- Added cold-coordinator recovery to `SWARM-BOARD.md`, including recovering `<base-sha>` from `board.jsonl` or `git log`, preserving live `share` worktrees before retiring workers, and reconciling already-landed tasks.
- Added a `Review Handoff` block (`<base-sha>..HEAD`, plan path, and spec path) to `walkthrough.md` and an opt-in finalization prompt to promote `Project`-sized specs into committed repo design docs or ADRs.

### Changed
- Capped concurrent `/wave-exec` waves at 5 workers, splitting larger dependency levels into sequential sub-waves.
- Framed Zero-Decision in `writing-plans` as pinned contracts versus worker implementation discretion. Per-task commits remain preserved by default unless you request a single squashed commit.

## 2.2.2 (2026-12-31)

### Added
- Added an input preflight to `PLAN-REVIEW.md` and `STRATEGIC-REVIEW.md` that checks `[PLAN_PATH]`, `[SPEC_PATH]`, and every path in `[AUTHORITATIVE_PATHS]` are readable on disk before spawning Goldfish agents.

### Changed
- Required disk-verified citation grounding during review triage, routing unconfirmable findings to `ESCALATE` (`PLAN-REVIEW.md`) or `Theirs` (`STRATEGIC-REVIEW.md`).
- Required exact spec-section citations from `strategic-zoom-out-goldfish`.

## 2.2.1 (2026-12-31)

### Changed
- Updated `brainstorming`, `writing-plans`, and all three Goldfish auditors to favor deterministic enforcement (types, schemas, path boundaries, and lint/build checks) over prose comments or conventions.
- Tightened Swarm worker hygiene in `SWARM-BOARD.md`, `/wave-exec`, and `/serial-exec`: workers must post `[blocked]` instead of shipping shortcuts or lint/type suppressions, and they must not add unsolicited markdown files or workaround comments.
- Calibrated verification rigor to project maturity, favoring lightweight spikes for exploratory work while treating invariant, property-based, and repo-supported formal checks as right-sized for settled state, concurrency, protocol, and auth/billing logic.

## 2.2.0 (2026-12-23)

### Added
- Added canonical `gate:` provenance posts in `board.jsonl` (`gate: base=<base-sha> wave=<wave-id> landed: <roster-name>=<sha>`) after each landed wave in `/wave-exec` and each task in `/serial-exec`. These posts record parent-branch post-cherry-pick commit SHAs with zero `@` mentions and no premature `[done]` tag.

## 2.1.0 (2026-12-23)

### Added
- Added opt-in model routing for Swarm task workers, `research` subagents, and Goldfish reviewers through prompt instructions or `~/.gemini/GEMINI.md`. All workers and subagents still inherit your active conversation model by default.

### Changed
- Coordinators now resolve requested worker models through `swarm{action:"models"}` during preflight, keep `integrator-N` repair workers on the coordinator's model unless explicitly pinned, and carry quota hot-swap replacement models forward to remaining task spawns.

## 2.0.0 (2026-12-22)

### Removed
- Deleted `scripts/verify-plan.mjs` and its Node test file, and retired `inventive-catalyst-goldfish`. Planwave now ships zero scripts and three Goldfish agents (`strategic-zoom-out-goldfish`, `plan-readiness-goldfish`, and `codebase-reality-goldfish`).

### Changed
- Overhauled Goldfish grounding and review triage across `PLAN-REVIEW.md`, `STRATEGIC-REVIEW.md`, and the three remaining agents with independent repo/manifest/sibling checks, an "Already Solved?" reuse ladder, design-first precedence, disk-verified patching, receipt-backed `CONTEST` and decline decisions, structural-risk adaptive gating, and convergence re-audits.
- Streamlined `rules/AGENTS.md` and all five skills.
- Added pre-draft live-code recon to `writing-plans`, plus partial `[Tasks X-Y]` and resume support, `[blocked]` handling, and scoped dirty-tree resets (`git restore`) to `SWARM-BOARD.md`.

## 1.2.3 (2026-12-21)

### Fixed
- Enforced hub-and-spoke reporting in `/wave-exec` and `SWARM-BOARD.md` so workers and opt-in `verifier` agents report directly to `@coordinator` instead of paging peers.
- Routed post-landing repairs on landed `share` waves through `wave-integrator` on the parent branch instead of messaging isolated `share` workers after commits land.

## 1.2.2 (2026-12-09)

### Added
- Added upfront `Entry Triage` to `writing-plans`. On open-ended `/plan` requests without a spec, it asks via `ask_question` whether to run a design spec first, plan directly, or make a quick change.

### Fixed
- Removed `/plan` trigger overlap between `rules/AGENTS.md` and `brainstorming` so `/grill-me` routes to `brainstorming` and `/plan` routes to `writing-plans`.

## 1.2.1 (2026-12-08)

### Added
- Added an explicit `[Blocker]` / `[Major]` materiality rubric in `PLAN-REVIEW.md` that routes disputed `[Blocker]` findings to `ESCALATE`.
- Added defensive-bloat and test-matrix checks in the Goldfish agents, plus `git diff --stat` proportionality checks in `/wave-exec` and `/serial-exec`.
- Added the `edit-validate` task archetype and anti-synthetic-test guardrails in `writing-plans` for declarative, config, CI, schema, and documentation changes.
- Added `.agents/rules/repo-policy.md`.

### Changed
- Generalized `/wave-exec` and `/serial-exec` verification gates to run applicable project checks.

### Removed
- Dropped Node regex and prose tests for Markdown and manifest files in favor of `agy plugin validate --strict .`.

## 1.2.0 (2026-12-04)

### Added
- Added four isolated Goldfish subagent personas (`strategic-zoom-out-goldfish`, `inventive-catalyst-goldfish`, `plan-readiness-goldfish`, and `codebase-reality-goldfish`), the `references/STRATEGIC-REVIEW.md` pre-plan review protocol, and the `scripts/verify-plan.mjs` pre-Goldfish structural verifier (later removed in 2.0.0).
- Added `/grill-me` integration, `Tier 1 > Tier 2` rules-over-code authority, `[LEGACY DRIFT]` flagging, and spec-to-plan contradiction checks across `rules/AGENTS.md`, `brainstorming`, `writing-plans`, and `/plan-review`.

### Changed
- Migrated `/wave-exec` and `/serial-exec` to `.system_generated/swarm/plan.json` Overview tracking and enforced disjoint `share` waves.
- Tightened `RequestFeedback` gating on `Awaiting decisions` halts.

## 1.1.0 (2026-11-30)

### Added
- Added the shared Goldfish plan-review protocol (`references/PLAN-REVIEW.md`), the standalone `/plan-review` skill, and an adaptive review gate in `writing-plans`.
- Added the `prune-verify` removal workflow, `Delete:` file tracking, and tombstone-test guardrails across `writing-plans`, `PLAN-REVIEW.md`, `/wave-exec`, and `/serial-exec`.

### Fixed
- Deferred the native **Proceed** button until spec and plan reviews complete by keeping brain artifacts at `UserFacing: false, RequestFeedback: false` while drafting or awaiting reviews, then flipping a `**Status:**` header on final handoff.

## 1.0.0 (2026-11-24)

### Added
- Initial release as `agy-plan-exec` (`AGY Plan & Exec`), including `rules/AGENTS.md` (`Pre-Flight Skill Protocol` and `Plan Artifact Protocol`), `brainstorming`, `writing-plans`, `/wave-exec`, `/serial-exec`, `references/SWARM-BOARD.md`, `plugin.json`, `assets/logo.svg`, and `README.md`.
