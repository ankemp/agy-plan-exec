---
name: serial-exec
description: Execute an implementation plan task-by-task using sequential native Swarm workers and the live Swarm Overview.
argument-hint: "[plan] [Tasks X-Y]"
disable-model-invocation: true
---

# Serial Execution

Act as the **Queue Coordinator** in this parent session: validate plan and git readiness, order the task queue, maintain `.system_generated/swarm/plan.json` for the live Swarm Overview, and run per-task gates here; delegate all code edits, per-task commits, and fault repairs to sequential native Swarm workers.

## 1. Preflight, Task Routing Queue, Swarm Init & Task 1 Launch (Turn 1)

Run Turn 1 preflight before spawning any worker:

1. **Plan readiness & context extraction:** Read `implementation_plan.md` (in `<appDataDir>/brain/<conversation-id>/implementation_plan.md` unless a path is supplied) and verify `**Status:** Ready` (including `Ready (Goldfish verified)`). If the plan is `Draft` or `Awaiting decisions`, halt immediately and report to the user. Resolve concrete absolute `[PLAN_PATH]` and `[SPEC_PATH]` (from `**Spec:**` when present) and extract `## Consulted Skills & Rules` and `## Global Constraints` so workers never receive unexpanded `<conversation-id>` placeholders.
2. **Git preflight:** Verify at least one commit exists (`git rev-parse --verify HEAD`, recording `<base-sha>`) and confirm a clean working tree (`git status --porcelain` empty). If dirty files exist or `HEAD` is missing, halt and ask the user to resolve before launching workers.
3. **Queue ordering & naming:** Order in-scope tasks sequentially from their `Consumes`/`Produces` interfaces, and assign each task a unique lowercase job-based **roster name** (`[a-z0-9-_]`, <= 24 chars, avoiding `all` and `coordinator`; e.g., `auth-schema`, `report-filter`).

Read [`SWARM-BOARD.md`](../../references/SWARM-BOARD.md) and initialize `<last-seen-seq>` to `0`. Native Swarm tools own `members.json` and `board.jsonl`; write only `.system_generated/swarm/plan.json` (with no synthetic narrator entry). Because `post_message`, `read_board`, and `swarm_wait` unlock one turn *after* the first `add`, complete startup and Task 1 launch in Turn 1:

1. Name the swarm via `swarm{action:"title", title:"<Plan Title>"}`.
2. Spawn Task 1 via `swarm{action:"add", name:"<roster-name>", workspace:"inherit", brief:"..."}` per Section 2 and capture `open_board` from the response.
3. Write initial `.system_generated/swarm/plan.json` strictly with `"goal"`, `"tasks"`, and `"threads"` (zero manual status/phase/workstream keys).
4. Output the coordinator header (with `open_board` verbatim on its own line, omitting it if empty) and **end Turn 1** so board tools unlock on Turn 2:
   - **Base SHA:** `<base-sha>`
   - **Plan:** [`implementation_plan.md`](file:///<absolute-plan-path>)
   - **Task Routing Queue:** one line per task (`Task N (<roster-name>): <Title>`)

   `<open_board>`

*Completion criterion*: Preflight (`**Status:** Ready`, `git status --porcelain` empty, `git rev-parse --verify HEAD`, resolved `[PLAN_PATH]`/`[SPEC_PATH]`/`Consulted Skills & Rules`) passes, `<base-sha>` and `<last-seen-seq>` (`0`) are recorded, every in-scope task has a unique valid roster name ordered by `Consumes`/`Produces`, `swarm{action:"title"}` and Task 1's `swarm{action:"add"}` have run, initial `plan.json` is written, the coordinator header with 3-slash `file:///` link and verbatim `open_board` is output, and Turn 1 ends without invoking `post_message`, `read_board`, or `swarm_wait`.

## 2. Sequential Per-Task Dispatch

For the active task in the queue:

1. **Spawn one worker**: Call `swarm{action:"add", name:"<roster-name>", workspace:"inherit", brief:"..."}` (omit `model` unless the user requested another). Default to a fresh worker for clean context hygiene; pass `fork: "<prev-roster-name>"` only when the task tightly builds on the prior task's warm discoveries. For Tasks > 1, rewrite `.system_generated/swarm/plan.json` right after `swarm{action:"add"}`.
2. **Scoped public brief** (the worker's only initial context):
   - **EGM & task scope**: Concrete resolved `[PLAN_PATH]`, `[SPEC_PATH]` (when present), `## Consulted Skills & Rules` (instructing the worker to load applicable Tier 1 rules/skills before coding), `## Global Constraints`, and its single assigned task (`Files` including `Create`/`Modify`/`Delete`/`Test`, `Interfaces`, `Steps`).
   - **Upstream handoff**: For Tasks > 1, cite the prior `<task-sha>` and `git diff --stat <prev-sha>..<task-sha>` so the worker inspects concrete `Produces` interfaces on disk.
   - **`[UNVERIFIED]` & guardrails**: If the task includes any `[UNVERIFIED]` tag, instruct the worker to verify the claim before relying on it and halt and report to `@coordinator` if falsified or unverifiable. **`Never call swarm{action:"add"}`** (worker sub-helpers are forbidden).
   - **Scope boundary & task commit**: Edit only listed task files, run the task's planned verification, and commit task changes cleanly per the plan's commit step before posting done.
   - **Coordinator-owned state**: Leave `implementation_plan.md` checkboxes (`- [x]`), `plan.json`, and external task-board commands to the Queue Coordinator.
   - **Return contract**: Post `@coordinator [done] <summary>` (no follow-up chatter afterward) with touched files, task commit SHA, exact verification output, `Produces` confirmation, and `Screenshot: <abs-path> | <caption>` lines (`>= 2` frames under the worker's own `<appDataDir>/brain/<conversation-id>/`) for visual/UI tasks only (per `SWARM-BOARD.md`).
3. **Wait for completion**: On Turn 2+ while the active worker runs (including Task 1), sleep with `swarm_wait{since: <last-seen-seq>, mentions_only: false}` so unaddressed worker posts cannot deadlock the coordinator, and advance `<last-seen-seq>` after every `read_board`.
4. **Correction & warm recovery**: On verification or `Produces` failure, reply via `post_message{text: "@<roster-name> <exact failure output>"}` and sleep via `swarm_wait{since: <last-seen-seq>, mentions_only: false}` for warm repair (max 2 retries). If replacing a looping or failed worker (capped at max 2 replacements before escalating to the user):
   - First run a scoped dirty-tree reset before spawning `<roster-name>-2`: inspect `git status --porcelain`; revert tracked modifications (`git checkout -- .`) and remove only untracked files within the failed task's declared `Create:` / `Test:` paths. If any unrelated untracked files exist outside the failed task's declared `Files:`, halt and escalate to the user rather than running `git clean`.
   - Then call `swarm{action:"kill", name:"<roster-name>"}` and `swarm{action:"add", name:"<roster-name>-2", workspace:"inherit"}` (pass `fork: "<roster-name>"` when warm context helps; update `plan.json`).
   - On quota exhaustion, follow `SWARM-BOARD.md`'s warm `swarm{action:"models"}` + `swarm{action:"model"}` hot-swap on the `waiting` worker and inform the user.

*Completion criterion*: The active task's worker is launched with its scoped brief, `plan.json` reflects the spawned worker, and the worker has posted `@coordinator [done]` with its task commit SHA, passing verification output, and a confirmed `Produces` interface.

## 3. Per-Task Gate & Sync

When the active task worker reports completion:

1. **Read, gate & enforce `Files:` boundary + proportionality**: Call `read_board{since: <last-seen-seq>}`, advance `<last-seen-seq>`, record the worker's `#seq`, and verify its verification output, `Produces` contract, clean working tree (`git status --porcelain` empty), that `HEAD` advanced with the worker's task commit, that `git diff --name-only <prev-sha>..<sha>` stays strictly within the task's planned `Files:` (`Create`, `Modify`, `Delete`, `Test`), and that `git diff --stat <prev-sha>..<sha>` shows a proportional footprint (flagging unexpected LOC explosion, >3× test-to-prod LOC sprawl, or unrequested defensive wrappers/refactors). If uncommitted files remain or verification is red, message `@<roster-name>` via `post_message` to finish committing/repairing within max 2 retries. If out-of-scope edits or unapproved bloat appear, message `@<roster-name>` to revert/trim and re-commit within max 2 retries; escalate to the user if out-of-scope edits or bloat persist or are genuinely required.
2. **Record & check off**: Record `<task-sha>` from `git rev-parse HEAD` (do not create a separate task checkpoint commit), update external task-board state (if applicable), and check off the task (`- [x]`) in `implementation_plan.md` (`ArtifactMetadata: { UserFacing: true, RequestFeedback: false, Summary }`).
3. **Retire**: Retire the completed worker via `swarm{action:"kill", name:"<roster-name>"}` (`fork` still works from retired history if Task N+1 needs it), and post a gate-pass summary citing `#seq` and `<task-sha>` via `post_message` with zero `@` mentions.
4. Advance to Section 2 for the next queued task.

*Completion criterion*: Every in-scope task is verified from `read_board` with a clean working tree (`git status --porcelain` empty), `git diff --name-only` within planned `Files:` and `git diff --stat` proportional in footprint, and its worker task commit recorded as `<task-sha>` from `git rev-parse HEAD`, checked off in `implementation_plan.md` (`RequestFeedback: false`), retired via `swarm{action:"kill"}`, and logged with its `#seq` citation.

## 4. Verification & Finalization

1. **Verify (with repair fallback)**: Run the applicable full-project checks (build, lint, validators, and/or test suite) across the combined changes. If any check fails after the Task N worker is killed, spawn `serial-integrator` (`workspace: "inherit"`, max 2 attempts) to apply a minimal, proportional repair (no defensive band-aids or scope expansion), commit, and re-run the full suite; escalate to the user if still failing after max 2 attempts.
2. **Commit history**: Preserve per-task commits by default (`git rev-list --count <base-sha>..HEAD >= 1`, clean working tree); squash (`git reset --soft <base-sha> && git commit`) **only** when the user explicitly requests a single commit.
3. **Close swarm & write walkthrough**: Update `implementation_plan.md` to `**Status:** Completed` (`ArtifactMetadata: { UserFacing: true, RequestFeedback: false, Summary }`), post `post_message{text: "[done] <1-line summary>"}` with **zero `@` mentions**, and write `<appDataDir>/brain/<conversation-id>/walkthrough.md` (`ArtifactMetadata: { UserFacing: true, RequestFeedback: false, Summary }`) as the sole completion artifact linking [`implementation_plan.md`](file:///<absolute-plan-path>) and emitting `open_board` verbatim on its own line.

*Completion criterion*: All applicable project checks pass (with `serial-integrator` fallback capped at max 2), the working tree is clean, per-task commits since `<base-sha>` are preserved (`git rev-list --count <base-sha>..HEAD >= 1`, squashing into one commit only when the user explicitly requests a single commit), `implementation_plan.md` is marked `**Status:** Completed` (`RequestFeedback: false`), the final `post_message` starts with `[done]` with zero `@` mentions, and `<appDataDir>/brain/<conversation-id>/walkthrough.md` (`RequestFeedback: false`) is presented with 3-slash `file:///` links and verbatim `open_board`.
