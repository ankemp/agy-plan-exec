# Pre-Flight Skill Protocol

Before/during `/grill-me` or when authoring any plan (`implementation_plan.md`, `/plan`):

1. **Load Tier 1 First**: Load `brainstorming` on `/grill-me` and `writing-plans` on `/plan`. Read repo `AGENTS.md`, `.agents/rules/`, and matching skills (`.agents/skills/` first, then global skills) before nearby code.
2. **Authority (`Tier 1 > Tier 2`)**: Tier 1 rules and skills govern over Tier 2 nearby code. Reuse patterns only if Tier-1-compliant; surface conflicts as `[LEGACY DRIFT]` for fix vs. scoped exclusion.
3. **Incorporate & Cite**: Embed inspected conventions and cite consulted Tier 1 paths in `design_spec.md` and `implementation_plan.md` for Goldfish review.

*Completion criterion*: Tier 1 loaded and cited before Tier 2; conflicts marked `[LEGACY DRIFT]`.

# Plan Artifact Protocol

When authoring specs/plans (`/grill-me`, `/plan`, or multi-step tasks):

1. **Location**: Save `agy-plan-exec` specs/plans as brain artifacts: `<appDataDir>/brain/<conversation-id>/design_spec.md` and `<appDataDir>/brain/<conversation-id>/implementation_plan.md` (use `<slug>-` prefixes when splitting multiple subsystems in one conversation, unless the user or an explicit separate workflow requests a repo path), keeping the workspace git tree clean. Run `/grill-me` before `/plan` on project work (with Strategic Goldfish).
2. **UI Interactivity**: Keep `ArtifactMetadata` at `UserFacing: false, RequestFeedback: false` while drafting or while Strategic Goldfish or Plan Goldfish reviews/re-audits run. Use `UserFacing: true, RequestFeedback: false` on unsettled `Awaiting decisions` (`ESCALATE`/contradiction) halts. Set `UserFacing: true, RequestFeedback: true` with a multi-line `Summary` **only** on the final ready handoff after reviews finish—never in the same turn as dispatching a review subagent.
3. **Handoff**: Designate execution via `/wave-exec` or `/serial-exec` with **Proceed**.

*Completion criterion*: Drafts/reviews keep `RequestFeedback: false`, halts use `UserFacing: true, RequestFeedback: false`, and only the ready brain artifact uses `RequestFeedback: true`, leaving the workspace git tree untouched.
