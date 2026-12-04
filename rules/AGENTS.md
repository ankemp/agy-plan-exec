# Pre-Flight Skill Protocol

When researching before `/grill-me`, running `/grill-me`, or creating, updating, or revising any implementation plan (`implementation_plan.md`, `/plan`, or architecture plans):

1. **Scan & Load Tier 1 First**: Read repo `AGENTS.md`, `.agents/rules/`, and matching domain skills (`.agents/skills/` first, then global skills) before inspecting nearby implementation files as precedent. Inspect `brainstorming` for `/grill-me` and design exploration, and `writing-plans` for `/plan`.
2. **Authority Hierarchy (`Tier 1 > Tier 2`)**: Treat repo rules and skills (Tier 1) as the target standard over existing nearby code (Tier 2). Reuse existing helpers and patterns only when they conform to Tier 1; surface any Tier 1-vs-Tier 2 conflict in nearby code as `[LEGACY DRIFT]` for a fix-as-you-go vs. scoped-exclusion decision.
3. **Incorporate & Cite**: Embed inspected invariants, conventions, and patterns into specs and plans (structuring plan tasks per `writing-plans`: bite-sized tasks, explicit `Consumes`/`Produces` interfaces, inlined verification commands with expected outputs, and `- [ ]` checkboxes). List consulted rule and skill paths in `design_spec.md` and `implementation_plan.md` so Goldfish subagents audit against the same standards.

*Completion criterion*: Every touched domain has Tier 1 rules and matching skills loaded before Tier 2 code precedent, cited in `design_spec.md` or `implementation_plan.md`, and reflected in the artifact, with all nearby Tier 1-vs-Tier 2 conflicts surfaced as `[LEGACY DRIFT]` and plan tasks conforming to `writing-plans`.

# Plan Artifact Protocol

When authoring or updating specs or plans (including `/grill-me`, brainstorming specs, `/plan`, or multi-step tasks):

1. **Location**: Write design specs and implementation plans strictly as brain artifacts: `<appDataDir>/brain/<conversation-id>/design_spec.md` for `/grill-me` and brainstorming specs, and `<appDataDir>/brain/<conversation-id>/implementation_plan.md` for implementation plans. Keep the workspace git tree clean of plan or spec files (never write to `docs/plans/` or `docs/superpowers/`). Use `/grill-me` before `/plan` to crystallize `design_spec.md`, running Strategic Goldfish on project-sized specs.
2. **UI Interactivity**: While drafting or while any review subagent (Strategic Goldfish, Goldfish plan review/re-audit) is pending or running, write and edit the artifact with `ArtifactMetadata` set to `UserFacing: false` and `RequestFeedback: false`. Set `UserFacing: true`, `RequestFeedback: true`, and a multi-line `Summary` **only** on the final handoff edit after all review subagents finish (or when pausing on user `ESCALATE` decisions)—never in the same turn as dispatching a review subagent. `RequestFeedback: true` renders the native **Proceed** button in the chat canvas.
3. **Handoff**: Designate implementation plan execution via `/wave-exec` (or `/serial-exec`) with the native **Proceed** button.

*Completion criterion*: Draft and in-review edits stay `UserFacing: false, RequestFeedback: false`; at handoff, the finalized brain artifact (`design_spec.md` for `/grill-me` or brainstorming specs, `implementation_plan.md` for implementation plans) exists in the brain directory with `UserFacing: true` and `RequestFeedback: true`, leaving the workspace git tree untouched.
