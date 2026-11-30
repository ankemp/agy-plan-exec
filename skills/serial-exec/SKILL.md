---
name: serial-exec
description: Execute an implementation plan task-by-task using sequential native Swarm workers and the live Swarm Overview.
argument-hint: "[plan] [Tasks X-Y]"
disable-model-invocation: true
---

Act as the **Queue Coordinator** in this parent session: order the task queue, maintain `view.json` for the live Swarm Overview, and run per-task gates here; delegate all code edits, per-task commits, and fault repairs to sequential native Swarm workers.

## 1. Task Routing Queue, Swarm Init & Task 1 Launch (Turn 1)

Record the starting commit SHA (`git rev-parse HEAD` as `<base-sha>`). Read `implementation_plan.md` (in the current brain directory unless a path is supplied), order in-scope tasks sequentially from their `Consumes`/`Produces` interfaces, and assign each task a unique lowercase job-based **roster name** (`[a-z0-9-_]`, <= 24 chars, avoiding `all` and `coordinator`; e.g., `auth-schema`, `report-filter`).

Read [`SWARM-BOARD.md`](../../references/SWARM-BOARD.md) for the `view.json` contract and recovery rules. Native Swarm tools own roster and feed files; write only `view.json` (omitting `reel` and with no synthetic narrator entry). Because `post_message`, `read_board`, and `swarm_wait` unlock one turn *after* the first `add`, complete startup and Task 1 launch in Turn 1:

1. Name the swarm via `swarm{action:"title", title:"<Plan Title>"}`.
2. Spawn Task 1 via `swarm{action:"add", name:"<roster-name>", workspace:"inherit", brief:"..."}` per Section 2 and capture `open_board` from the response.
3. Write initial `view.json` with Task 1 `"active"`, Tasks 2..N `"queued"`, `phase: {label: "Task 1", index: 1, total: <N>}`, and no `reel` field.
4. Output the coordinator header (with `open_board` verbatim on its own line, omitting it if empty) and **end Turn 1** so board tools unlock on Turn 2:
   - **Base SHA:** `<base-sha>`
   - **Plan:** [`implementation_plan.md`](file://<absolute-plan-path>)
   - **Task Routing Queue:** one line per task (`Task N (<roster-name>): <Title>`)

   `<open_board>`

*Completion criterion*: `<base-sha>` is recorded, every in-scope task has a unique valid roster name ordered by `Consumes`/`Produces`, `swarm{action:"title"}` and Task 1's `swarm{action:"add"}` have run, initial `view.json` (omitting `reel`) is written, the coordinator header with verbatim `open_board` is output, and Turn 1 ends without invoking `post_message`, `read_board`, or `swarm_wait`.

## 2. Sequential Per-Task Dispatch

For the active task in the queue:

1. **Spawn one worker**: Call `swarm{action:"add", name:"<roster-name>", workspace:"inherit", brief:"..."}` (omit `model` unless the user requested another). Default to a fresh worker for clean context hygiene; pass `fork: "<prev-roster-name>"` only when the task tightly builds on the prior task's warm discoveries.
2. **Scoped public brief** (the worker's only initial context):
   - **Task scope**: Plan path, `Global Constraints`, and its single assigned task (`Files`, `Interfaces`, `Steps`).
   - **Upstream handoff**: For Tasks > 1, cite the prior `<task-sha>` and `git diff --stat <prev-sha>..<task-sha>` so the worker inspects concrete `Produces` interfaces on disk.
   - **Scope boundary & task commit**: Edit only listed task files, run the task's planned verification, and commit task changes cleanly per the plan's commit step before posting done.
   - **Coordinator-owned state**: Leave `implementation_plan.md` checkboxes (`- [x]`), `view.json`, and external task-board commands to the Queue Coordinator.
   - **Return contract**: Post `@coordinator [done] <summary>` with touched files, task commit SHA, exact verification output, `Produces` confirmation, and `Screenshot: <abs-path> | <caption>` lines for visual/UI tasks only (per `SWARM-BOARD.md`).
3. **Sync Overview & wait** (Tasks > 1): Update `view.json` (active task `"active"`, advance `phase`, `as_of_seq` to head) and sleep with `swarm_wait{since: <last-seen-seq>}`.
4. **Correction & warm recovery**: On verification or `Produces` failure, reply via `post_message{text: "@<roster-name> <exact failure output>"}` and sleep via `swarm_wait{since: <last-seen-seq>}` for warm repair (up to 2 retries). Replace a looping worker via `swarm{action:"kill", name:"<roster-name>"}` then `swarm{action:"add", name:"<roster-name>-2", workspace:"inherit"}` (pass `fork: "<roster-name>"` when warm context helps). On quota exhaustion, follow `SWARM-BOARD.md`'s warm `swarm{action:"models"}` + `swarm{action:"model"}` hot-swap on the `waiting` worker and inform the user.

*Completion criterion*: The active task's worker is launched with its scoped brief, `view.json` reflects the active task and phase, and the worker has posted `@coordinator [done]` with its task commit SHA, passing verification output, and a confirmed `Produces` interface.

## 3. Per-Task Gate & Sync

When the active task worker reports completion:

1. **Read & gate**: Call `read_board{since: <last-seen-seq>}`, record the worker's `#seq`, and verify its verification output, `Produces` contract, clean working tree (`git status --porcelain` empty), and that `HEAD` advanced with the worker's task commit. If uncommitted files remain or verification is red, message `@<roster-name>` via `post_message` to finish committing/repairing and re-verify before advancing.
2. **Record & check off**: Record `<task-sha>` from `git rev-parse HEAD` (do not create a separate task checkpoint commit), update external task-board state (if applicable), and check off the task (`- [x]`) in `implementation_plan.md` (`ArtifactMetadata`: `RequestFeedback: false`, `UserFacing: true`).
3. **Retire & sync**: Retire the completed worker via `swarm{action:"kill", name:"<roster-name>"}` (`fork` still works from retired history if Task N+1 needs it), post a gate-pass summary citing `#seq` and `<task-sha>` via `post_message` with zero `@` mentions, and sync `view.json` (task `"done"`, commit SHA / verification `note`, `refs: [{"seq": <seq>}]`, `as_of_seq` to head).
4. Advance to Section 2 for the next queued task.

*Completion criterion*: Every in-scope task is verified from `read_board` with a clean working tree (`git status --porcelain` empty) and its worker task commit recorded as `<task-sha>` from `git rev-parse HEAD`, checked off in `implementation_plan.md` (`RequestFeedback: false`), retired via `swarm{action:"kill"}`, logged with its `#seq` citation, and marked `"done"` in `view.json`.

## 4. Verification & Finalization

1. **Verify**: Run the full project build, lint, and test suite across the combined changes.
2. **Commit history**: Preserve per-task commits by default (`git rev-list --count <base-sha>..HEAD >= 1`, clean working tree); squash (`git reset --soft <base-sha> && git commit`) **only** when the user explicitly requests a single commit.
3. **Close swarm & walkthrough**: Post `post_message{text: "[done] <1-line summary>"}` with **zero `@` mentions**, update `view.json` (`as_of_seq` to final head, `phase.label: "Done"`, omitting `reel`), and present `walkthrough.md` as the sole completion artifact linking [`implementation_plan.md`](file://<absolute-plan-path>) and emitting `open_board` verbatim on its own line.

*Completion criterion*: Full build, lint, and test suite passes, the working tree is clean, per-task commits since `<base-sha>` are preserved (`git rev-list --count <base-sha>..HEAD >= 1`, squashing into one commit only when the user explicitly requests a single commit), the final `post_message` starts with `[done]` with zero `@` mentions, `view.json` has `phase.label: "Done"` at final `as_of_seq`, and `walkthrough.md` is presented with verbatim `open_board`.
