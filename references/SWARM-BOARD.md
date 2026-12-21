# Swarm Board & Overview Reference

Single source of truth for driving native Swarm execution and the live Swarm Overview from [`wave-exec`](../skills/wave-exec/SKILL.md) and [`serial-exec`](../skills/serial-exec/SKILL.md).

## 1. Native Swarm Ownership & Startup Turn

- **Tool-owned board state:** Let native `swarm`, `post_message`, `read_board`, and `swarm_wait` own `members.json` and `board.jsonl` exclusively (roster membership, workspace pills, channels, read cursors, live transcripts, and the `@mention` graph). Never hand-write `members.json` or `board.jsonl`.
- **Never write `view.json`:** `view.json` overrides `plan.json` in `hive.js` and breaks live board-derived Overview tracking. Write only `.system_generated/swarm/plan.json`; never add a synthetic narrator entry to the roster.
- **Board tools arrive one turn late:** `post_message`, `read_board`, and `swarm_wait` unlock on Turn 2—one turn *after* the first `swarm{action:"add"}`.
- **Sequence cursor (`<last-seen-seq>`):** Initialize `<last-seen-seq>` to `0` before your first `read_board` or `swarm_wait`, and always advance it to the highest `seq` actually read.
- **Startup Turn 1 sequence:**
  1. Name the swarm via `swarm{action:"title", title:"<Plan Title>"}`.
  2. Spawn Wave 1 or Task 1 workers via `swarm{action:"add"}` and capture `open_board` from the response (or from `swarm{action:"status"}`).
  3. Write `<appDataDir>/brain/<conversation-id>/.system_generated/swarm/plan.json` right after `swarm{action:"add"}` (after workers exist on the roster).
  4. Emit `open_board` verbatim on its own line and **end Turn 1** so board tools appear on Turn 2. If `open_board` is empty, omit the link rather than constructing one.

## 2. `plan.json` Overview Contract

Write `<appDataDir>/brain/<conversation-id>/.system_generated/swarm/plan.json` strictly with `"goal"`, `"tasks"`, and `"threads"` keys (matching `swarm_pane`):

```json
{
  "goal": { "title": "<4-8 word plan title>", "line": "<1-line objective, <=12 words>" },
  "tasks": {
    "<roster-name>": "<few-word task summary>"
  },
  "threads": [
    {
      "id": "wave-1",
      "title": "Wave 1: Foundation",
      "goal": "<outcome delivered, <=12 words>",
      "tasks": ["<roster-name>"]
    }
  ]
}
```

- **`goal`:** `goal.title` is 4–8 words; `goal.line` is at most 12 words.
- **`tasks`:** Maps each spawned `<roster-name>` to a concise few-word summary. For sharded pools (`tasks: [...]`), call `swarm{action:"status"}` and list the enumerated `<name>-1..<name>-k` roster names.
- **`threads`:** 1–6 outcome-based groups (grouped by wave in `wave-exec` or queue group in `serial-exec`, never by agent); every worker in `tasks` sits in one thread.
- **Auto-derived status from `board.jsonl`:** `hive.js` derives live task state (`queued`, `active`, `review`, `done`, `failed`, `blocked`), blockers, and asks automatically from `board.jsonl` and `members.json`. Never add manual status, phase, workstream, or `reel` keys to `plan.json`, and never write `view.json`.
- **Rewrite cadence:** Write `plan.json` right after `swarm{action:"add"}` and rewrite it *only* when adding workers/waves, replacing/moving work, or changing goals—never on routine progress or completion updates.

## 3. Board Conventions & Recovery

- **`@name` wakeup doorbell & `mentions_only: false`:** Treat `@name` as a wakeup doorbell, never a CC—every mention wakes that agent and spends a turn. Workers report to `@coordinator` (no peer-to-peer mentions); coordinators mention only the worker(s) who act next, reserving `@all` for swarm-wide announcements. Coordinators must sleep with `swarm_wait{since: <last-seen-seq>, mentions_only: false}` whenever active workers remain so an unaddressed worker post can never deadlock the run.
- **Worker final `[done]` post rule:** Start final worker reports with `[done]` right after `@coordinator`: `@coordinator [done] <summary>` (including `verifier`, which reports findings to `@coordinator` rather than paging peers directly). Because `hive.js` transitions worker status from `board.jsonl`, workers must not send follow-up chatter after `[done]` unless reopening work, or `hive.js` can flip their state back to `review`.
- **`#seq` citations:** Cite earlier board posts by sequence number (`#4`) instead of copying or summarizing prior reports.
- **Coordinator closure:** End a completed swarm with `post_message{text:"[done] <1-line summary>"}` containing **zero `@` mentions**. This clears the Overview progress ring to complete, lands all bees, and leaves any `monitor` dormant without waking workers.
- **Visual progress reel (`Screenshot:`):** For UI or visual tasks only, instruct workers to flag milestone captures on their own line:
  `Screenshot: <abs-path-under-worker-brain-dir> | <what changed, <=10 words>`
  Save captures under the worker's own `<appDataDir>/brain/<conversation-id>/` directory using full-window shots at consistent screen, size, and theme (no crops or diffs). `hive.js` auto-collects `>= 2` `Screenshot:` frames from worker posts into the progress timeline. Skip `Screenshot:` instructions for backend, infra, data, or docs work.
- **Quota recovery (warm hot-swap):** When a member hits quota exhaustion (turn error or `[quota]` warning), inspect available models with `swarm{action:"models"}`, wait until the member is `waiting`, and switch it via `swarm{action:"model", name:"<name>", model:"<model>"}` (omit `model` to inherit the coordinator's active model). Inform the user which model ran out and what replaced it. Always hot-swap to preserve conversation history—never `kill` and re-`add` on quota exhaustion.
- **`kill` safety & replacement naming:** Keep roster names lowercase `[a-z0-9-_]`, <= 24 chars, never `all` or `coordinator`. Because `kill` is permanent and deletes `"share"` and `"branch"` workspaces, land (merge or cherry-pick) a worker's branch into the parent working copy **before** calling `swarm{action:"kill"}`. Retired names cannot be reused; spawn replacements as `<name>-2` (`-3`, ...). Never pass `fork:"<name>"` across a killed `"share"` worktree (which copies deleted worktree paths into history); pass `fork:"<name>"` only for `"inherit"` workers when warm history helps.
