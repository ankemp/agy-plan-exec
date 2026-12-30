---
name: serial-exec
description: Execute an implementation plan task-by-task using sequential native Swarm workers and the live Swarm Overview.
argument-hint: "[plan] [Tasks X-Y]"
disable-model-invocation: true
---

# Serial Execution

Act as the **Queue Coordinator**: validate readiness, order tasks sequentially, run per-task gates on the parent working copy, and run final verification; delegate all code edits, per-task commits, and repairs to sequential native Swarm workers.

Read [`SWARM-BOARD.md`](../../references/SWARM-BOARD.md) first and follow its shared Preflight, Turn 1 Startup, Scoped Brief, `[blocked]`, Recovery, and Finalization rules.

## 1. Queue Ordering & Turn 1 Launch

After `SWARM-BOARD.md` Section 1 preflight, order in-scope tasks sequentially from `Consumes`/`Produces` (or document order if omitted). Execute `SWARM-BOARD.md` Section 2 Turn 1 startup for Task 1 (`workspace: "inherit"`) and end Turn 1.

## 2. Sequential Per-Task Dispatch & Gate

For each queued task:
1. **Spawn (Tasks > 1):** Call `swarm{action:"add", name:"<roster-name>", workspace:"inherit", brief:"..."}` (passing `model: "<worker-model>"` if resolved per `SWARM-BOARD.md` Section 1) using `SWARM-BOARD.md` Section 3 briefs (default fresh worker; pass `fork: "<prev-roster-name>"` only when the task tightly builds on the prior task's warm discoveries) and update `plan.json` with the new worker.
2. **Wait & read:** Sleep with `swarm_wait{since: <last-seen-seq>, mentions_only: false}`, then call `read_board` and advance `<last-seen-seq>`. If the worker posted `[blocked]`, halt the queue and escalate to the user per `SWARM-BOARD.md` Section 4.
3. **Gate:** Confirm clean working tree (`git status --porcelain` empty), `HEAD` advanced with the worker's task commit, verification output passed, and `git diff --name-only` / `git diff --stat <prev-sha>..HEAD` plus diff inspection show no unrequested refactors/bloat, Tier-1/constraint violations, shortcut workarounds, lint/type suppressions, workaround comments, or unsolicited repo markdown (benign directly required touches like a missed barrel export or lockfile may pass after inspection). On uncommitted edits, red verification, or bloat, message `@<roster-name>` via `post_message` (max 2 retries, or scoped reset + replacement per `SWARM-BOARD.md` Section 4).
4. **Record & retire:** Record `<task-sha>` from `git rev-parse HEAD`, post the canonical `SWARM-BOARD.md` Section 4 gate-post line (`post_message{text: "gate: base=<base-sha> wave=serial landed: <roster-name>=<task-sha>"}` — repeating `<roster-name>=<sha>` if multiple commits landed, zero `@` mentions, no `[done]`), retire the worker via `swarm{action:"kill", name:"<roster-name>"}` (`fork` still works from retired history), and advance to the next task (batching `implementation_plan.md` `- [x]` checkbox updates at queue completion or user pause rather than rewriting the plan on every step).

## 3. Verification & Finalization

Execute `SWARM-BOARD.md` Section 5 (full-project checks with `integrator-N` fallback, commit preservation, batched `- [x]` checkboxes + conditional `**Status:** Completed`, zero-`@` `[done]` post, and `walkthrough.md`).
