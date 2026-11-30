---
name: wave-exec
description: Execute an implementation plan in dependency waves using native Swarm workers and the live Swarm Overview.
argument-hint: "[plan] [Tasks X-Y]"
disable-model-invocation: true
---

Act as the **Wave Coordinator** in this parent session: route waves, drive native Swarm workers and the live Swarm Overview, run integration gates, and land share branches here; delegate all code edits, per-task commits, and fault repairs to workers.

## 1. Wave Routing, Swarm Init & Wave 1 Launch (Turn 1)

Record the starting commit SHA (`git rev-parse HEAD` as `<base-sha>`). Read `implementation_plan.md` (in the current brain directory unless a path is supplied) and inspect each in-scope task's `Files` (`Create`, `Modify`, `Delete`, `Test`) and `Interfaces` (`Consumes`, `Produces`) to partition the work into ordered waves:

- **Single-worker waves (1 editing task, e.g., foundation or finalization):** `workspace: "inherit"` — worker edits the parent working copy and commits its task changes cleanly per the plan's commit step before posting done.
- **Multi-worker concurrent waves (2+ editing tasks, disjoint or shared files):** Tasks whose `Consumes` and runtime/test dependencies are satisfied by earlier waves. `workspace: "share"` is **mandatory** so concurrent `git add`/`git commit` calls never race on `.git/index.lock`; each worker edits its own working copy and commits its task commit(s) locally before reporting done. (Read-only `verifier` / `monitor` roles still use `workspace: "inherit"`.)

Assign each task a lowercase job-based **roster name** (`[a-z0-9-_]`, <= 24 chars; reserve `all` and `coordinator`). Group homogeneous parallel slices sharing one brief into a single sharded pool (`name` + `tasks: [...]`).

Read [`SWARM-BOARD.md`](../../references/SWARM-BOARD.md) and execute the Turn 1 startup sequence (writing only `view.json`—native Swarm tools own all roster and feed state, with zero synthetic narrator):

1. Name the swarm via `swarm{action:"title", title:"<Plan Title>"}`.
2. Spawn Wave 1 workers in this same turn per Section 2 via `swarm{action:"add"}`, capturing `open_board` from the response.
3. Write initial `view.json` (Wave 1 workstreams `"active"`, Waves 2..W `"queued"`, `phase: {label: "Wave 1", index: 1, total: <W>}`, omitting `reel`).
4. Output the coordinator header and **end Turn 1** so board tools (`post_message`, `read_board`, `swarm_wait`) unlock on Turn 2:
   - **Base SHA:** `<base-sha>`
   - **Plan:** [`implementation_plan.md`](file://<absolute-plan-path>)
   - **Wave Routing List:** compact one-line-per-wave queue (`Wave N: <roster-name> (Task X), ...`)
   - `open_board` verbatim on its own line (omit if empty)

*Completion criterion*: `<base-sha>` is recorded, every in-scope task has a valid roster name and numbered wave with all `Consumes` in earlier waves, `swarm{action:"title"}` and Wave 1 `swarm{action:"add"}` have run, initial `view.json` (omitting `reel`) is written, the coordinator header with verbatim `open_board` is output, and Turn 1 ends before invoking `post_message`, `read_board`, or `swarm_wait`.

## 2. Concurrent Wave Dispatch

1. **Lean default roster**: Spawn **one worker per task** concurrently via `swarm{action:"add"}` (`name`, `brief`, `workspace: "inherit"` for single-worker waves or `workspace: "share"` for 2+ concurrent editing workers, omitting `model` to inherit unless the user asked for another; use `tasks: [...]` for homogeneous parallel slices).
2. **Opt-in large-wave roles** (add only when a wave exceeds 4 workers, the plan exceeds 8 workers, distinct domains need isolation, or the user asks):
   - **`verifier`** (`workspace: "inherit"`): Reviews diffs and tests, iterating directly with authors via `@<author>` (`author <-> verifier`) and paging `@coordinator [done]` only when verified or blocked.
   - **`monitor`**: Briefed to load the `swarm_monitor` skill; keep alive across waves unless the user asks to retire it.
   - **`channels`**: Create topic channels via `swarm{action:"channel", op:"create"}`, pass `channels: ["<area>"]` on `add`, and archive finished areas.
3. **Scoped public brief** (each fresh worker sees only its brief):
   - **Task scope**: Plan path, `Global Constraints`, and the worker's single assigned task (`Files`, `Interfaces`, `Steps`).
   - **Upstream handoff**: For Waves > 1, include the prior `<wave-sha>` and `git diff --stat <prev-sha>..<wave-sha>` so workers inspect concrete `Produces` interfaces on disk.
   - **Scope & coordinator-owned state**: Edit only listed task files, run the task's planned verification, and commit task changes cleanly per the plan's commit step before posting done. Leave share-branch landing, `implementation_plan.md` checkboxes, `view.json`, and external task-board commands to the Wave Coordinator.
   - **Return contract**: Post `@coordinator [done] <summary>` (or `@verifier` in verifier loops) with touched files, task commit SHA(s) (and share branch when using `"share"`), exact verification output, `Produces` confirmation, and `Screenshot: <abs-path> | <caption>` lines (per `SWARM-BOARD.md`) for visual/UI tasks only.
4. **Sync & wait (Waves > 1)**: After `swarm{action:"add"}`, update `view.json` (active wave workstreams `"active"`, advance `phase`, `as_of_seq` to head) and sleep with `swarm_wait{since: <last-seen-seq>}`.
5. **Correction & warm recovery**: Reply to failing verification or `Produces` mismatches via `post_message{text: "@<roster-name> <exact failure output>"}` (up to 2 warm retries). Replace a looping worker via `swarm{action:"kill"}` + `swarm{action:"add", name: "<roster-name>-2"}` (pass `fork: "<roster-name>"` only when warm history helps). On quota exhaustion (`[quota]` warning or error), follow `SWARM-BOARD.md`'s warm hot-swap (`swarm{action:"models"}` then `swarm{action:"model"}` once `waiting`), preserving history instead of killing.

*Completion criterion*: Every active-wave worker has posted a passing `@coordinator [done]` report (or cleared `@verifier`) with its task commit SHA(s), verified `Produces` output, and recorded `#seq`.

## 3. Wave Integration Gate

Once all active-wave workers finish:

1. **Read board**: Call `read_board{since: <last-seen-seq>}` and record worker completion `#seq`s.
2. **Land shares & verify commits**: Cherry-pick or fast-forward/merge each `workspace: "share"` branch's task commit(s) onto the parent branch **before** calling `swarm{action:"kill"}` (preserving individual task commits; killing permanently deletes `"share"` workspaces). For `"inherit"` waves, confirm a clean working tree (`git status --porcelain` empty) and that `HEAD` advanced with the worker's task commit.
3. **Gate**: Run the project-wide build, typecheck, and test suite to verify the combined wave integrates cleanly.
4. **Delegated repair**: On a red gate or uncommitted files, message the responsible waiting `@<roster-name>` via `post_message`, or spawn `wave-integrator` via `swarm{action:"add", workspace: "inherit"}` (pass `fork: "<failing-worker>"` when warm context speeds diagnosis) to resolve cross-task issues, commit the repair cleanly, and re-run the gate.
5. **Record, retire & sync**: Update external task-board state (if applicable), mark Wave N checkboxes (`- [x]`) in `implementation_plan.md` (`ArtifactMetadata`: `RequestFeedback: false`, `UserFacing: true`), record `<wave-sha>` from `git rev-parse HEAD` after all Wave N task commits are landed (do not create a separate wave checkpoint commit), retire finished wave workers via `swarm{action:"kill"}` (keeping any `monitor` alive), post a gate-pass summary citing worker `#seq`s and `<wave-sha>` via `post_message` (zero `@` mentions), and sync `view.json` (Wave N workstreams `"done"`, commit SHA / verification `note`, `refs`, `as_of_seq` to head).
6. Advance to Section 2 for Wave N+1.

*Completion criterion*: Every `"share"` branch's task commit(s) are landed before any `swarm{action:"kill"}`, the working tree is clean (`git status --porcelain` empty), every wave passes the parent integration gate, all in-scope tasks are checked off in `implementation_plan.md` with `RequestFeedback: false`, `<wave-sha>` is recorded from `git rev-parse HEAD` after all Wave N task commits land, finished wave workers are retired, and `view.json` marks completed wave workstreams `"done"`.

## 4. Verification & Finalization

1. **Verify**: Run the full project build, lint, and test suite across all combined waves.
2. **Commit history**: Preserve per-task commits by default (`git rev-list --count <base-sha>..HEAD >= 1`, clean working tree); squash (`git reset --soft <base-sha> && git commit`) **only** when the user explicitly requests a single commit.
3. **Close swarm & present walkthrough**: Post `post_message{text: "[done] <1-line summary>"}` with **zero `@` mentions** (clearing the Overview progress ring and putting any `monitor` dormant), update `view.json` (`as_of_seq` to head, `phase.label: "Done"`, omitting `reel`), and present `walkthrough.md` as the sole completion artifact linking [`implementation_plan.md`](file://<absolute-plan-path>) and emitting `open_board` verbatim.

*Completion criterion*: Full build, lint, and test suite passes, the working tree is clean, per-task commits since `<base-sha>` are preserved (`git rev-list --count <base-sha>..HEAD >= 1`, squashing into one commit only when the user explicitly requests a single commit), the board ends with a zero-`@` `[done]` post, `view.json` has `phase.label: "Done"`, and `walkthrough.md` is presented with `open_board` verbatim.
