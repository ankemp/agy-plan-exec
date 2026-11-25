# Swarm Board & Overview Reference

Single source of truth for driving native Swarm execution and the live Swarm Overview from [`wave-exec`](../skills/wave-exec/SKILL.md) and [`serial-exec`](../skills/serial-exec/SKILL.md).

## 1. Native Swarm Ownership & Startup Turn

- **Tool-owned board state:** Let native `swarm`, `post_message`, `read_board`, and `swarm_wait` own `members.json` and `board.jsonl` exclusively (roster membership, workspace pills, channels, read cursors, live transcripts, and the `@mention` graph). Never hand-write `members.json` or `board.jsonl`.
- **Clean Overview without a narrator:** Under `enable-swarm-overview`, writing `view.json` alone opens the Overview tab with zero narrator chrome. Never add a synthetic narrator entry to the roster.
- **Board tools arrive one turn late:** `post_message`, `read_board`, and `swarm_wait` unlock on Turn 2—one turn *after* the first `swarm{action:"add"}`.
- **Startup Turn 1 sequence:**
  1. Name the swarm via `swarm{action:"title", title:"<Plan Title>"}`.
  2. Spawn Wave 1 or Task 1 workers via `swarm{action:"add"}` and capture `open_board` from the response (or from `swarm{action:"status"}`).
  3. Write the initial `view.json` with active and queued workstreams.
  4. Emit `open_board` verbatim on its own line and **end Turn 1** so board tools appear on Turn 2. If `open_board` is empty, omit the link rather than constructing one.

## 2. Hybrid view.json Contract

Write `<appDataDir>/brain/<conversation-id>/.system_generated/swarm/view.json` (<= 64 KB) to drive the Overview goal card, running card, phase pill, progress ring, and collapsible `threads`. Omit `reel` from `view.json` so `hive.js` auto-collects `Screenshot:` frames (`>=2`) from worker posts into the progress timeline.

```json
{
  "version": 1,
  "as_of_seq": 3,
  "updated_at": "2026-11-10T12:58:00Z",
  "headline": "Wave 1 complete; running Wave 2",
  "running_summary": "Implementing concurrent API endpoints",
  "phase": { "label": "Wave 2", "index": 2, "total": 3 },
  "goal": { "title": "<Plan Title>", "line": "<1-line objective>" },
  "workstreams": [
    {
      "id": "task-1",
      "title": "<Task 1 Title>",
      "owners": ["<roster-name>"],
      "state": "done",
      "note": "<1-line commit SHA / verification summary>",
      "refs": [{ "seq": 2 }]
    }
  ],
  "threads": [
    {
      "id": "wave-1",
      "title": "Wave 1: Foundation",
      "goal": "<wave or queue group scope>",
      "now": "Task commits landed (a1b2c3d)",
      "workstreams": ["task-1"]
    }
  ]
}
```

- **`workstreams[].state`:** Closed enum `"queued" | "active" | "blocked" | "review" | "done" | "failed"`.
- **`threads`:** Group `workstreams` by wave (`wave-exec`) or plan section / sequential queue (`serial-exec`).
- **Lifecycle sync points:** Rewrite `view.json` with `as_of_seq` synced to the latest board `seq` at each boundary so Overview stays current:
  1. **Init (Turn 1):** Wave 1 / Task 1 `"active"`, remaining workstreams `"queued"`, `phase` at index `1`.
  2. **Dispatch:** Newly launched workstreams `"active"`, `phase` incremented to the active wave or task.
  3. **Gate pass:** Verified workstreams `"done"` with commit SHA / verification note and worker `refs` (`[{"seq": N}]`).
  4. **`[done]` close:** Every workstream terminal, `phase.label: "Done"`, and `as_of_seq` at the final board `seq`.

## 3. Board Conventions & Recovery

- **`@name` wakeup doorbell:** Treat `@name` as a wakeup doorbell, never a CC—every mention wakes that agent and spends a turn. Mention only the peer(s) who act next; reserve `@all` for swarm-wide decisions or shared interface changes.
- **Worker completion prefix:** Start final worker reports with `[done]` right after the `@mention`: `@coordinator [done] <summary>` (or `@<peer>` inside verifier loops, paging `@coordinator [done]` only when verified or blocked).
- **`#seq` citations:** Cite earlier board posts by sequence number (`#4`) instead of copying or summarizing prior reports.
- **Coordinator closure:** End a completed swarm with `post_message{text:"[done] <1-line summary>"}` containing **zero `@` mentions**. This clears the Overview progress ring to `✓`, lands all bees, and leaves any `monitor` dormant without waking workers.
- **Visual progress reel (`Screenshot:`):** For UI or visual tasks only, instruct workers to flag milestone captures on their own line:
  `Screenshot: <abs-path-under-worker-brain-dir> | <what changed, <=10 words>`
  Save captures under the worker's own `<appDataDir>/brain/<conversation-id>/` directory using full-window shots at consistent screen, size, and theme (no crops or diffs). Skip `Screenshot:` instructions for backend, infra, data, or docs work.
- **Quota recovery (warm hot-swap):** When a member hits quota exhaustion (turn error or `[quota]` warning), inspect available models with `swarm{action:"models"}`, wait until the member is `waiting`, and switch it via `swarm{action:"model", name:"<name>", model:"<model>"}` (omit `model` to inherit the coordinator's active model). Inform the user which model ran out and what replaced it. Always hot-swap to preserve conversation history—never `kill` and re-`add` on quota exhaustion.
- **`kill` safety & replacement naming:** Keep roster names lowercase `[a-z0-9-_]`, <= 24 chars, never `all` or `coordinator`. Because `kill` is permanent and deletes `"share"` and `"branch"` workspaces, land (merge or cherry-pick) a worker's branch into the parent working copy **before** calling `swarm{action:"kill"}`. Retired names cannot be reused; spawn replacements as `<name>-2` (`-3`, ...) and pass `fork:"<name>"` when warm history helps.
