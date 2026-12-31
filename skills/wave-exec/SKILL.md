---
name: wave-exec
description: Execute an implementation plan in dependency waves using native Swarm workers and the live Swarm Overview.
argument-hint: "[plan] [Tasks X-Y]"
disable-model-invocation: true
---

# Wave Execution

Act as the **Wave Coordinator**: validate readiness, partition tasks into disjoint dependency waves, land `"share"` commits onto the parent branch, and run wave/final gates; delegate all code edits, per-task commits, and repairs to native Swarm workers.

Read [`SWARM-BOARD.md`](../../references/SWARM-BOARD.md) first and follow its shared Preflight, Turn 1 Startup, Scoped Brief, `[blocked]`, Recovery, and Finalization rules.

## 1. Disjoint Wave Partitioning & Turn 1 Launch

After `SWARM-BOARD.md` Section 1 preflight, partition in-scope tasks into ordered waves from their `Files` and `Interfaces`:

- **Single-worker wave (1 editing task):** `workspace: "inherit"` — worker edits the parent working copy and commits cleanly before posting done.
- **Concurrent wave (2+ editing tasks):** Every concurrent task MUST have strictly **disjoint `Files` sets** AND **disjoint shared test resources** (ports, temp DBs, lockfiles, shared fixtures). Serialize overlapping tasks into later waves. `workspace: "share"` is **mandatory** so concurrent git commits never race on `.git/index.lock`. Group homogeneous parallel slices into a sharded pool (`name` + `tasks: [...]`, calling `swarm{action:"status"}` to enumerate `<name>-1..<name>-k`).
- **Wave concurrency cap (soft 3–5 workers):** Cap each concurrent wave at **3–5 workers**. When a dependency level has `> 5` disjoint tasks, split it into sequential sub-waves (`wave-1a`, `wave-1b`, … or `wave-1`, `wave-2`), prioritizing upstream-blocking tasks first so cherry-pick integration, diff review, and quota bursts stay bounded.
- **`.gitignore`d deps/env in `"share"` worktrees:** `"share"` worktrees omit `.gitignore`d local deps (`node_modules/`, `.venv/`, `.env`). For symlink-hostile or shared-cache toolchains (e.g., pnpm/Vite/monorepo build caches where symlinks resolve to the parent repo or race on caches), **serialize into single-worker `"inherit"` waves**. Only instruct `"share"` workers to symlink read-only ignored deps (`ln -s <parent-repo>/<dep> .`, no networked installs) when safe, verifying the symlink remains gitignored and never staged/committed.

Execute `SWARM-BOARD.md` Section 2 Turn 1 startup for Wave 1 and end Turn 1.

## 2. Concurrent Wave Dispatch & Wait

For each wave:
1. Spawn wave workers concurrently via `swarm{action:"add"}` (`workspace: "inherit"` for 1-worker waves, `workspace: "share"` for 2+ concurrent editors; pass `model: "<worker-model>"` if resolved per `SWARM-BOARD.md` Section 1) using `SWARM-BOARD.md` Section 3 briefs. For Waves > 1, update `plan.json` after `swarm{action:"add"}` (enumerating sharded pools via `swarm{action:"status"}`).
2. On Turn 2+, sleep via `swarm_wait{since: <last-seen-seq>, mentions_only: false}` until all active-wave workers post `[done]` or `[blocked]`. Handle `[blocked]`, warm retries, replacements, and quota hot-swaps per `SWARM-BOARD.md` Section 4.

## 3. Wave Integration Gate

Once all active-wave workers finish:
1. **Read board:** Call `read_board{since: <last-seen-seq>}` and advance `<last-seen-seq>`.
2. **Verify & land commits BEFORE `kill`:**
   - **For `"share"` waves:** Before landing or killing, verify each worker branch has committed task changes (`git rev-list --count <prev-wave-sha>..<worker-branch> >= 1`) and confirm the worker reported a clean tree (if uncommitted edits remain, message `@<worker>` to commit first). Cherry-pick `<prev-wave-sha>..<worker-branch>` onto the parent branch (preserving individual task commits) and record each worker's resulting **parent-branch post-cherry-pick commit SHA(s)** **before** calling `swarm{action:"kill"}` (killing permanently deletes `"share"` worktrees). On a cherry-pick conflict, run `git cherry-pick --abort` and spawn `integrator-N` (`workspace: "inherit"`, passing unlanded branch names/SHAs, max 2 attempts) to resolve cleanly—keep `"share"` workers alive if escalation is needed.
   - **For `"inherit"` waves:** Confirm `git status --porcelain` is empty and `HEAD` advanced with the task commit.
   - **Scope & sanity check:** Run `git diff --name-only` and `git diff --stat` per task and inspect the diff. Enforce strict `Files:` disjointness on `"share"` waves (on `"inherit"` waves, benign directly required touches like a barrel export or lockfile may pass after inspection). Flag unrequested refactors/bloat, Tier-1/constraint violations, shortcut workarounds, lint/type suppressions, workaround comments, or unsolicited repo markdown, and dispatch a minimal fix (messaging `@<worker>` on `"inherit"`, or spawning `integrator-N` on landed `"share"` waves, max 2 retries).
3. **Wave verification:** Run applicable project checks across the landed wave. On a red gate, repair via `@<worker>` (`"inherit"`) or `integrator-N` (`"share"` landed, max 2 attempts); escalate if still red.
4. **Record & retire:** Batch-check Wave N tasks (`- [x]`) in `implementation_plan.md` (`UserFacing: true, RequestFeedback: false`), record `<wave-sha>` from `git rev-parse HEAD`, post the canonical `SWARM-BOARD.md` Section 4 gate-post line (`post_message{text: "gate: base=<base-sha> wave=<wave-id> landed: <roster-name>=<sha>, ..."}` using parent-branch landed SHAs including any `integrator-N=<sha>` wave commits, zero `@` mentions, no `[done]`), retire finished wave workers via `swarm{action:"kill"}`, and advance to Wave N+1 (or halt to escalate any `[blocked]` task from this wave).

## 4. Verification & Finalization

Execute `SWARM-BOARD.md` Section 5 (full-project checks with `integrator-N` fallback, commit preservation, conditional `**Status:** Completed`, zero-`@` `[done]` post, and `walkthrough.md`).
