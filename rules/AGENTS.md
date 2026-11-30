# Pre-Flight Skill Protocol

When creating, updating, or revising any implementation plan (`implementation_plan.md`, `/plan`, or architecture plans):

1. **Scan**: Match touched frameworks, languages, and workflows against available skills. Always inspect the `writing-plans` skill for task structure.
2. **Inspect**: Read relevant `SKILL.md` files before writing proposed changes or technical details.
3. **Incorporate**: Embed invariants, conventions, and patterns from inspected skills into the plan. Structure tasks per `writing-plans` (bite-sized tasks, explicit `Consumes`/`Produces` interfaces, inlined verification commands with expected outputs, and `- [ ]` checkboxes).
4. **Cite**: List consulted skills under a dedicated section in the plan.

*Completion criterion*: Every touched domain has its matching skill inspected, cited, and reflected in the plan, with task structure conforming to `writing-plans`.

# Plan Artifact Protocol

When authoring or updating plans (including `/plan`, brainstorming specs, or multi-step tasks):

1. **Location**: Write plans and brainstorming design specs strictly as brain artifacts: `<appDataDir>/brain/<conversation-id>/implementation_plan.md` for implementation plans and `<appDataDir>/brain/<conversation-id>/design_spec.md` for brainstorming specs. Keep the workspace git tree clean of plan or spec files (never write to `docs/plans/` or `docs/superpowers/`).
2. **UI Interactivity**: While drafting or while any review subagent (Goldfish review/re-audit or builder check) is pending or running, write and edit the artifact with `ArtifactMetadata` set to `UserFacing: false` and `RequestFeedback: false`. Set `UserFacing: true`, `RequestFeedback: true`, and a multi-line `Summary` **only** on the final handoff edit after all review subagents finish (or when pausing on user `ESCALATE` decisions)—never in the same turn as dispatching a review subagent. `RequestFeedback: true` renders the native **Proceed** button in the chat canvas.
3. **Handoff**: Designate implementation plan execution via `/wave-exec` (or `/serial-exec`) with the native **Proceed** button.

*Completion criterion*: Draft and in-review edits stay `UserFacing: false, RequestFeedback: false`; at handoff, the finalized brain artifact (`design_spec.md` for brainstorming specs or `implementation_plan.md` for implementation plans) exists in the brain directory with `UserFacing: true` and `RequestFeedback: true`, leaving the workspace git tree untouched.
