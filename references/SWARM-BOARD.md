# Swarm Execution & Board Reference

Single source of truth for native Swarm execution, Overview state, worker briefs, recovery, and finalization shared by [`wave-exec`](../skills/wave-exec/SKILL.md) and [`serial-exec`](../skills/serial-exec/SKILL.md).

## 1. Shared Preflight & Partial / Resume Handling

Before spawning any worker:
1. **Plan & context extraction:** Read `implementation_plan.md` (default `<appDataDir>/brain/<conversation-id>/implementation_plan.md`). Halt if `**Status:**` is `Draft` or `Awaiting decisions` (if `**Status:**` is absent on an explicitly supplied plan, confirm with the user or proceed when explicitly invoked). Resolve concrete absolute `[PLAN_PATH]` and `[SPEC_PATH]` (from `**Spec:**`), and extract `## Consulted Skills & Rules` and `## Global Constraints` **verbatim** (never abbreviate or drop bullets).
2. **Git preflight:** Verify `HEAD` exists (`git rev-parse --verify HEAD` → `<base-sha>`) and the working tree is clean (`git status --porcelain` empty); halt if dirty.
3. **Partial `[Tasks X-Y]` & resume:** Filter to requested tasks, skip already-checked `- [x]` tasks, and verify upstream `Consumes` prerequisites from earlier tasks exist on `HEAD`. If a plan omits `Consumes`/`Produces` or `Files:`, fall back conservatively to sequential `workspace: "inherit"` execution in document order.
4. **Roster naming:** Assign each task a unique lowercase job-based roster name (`[a-z0-9-_]`, `<= 24` chars, never `all` or `coordinator`). Retired names cannot be reused; name replacements `<name>-2`, `<name>-3`, and repair workers monotonically (`integrator-1`, `integrator-2`, …).
5. **Worker model resolution:** Omit `model` by default so workers inherit the coordinator's model. When the user specifies a worker model or asks for a faster/cheaper worker model, run `swarm{action:"models"}` during preflight to resolve an exact available model ID or display name (`<worker-model>`)—never guess or hardcode model names. Pass `model: "<worker-model>"` consistently on every task worker spawn (Turn 1, later waves/tasks, sharded pools, and replacements `<name>-2`). Omit `model` on `integrator-N` repair workers so conflict and failed-gate repairs escalate to the coordinator's model (unless the user explicitly pinned a model for repairs too).

## 2. Native Swarm Ownership, Turn 1 & `plan.json`

- **Tool-owned board state:** Let native `swarm`, `post_message`, `read_board`, and `swarm_wait` own `members.json` and `board.jsonl`. **Never write `view.json`** (it overrides `plan.json` and breaks live `hive.js` tracking) and never add a synthetic narrator entry.
- **Board tools unlock on Turn 2** (one turn *after* the first `swarm{action:"add"}`). Initialize `<last-seen-seq>` to `0` and advance it after every `read_board`.
- **Turn 1 startup sequence:**
  1. Name the swarm via `swarm{action:"title", title:"<Plan Title>"}`.
  2. Spawn Wave 1 / Task 1 via `swarm{action:"add"}` (pass `model: "<worker-model>"` when resolved in Section 1; otherwise omit `model`) and capture `open_board`.
  3. Write `<appDataDir>/brain/<conversation-id>/.system_generated/swarm/plan.json` with strictly `"goal"`, `"tasks"`, and `"threads"` keys (zero manual status/phase/workstream/reel keys—`hive.js` derives state from `board.jsonl`):
     ```json
     {
       "goal": { "title": "<Plan Title>", "line": "<1-line objective>" },
       "tasks": { "<roster-name>": "<short task summary>" },
       "threads": [{ "id": "wave-1", "title": "Wave 1", "goal": "<outcome>", "tasks": ["<roster-name>"] }]
     }
     ```
  4. Output the coordinator header (`Base SHA`, 3-slash `file:///` plan link, routing list including `<worker-model>` if set, and `open_board` verbatim on its own line—omitting it if empty) and **end Turn 1** so board tools unlock on Turn 2.
- **Bookkeeping cadence:** Rewrite `plan.json` only when adding new waves/workers or replacements—never on routine progress or completion. Batch `implementation_plan.md` checkbox (`- [x]`) updates at wave completion or end of queue rather than rewriting after every serial task.

## 3. Scoped Worker Brief Contract

Each fresh worker sees only its public `brief` (plus host `always_on` rules). Include:
- **Verbatim plan authority:** Concrete resolved `[PLAN_PATH]`, `[SPEC_PATH]` (when present), **verbatim** `## Consulted Skills & Rules` (instructing the worker to read them—plus any directly linked 1-hop domain references—before coding, and to halt with `@coordinator [blocked] <reason>` if a task step contradicts a repo rule unless user-confirmed), and **verbatim** `## Global Constraints`.
- **Task scope & upstream handoff:** The worker's single assigned task (`Files`, `Interfaces`, `Steps`), plus prior `<sha>` and `git diff --stat <prev-sha>..<sha>` after Wave/Task 1. If `[UNVERIFIED]` appears, instruct the worker to verify before relying on it and post `@coordinator [blocked]` if falsified/unverifiable.
- **Guardrails & return contract:** Edit within task scope, run planned verification, commit task changes cleanly before posting done, **`Never call swarm{action:"add"}`**, and leave share-branch landing, `implementation_plan.md`, and `plan.json` to `@coordinator`. Post ONE final `@coordinator [done] <summary>` (no follow-up chatter afterward, or `hive.js` flips status back to `review`) with touched files, commit SHA (and branch if `"share"`), exact verification output, and `Produces` confirmation.
  - **Principled fix or `[blocked]`:** Never quietly substitute a shortcut, workaround, or lint/type suppression (`eslint-disable`, `@ts-ignore`, `# noqa`, etc.) when the principled fix requires undeclared files or contradicts the plan—post `@coordinator [blocked] <reason>` instead.
  - **Clean repo hygiene:** Create zero unsolicited markdown/notes files in the repo and avoid narrative or workaround code comments (keep comments only where external constraints/URLs or explicit repo conventions require them).
- **Repair workers (`integrator-N`):** Always pass concrete `[PLAN_PATH]`/`[SPEC_PATH]`, verbatim `## Consulted Skills & Rules` and `## Global Constraints`, exact conflict/failure output and file scope, `Never call swarm{action:"add"}`, minimal proportional repair, commit requirement, and the `@coordinator [done]` return contract.

## 4. Board Waiting, `[blocked]`, Recovery & Git Safety

- **Waiting:** Sleep with `swarm_wait{since: <last-seen-seq>, mentions_only: false}` whenever active workers remain so unaddressed posts cannot deadlock the coordinator. Workers mention `@coordinator` only (no peer-to-peer `@` mentions).
- **`[blocked]` handling:** Never auto-retry a worker that posted `@coordinator [blocked]` (repo-rule conflict or falsified `[UNVERIFIED]` claim). In concurrent `"share"` waves, let sibling workers finish and land their independent commits cleanly before halting to escalate the blocked task to the user.
- **Warm retry & replacement (max 2 retries / max 2 replacements before escalating):**
  - On verification, commit, or `Produces` failure, reply via `post_message{text: "@<name> <exact failure>"}` for warm repair.
  - **Replacing an `"inherit"` worker (`<name>-2`):** Run a scoped dirty-tree reset first—inspect `git status --porcelain`, run **`git restore --staged --worktree .`** (unstaging and reverting tracked edits), and delete only untracked files within the failed task's declared `Create:`/`Test:` paths (halt and escalate if unrelated untracked files exist—never run `git clean`)—then `kill` and `add` `<name>-2` with `workspace: "inherit"` (preserving `model: "<worker-model>"` if set; optional `fork` if warm context helps).
  - **Replacing a `"share"` worker (`<name>-2`):** Call `swarm{action:"kill", name:"<name>"}` and spawn `<name>-2` with explicit `workspace: "share"` (preserving `model: "<worker-model>"` if set). **Never pass `fork` across a killed `"share"` worktree** (copies deleted worktree paths into history).
- **Quota recovery (warm hot-swap):** Run `swarm{action:"models"}`, wait until the worker is `waiting`, and switch it via `swarm{action:"model", name:"<name>", model:"<model>"}`—never `kill` and re-`add` on quota exhaustion. If the exhausted model was `<worker-model>`, update `<worker-model>` to the replacement model for remaining task worker spawns in this run.
- **Gate-post provenance line:** After landing each wave or task, emit `post_message{text: "gate: base=<base-sha> wave=<wave-id> landed: <roster-name>=<sha>[, <roster-name-2>=<sha2> ...]"}` (`<wave-id>` matches `plan.json` `threads[].id`, e.g., `wave-1`, for `/wave-exec`, or `serial` for `/serial-exec`). Every `<sha>` MUST be the **parent-branch landed commit SHA** (post-cherry-pick for `"share"` waves—never the worker's pre-cherry-pick `"share"` branch SHA); repeat `<roster-name>=<sha>` when a task lands multiple commits, and include wave-gate repair commits as `integrator-N=<sha>` under the same `wave=<wave-id>`. Intermediate gate posts MUST contain **zero `@` mentions** and **no `[done]` tag** (preventing `hive.js` from waking workers or prematurely marking completion); the final `[done]` post in Section 5 preserves **zero `@` mentions**.

## 5. Verification & Finalization

1. **Full-project verification:** Run the applicable full-project checks (build, lint, validators, tests). If any check fails after task workers are retired, spawn `integrator-N` (`workspace: "inherit"`, max 2 attempts) to apply a minimal repair, commit, and re-run; escalate if still failing.
2. **Commit history:** Preserve per-task commits by default; squash (`git reset --soft <base-sha> && git commit`) **only** when the user explicitly requests a single commit.
3. **Plan status, close & walkthrough:** Check off all completed tasks (`- [x]`) in `implementation_plan.md` (`UserFacing: true, RequestFeedback: false`) and update `**Status:** Completed` **only when zero `- [ ]` tasks remain** (keep `**Status:** Ready` after partial `[Tasks X-Y]` runs). Post `post_message{text: "[done] <1-line summary>"}` with **zero `@` mentions** and write `<appDataDir>/brain/<conversation-id>/walkthrough.md` (`UserFacing: true, RequestFeedback: false`) linking [`implementation_plan.md`](file:///<absolute-plan-path>) and `open_board` verbatim (if non-empty).
