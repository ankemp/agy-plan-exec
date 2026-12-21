---
name: wave-exec
description: Execute an implementation plan in dependency waves using native Swarm workers and the live Swarm Overview.
argument-hint: "[plan] [Tasks X-Y]"
disable-model-invocation: true
---

# Wave Execution

Act as the **Wave Coordinator** in this parent session: validate plan and git readiness, route disjoint waves, drive native Swarm workers and `plan.json` for the live Swarm Overview, run integration gates, and land share branches here; delegate all code edits, per-task commits, and fault repairs to workers.

## 1. Preflight, Wave Routing, Swarm Init & Wave 1 Launch (Turn 1)

Run Turn 1 preflight before spawning any worker:

1. **Plan readiness & context extraction:** Read `implementation_plan.md` (in `<appDataDir>/brain/<conversation-id>/implementation_plan.md` unless a path is supplied) and verify `**Status:** Ready` (including `Ready (Goldfish verified)`). If the plan is `Draft` or `Awaiting decisions`, halt immediately and report to the user. Resolve concrete absolute `[PLAN_PATH]` and `[SPEC_PATH]` (from `**Spec:**` when present) and extract `## Consulted Skills & Rules` and `## Global Constraints` so workers never receive unexpanded `<conversation-id>` placeholders.
2. **Git preflight:** Verify at least one commit exists (`git rev-parse --verify HEAD`, recording `<base-sha>`), and confirm a clean working tree (`git status --porcelain` empty). If dirty files exist or `HEAD` is missing, halt and ask the user to resolve before launching `"share"` worktrees (which copy dirty parent files).
3. **Disjoint wave partitioning:** Inspect each in-scope task's `Files` (`Create`, `Modify`, `Delete`, `Test`) and `Interfaces` (`Consumes`, `Produces`) to partition work into ordered waves:
   - **Single-worker waves (1 editing task):** `workspace: "inherit"` — worker edits the parent working copy and commits its task changes cleanly per the plan's commit step before posting done.
   - **Multi-worker concurrent waves (2+ editing tasks):** Every concurrent task in a wave MUST have strictly **disjoint `Files` sets** (`Create`, `Modify`, `Delete`, `Test`) AND **disjoint shared test resources** (ports, temp DBs, lockfiles, shared fixtures). Serialize any tasks sharing files or shared test resources into subsequent waves. `workspace: "share"` is **mandatory** so concurrent `git add`/`git commit` calls never race on `.git/index.lock`; each worker edits its own working copy and commits its task commit(s) locally before reporting done. (Read-only `verifier` / `monitor` roles still use `workspace: "inherit"`.)
   - **`.gitignore`d deps/env in `"share"` worktrees:** Because `"share"` worktrees omit `.gitignore`d local dependencies and env files (`node_modules/`, `.venv/`, `.env`) under a no-network sandbox, instruct `"share"` workers whose verification or test commands need them to symlink read-only local deps/env from the parent repo root (`ln -s <parent-repo>/<dep> .`)—never running networked installs—or serialize those tasks into single-worker `workspace: "inherit"` waves when symlinking is unsafe.

Assign each task a lowercase job-based **roster name** (`[a-z0-9-_]`, <= 24 chars; reserve `all` and `coordinator`). Group homogeneous parallel slices sharing one brief into a single sharded pool (`name` + `tasks: [...]`).

Read [`SWARM-BOARD.md`](../../references/SWARM-BOARD.md), initialize `<last-seen-seq>` to `0`, and execute the Turn 1 startup sequence (writing only `.system_generated/swarm/plan.json`—native Swarm tools own `members.json` and `board.jsonl`, with zero synthetic narrator):

1. Name the swarm via `swarm{action:"title", title:"<Plan Title>"}`.
2. Spawn Wave 1 workers in this same turn per Section 2 via `swarm{action:"add"}`, capturing `open_board` from the response. If spawning a sharded pool (`tasks: [...]`), call `swarm{action:"status"}` to enumerate actual `<name>-1..<name>-k` roster names.
3. Write initial `.system_generated/swarm/plan.json` strictly with `"goal"`, `"tasks"`, and `"threads"` (no status/phase/workstream keys).
4. Output the coordinator header and **end Turn 1** so board tools (`post_message`, `read_board`, `swarm_wait`) unlock on Turn 2:
   - **Base SHA:** `<base-sha>`
   - **Plan:** [`implementation_plan.md`](file:///<absolute-plan-path>)
   - **Wave Routing List:** compact one-line-per-wave queue (`Wave N: <roster-name> (Task X), ...`)
   - `open_board` verbatim on its own line (omit if empty)

*Completion criterion*: Preflight (`**Status:** Ready`, `git status --porcelain` empty, `git rev-parse --verify HEAD`, resolved `[PLAN_PATH]`/`[SPEC_PATH]`/`Consulted Skills & Rules`) passes, `<base-sha>` and `<last-seen-seq>` (`0`) are recorded, concurrent waves have disjoint `Files` and shared test resources, `swarm{action:"title"}` and Wave 1 `swarm{action:"add"}` have run, initial `plan.json` is written, the coordinator header with 3-slash `file:///` link and verbatim `open_board` is output, and Turn 1 ends before invoking `post_message`, `read_board`, or `swarm_wait`.

## 2. Concurrent Wave Dispatch

1. **Lean default roster**: Spawn **one worker per task** concurrently via `swarm{action:"add"}` (`name`, `brief`, `workspace: "inherit"` for single-worker waves or `workspace: "share"` for 2+ concurrent editing workers, omitting `model` to inherit unless the user asked for another; use `tasks: [...]` for homogeneous parallel slices).
2. **Opt-in large-wave roles** (add only when a wave exceeds 4 workers, the plan exceeds 8 workers, distinct domains need isolation, or the user asks):
   - **`verifier`** (`workspace: "inherit"`): Spawned and run strictly in **Section 3 after Step 3.2 lands the wave's `"share"` commits onto the parent branch** (never concurrently in Section 2 before landing, so `verifier` always inspects the integrated wave diff and verification). Brief `verifier` to audit only integrated contract correctness, spec compliance, and real regressions—suppressing speculative edge-case nits and defensive padding—and to report all findings directly to `@coordinator`.
   - **`monitor`** (`workspace: "inherit"`): Briefed to load `swarm_monitor` for stalled-worker pings; keep alive across waves unless the user asks to retire it.
   - **`channels`**: Create topic channels via `swarm{action:"channel", op:"create"}`, pass `channels: ["<area>"]` on `add`, and archive finished areas.
3. **Scoped public brief** (each fresh worker sees only its brief):
   - **EGM & task scope**: Concrete resolved `[PLAN_PATH]`, `[SPEC_PATH]` (when present), `## Consulted Skills & Rules` (instructing the worker to load applicable Tier 1 rules/skills before coding), `## Global Constraints`, and the worker's single assigned task (`Files` including `Create`/`Modify`/`Delete`/`Test`, `Interfaces`, `Steps`).
   - **Upstream handoff**: For Waves > 1, include the prior `<wave-sha>` and `git diff --stat <prev-sha>..<wave-sha>` so workers inspect concrete `Produces` interfaces on disk.
   - **`[UNVERIFIED]` & worktree rules**: If the task includes any `[UNVERIFIED]` tag, instruct the worker to verify the claim before relying on it and halt and report to `@coordinator` if falsified or unverifiable. For `"share"` workers needing `.gitignore`d deps/env, include the `ln -s <parent-repo>/<dep> .` instruction (no networked installs).
   - **Scope, guardrails & coordinator-owned state**: Edit only listed task files, run the task's planned verification, and commit task changes cleanly per the plan's commit step before posting done. **`Never call swarm{action:"add"}`** (worker sub-helpers are forbidden). Leave share-branch landing, `implementation_plan.md` checkboxes, `plan.json`, and external task-board commands to the Wave Coordinator.
   - **Return contract**: Post `@coordinator [done] <summary>` (no follow-up chatter afterward) with touched files, task commit SHA(s) (and share branch when using `"share"`), exact verification output, `Produces` confirmation, and `Screenshot: <abs-path> | <caption>` lines (`>= 2` frames under the worker's own `<appDataDir>/brain/<conversation-id>/`, per `SWARM-BOARD.md`) for visual/UI tasks only.
4. **Sync & wait**: For Waves > 1, call `swarm{action:"status"}` if sharded (`<name>-1..<name>-k`) and rewrite `plan.json` after `swarm{action:"add"}`. On Turn 2+ whenever any active worker remains running (including Wave 1), sleep with `swarm_wait{since: <last-seen-seq>, mentions_only: false}` so unaddressed worker posts cannot deadlock the coordinator; advance `<last-seen-seq>` after every `read_board`.
5. **Correction & warm recovery**: Reply to failing verification or `Produces` mismatches via `post_message{text: "@<roster-name> <exact failure output>"}` (max 2 warm retries). If replacing a looping or failed worker (capped at max 2 replacements before escalating to the user):
   - **Concurrent `"share"` wave**: Call `swarm{action:"kill", name:"<roster-name>"}` and spawn the replacement with explicit `workspace: "share"` (`swarm{action:"add", name:"<roster-name>-2", workspace:"share", brief:"..."}`); **never** pass `fork: "<roster-name>"` after killing a `"share"` worktree (which copies deleted worktree paths into history). Update `plan.json`.
   - **Single-worker `"inherit"` wave**: Run a scoped dirty-tree reset first—inspect `git status --porcelain`, revert tracked edits (`git checkout -- .`), and delete only untracked files within the failed task's declared `Create:` / `Test:` paths (halt and escalate to the user if unrelated untracked files exist rather than running `git clean`)—then `kill` and `add` `<roster-name>-2` with `workspace: "inherit"` (and `fork` only if warm context helps). Update `plan.json`.
   - **Quota exhaustion**: Follow `SWARM-BOARD.md`'s warm hot-swap (`swarm{action:"models"}` then `swarm{action:"model"}` once `waiting`).

*Completion criterion*: Every active-wave worker has posted `@coordinator [done]` with its task commit SHA(s), verified `Produces` output, and recorded `#seq`.

## 3. Wave Integration Gate

Once all active-wave workers finish:

1. **Read board**: Call `read_board{since: <last-seen-seq>}`, advance `<last-seen-seq>`, and record worker completion `#seq`s (enumerating sharded `<name>-1..<name>-k` branches from `swarm{action:"status"}`).
2. **Land shares, verify commits & enforce `Files:` boundary**:
   - For `"share"` waves, cherry-pick or fast-forward/merge each worker branch's task commit(s) (enumerating sharded `<name>-1..<name>-k` from `swarm{action:"status"}`) onto the parent branch **before** calling `swarm{action:"kill"}` (preserving individual task commits; killing permanently deletes `"share"` workspaces). If a cherry-pick conflict occurs, run `git cherry-pick --abort` and spawn `wave-integrator` (`workspace: "inherit"`, max 2 attempts) to resolve and commit cleanly before killing `"share"` workers.
   - For `"inherit"` waves, confirm a clean working tree (`git status --porcelain` empty) and that `HEAD` advanced with the worker's task commit.
   - Run `git diff --name-only <prev-sha>..<sha>` and `git diff --stat <prev-sha>..<sha>` per task: confirm every changed path lies within planned `Files:` (`Create`, `Modify`, `Delete`, `Test`) and check diff proportionality inside allowed files (flag unexpected LOC explosion, >3× test-to-prod LOC sprawl, or unrequested defensive wrappers/refactors). If out-of-scope edits or unapproved bloat appear, dispatch a revert/trim and re-commit within max 2 retries—messaging the waiting `@<worker>` on single-worker `"inherit"` waves, or spawning `wave-integrator` (`workspace: "inherit"`) on landed `"share"` waves so repairs apply to the integrated parent branch; escalate to the user if out-of-scope edits or bloat persist or are genuinely required.
3. **Post-landing `verifier` & gate**: If opt-in `verifier` is enabled, spawn/wake `verifier` (`workspace: "inherit"`) **now after Step 3.2 lands the wave's `"share"` commits** so it reviews the integrated diff and verification strictly for contract correctness, spec compliance, and real regressions, reporting all findings to `@coordinator` (never paging `@<author>` directly; route any fix through Step 3.4 before re-waking `verifier`, max 2 retries). Run the applicable project-wide checks (build, typecheck, validators, and/or test suite) to verify the combined wave integrates cleanly.
4. **Delegated repair**: On a `verifier` finding, red gate, or uncommitted files, apply a minimal, proportional repair, commit cleanly, and re-run the diff/proportionality check and gate (max 2 attempts)—messaging the waiting `@<roster-name>` via `post_message` on single-worker `"inherit"` waves, or spawning `wave-integrator` via `swarm{action:"add", workspace: "inherit"}` on landed `"share"` waves (never messaging isolated `"share"` workers post-landing)—avoiding defensive band-aids or scope expansion. Escalate to the user if still red after max 2 attempts.
5. **Record & retire**: Update external task-board state (if applicable), mark Wave N checkboxes (`- [x]`) in `implementation_plan.md` (`ArtifactMetadata: { UserFacing: true, RequestFeedback: false, Summary }`), record `<wave-sha>` from `git rev-parse HEAD` after all Wave N task commits are landed (do not create a separate wave checkpoint commit), retire finished wave workers via `swarm{action:"kill"}` (keeping any `monitor` alive), and post a gate-pass summary citing worker `#seq`s and `<wave-sha>` via `post_message` (zero `@` mentions).
6. Advance to Section 2 for Wave N+1.

*Completion criterion*: Every `"share"` branch's task commit(s) (including sharded `<name>-1..<name>-k`) are landed before any `swarm{action:"kill"}` (using `git cherry-pick --abort` + `wave-integrator` on conflicts), `git diff --name-only` and `git diff --stat` confirm task edits stayed within `Files:` and proportional in footprint, the working tree is clean, any opt-in `verifier` ran post-landing, the parent integration gate passes, Wave N tasks are checked off in `implementation_plan.md` (`RequestFeedback: false`), `<wave-sha>` is recorded from `git rev-parse HEAD`, and finished wave workers are retired.

## 4. Verification & Finalization

1. **Verify (with repair fallback)**: Run the applicable full-project checks (build, lint, validators, and/or test suite) across all combined waves. If any check fails after wave workers are killed, spawn `wave-integrator` (`workspace: "inherit"`, max 2 attempts) to repair, commit, and re-run the full suite; escalate to the user if still failing after max 2 attempts.
2. **Commit history**: Preserve per-task commits by default (`git rev-list --count <base-sha>..HEAD >= 1`, clean working tree); squash (`git reset --soft <base-sha> && git commit`) **only** when the user explicitly requests a single commit.
3. **Close swarm & write walkthrough**: Update `implementation_plan.md` to `**Status:** Completed` (`ArtifactMetadata: { UserFacing: true, RequestFeedback: false, Summary }`), post `post_message{text: "[done] <1-line summary>"}` with **zero `@` mentions** (clearing the Overview progress ring and putting any `monitor` dormant), and write `<appDataDir>/brain/<conversation-id>/walkthrough.md` (`ArtifactMetadata: { UserFacing: true, RequestFeedback: false, Summary }`) as the sole completion artifact linking [`implementation_plan.md`](file:///<absolute-plan-path>) and emitting `open_board` verbatim.

*Completion criterion*: All applicable project checks pass (with `wave-integrator` fallback capped at max 2), the working tree is clean, per-task commits since `<base-sha>` are preserved (`git rev-list --count <base-sha>..HEAD >= 1`, squashing into one commit only when the user explicitly requests a single commit), `implementation_plan.md` is marked `**Status:** Completed` (`RequestFeedback: false`), the board ends with a zero-`@` `[done]` post, and `<appDataDir>/brain/<conversation-id>/walkthrough.md` (`RequestFeedback: false`) is presented with 3-slash `file:///` links and `open_board` verbatim.
