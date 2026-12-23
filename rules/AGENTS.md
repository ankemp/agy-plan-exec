# Pre-Flight Skill Protocol

Before/during `/grill-me` (or open-ended design) and `/plan`:

1. **Load Tier 1 First**: Load `brainstorming` on `/grill-me` and `writing-plans` on `/plan`. Read repo `AGENTS.md`, `.agents/rules/`, and stack-matched skills (`.agents/skills/` first, then global skills, plus 1-hop delegated references) before nearby code.
2. **Authority (`Tier 1 > Tier 2`)**: Repo rules and skills override nearby code. Reuse existing patterns only if Tier-1-compliant; surface conflicts as `[LEGACY DRIFT]` for fix vs. scoped exclusion.

# Plan Artifact Protocol

Save `agy-plan-exec` specs and plans strictly as brain artifacts at `<appDataDir>/brain/<conversation-id>/design_spec.md` and `implementation_plan.md` (using `<slug>-` prefixes when splitting multiple subsystems in one conversation, unless the user explicitly asks for a repo path), keeping the workspace git tree clean.

- Keep `ArtifactMetadata` at `UserFacing: false, RequestFeedback: false` while drafting, patching, or awaiting Goldfish reviews/re-audits.
- Use `UserFacing: true, RequestFeedback: false` on unsettled `Awaiting decisions` halts.
- Set `UserFacing: true, RequestFeedback: true` (with a multi-line `Summary`) **only** on the final ready handoff after reviews finish.
