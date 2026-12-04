# Strategic Goldfish Review Reference

Single source of truth for fresh-context pre-plan strategic verification used by `brainstorming` before handing off to `/plan`.

The brainstorming session (**Elephant**) holds the full discovery and `/grill-me` conversation that shaped `design_spec.md`. Before planning locks in an approach, isolated custom Goldfish subagents (**Strategic Goldfish**) audit the written spec with zero chat history and mechanically enforced tool/rule boundaries so Tier 1 rule violations, non-compliant reuse, material spec gaps, and false compromises surface while changes are cheap.

## 1. When Strategic Goldfish Runs

`brainstorming` runs Strategic Goldfish on **project-sized** `design_spec.md` specs (multi-component work, architectural choices, new interfaces, or cross-cutting refactors) while the draft artifact sits in `**Status:** Draft (strategic review pending)` with `ArtifactMetadata` set to `UserFacing: false, RequestFeedback: false`.

**Small changes** (single-file tweaks, narrow bug fixes, or straightforward edits whose scope and approach are already settled) skip Strategic Goldfish, write the short `design_spec.md` (`**Status:** Ready`, `UserFacing: true, RequestFeedback: true`), and wait for user approval.

*Completion criterion:* Scope is classified as either a small change (writing Ready `design_spec.md` for user approval) or a project-sized `design_spec.md` in `Draft (strategic review pending)` with `UserFacing: false, RequestFeedback: false` queued for Strategic Goldfish dispatch.

## 2. Dual Strategic Goldfish Dispatch

Resolve these inputs before dispatching:

- `[SPEC_PATH]`: Absolute path to the current `design_spec.md` artifact (e.g., `<appDataDir>/brain/<conversation-id>/design_spec.md`).
- `[AUTHORITATIVE_PATHS]`: Paths listed under `## Authoritative Skills & Rules` in `design_spec.md`, automatically merged with repo `AGENTS.md` and `.agents/rules/*.md` when present on disk (or `"none listed"` if none exist).

Dispatch via `invoke_subagent` using exact bare `TypeName`s (never `<plugin>:<name>`), passing zero conversational history and zero author justification while keeping `ArtifactMetadata` at `UserFacing: false, RequestFeedback: false`. Wait via **reactive wakeup**—end your turn or continue independent work rather than polling in a loop.

- **Lens 1 — [strategic-zoom-out-goldfish.md](../agents/strategic-zoom-out-goldfish.md)** (`TypeName="strategic-zoom-out-goldfish"`, always dispatched on project-sized specs):
  - **Brief payload:** `[SPEC_PATH]` and `[AUTHORITATIVE_PATHS]`.
  - **Scope:** Audits problem altitude, YAGNI, `Tier 1 > Tier 2` compliance, Tier-1-compliant reuse, `[LEGACY DRIFT]` scope, `Pre-Review Exclusions` vs. mandatory Tier 1 rules (only user-confirmed `[ACK: user — <reason>]` bypasses), and material spec gaps; returns `## Checked` + `## Findings` (`LGTM` or `[Blocker]`/`[Major]`) via `send_message`.
- **Lens 2 — [inventive-catalyst-goldfish.md](../agents/inventive-catalyst-goldfish.md)** (`TypeName="inventive-catalyst-goldfish"`, **conditional dispatch**):
  - **Gate:** Dispatch in parallel with Lens 1 **only when** `design_spec.md` records an explicit technical trade-off or bottleneck in `Approaches / Alternatives Weighed` or `Constraints` (improving X degrades Y). When `design_spec.md` accepts no trade-off tension or bottleneck, skip Lens 2 and record `skipped — no trade-off tension` in your internal review log.
  - **Brief payload:** `[SPEC_PATH]` only (doc-only persona; pass no `[AUTHORITATIVE_PATHS]` or repo file hints).
  - **Scope:** Quotes the primary trade-off (`Step 0`), exits early if balanced, or proposes `<= 2` `[Major]` TRIZ alternatives with mandatory **Secondary Liabilities** via `send_message`.

### Fail-Closed Reviewer Status

- If a dispatched subagent fails, times out, or returns an empty report, retry that lens once.
- If the retry fails, record that lens as `not run` and report it explicitly in chat (`Reviewer Status: <lens>: not run`)—never treat `not run` as `LGTM`.
- If `invoke_subagent` is unavailable in the current environment, record dispatched lenses as `not run` and state explicitly that same-context review is not a Goldfish review.

*Completion criterion:* `strategic-zoom-out-goldfish` and `inventive-catalyst-goldfish` (when triggered by an `Approaches / Alternatives Weighed` or `Constraints` trade-off/bottleneck, otherwise `skipped — no trade-off tension`) have each settled via reactive wakeup as `completed` or explicit `not run` while `ArtifactMetadata` remains `UserFacing: false, RequestFeedback: false`.

## 3. Triage & One-Round Question Budget

In the Elephant session, sort every Lens 1 and Lens 2 finding into one of three piles:

- **Answered already:** Settled by the conversation, Tier 1 rules/skills, or verified codebase reality → patch `design_spec.md` inline via `edit_file` or `write_file` keeping `ArtifactMetadata` set to `UserFacing: false, RequestFeedback: false`.
- **Declined:** Non-material or ruled out by verified spec/Tier-1 bounds, or an `inventive-catalyst-goldfish` proposal whose **Secondary Liabilities** outweigh its gains → decline with a concrete rationale and disclose any dismissed `[Blocker]` or `[Major]` finding in the final handoff summary.
- **Theirs:** Only the user can settle it—a material spec gap that changes the plan, a `[LEGACY DRIFT]` scope call (Boy-Scout refactor vs. explicit `Pre-Review Exclusions`), a proposed Tier-1 exclusion or accepted risk needing explicit user confirmation, or a compelling `inventive-catalyst-goldfish` pivot → bring these once to the user in a single message, ranked most important first (**max 1 round of questions**).

### User-Confirmed `[ACK: user — <reason>]` Provenance & Pivot Re-Audit

- **User-confirmed `[ACK: user — <reason>]` tags:** Only after the user explicitly confirms an exclusion, assumption, or risk in chat, record it inline in `Pre-Review Exclusions` or `Legacy Drift Decisions` as `[ACK: user — <reason>]`. Never author `[ACK: user — ...]` unilaterally before a user turn.
- **Optional single pivot re-audit:** If the user's answer in the `"Theirs"` round materially pivots the architecture (rewriting `Approaches / Alternatives Weighed` or changing cross-cutting interfaces), dispatch **one** re-audit of `strategic-zoom-out-goldfish` (`TypeName="strategic-zoom-out-goldfish"`) on the updated `design_spec.md` while keeping `UserFacing: false, RequestFeedback: false` and waiting via reactive wakeup.

### Final Handoff & Transparent Disclosure

Only after all dispatched lenses (and any single pivot re-audit) have settled and any single user question round completes, patch `design_spec.md` with the user's answers and update the `**Status:**` header line via `edit_file` with `ArtifactMetadata` set to `UserFacing: true, RequestFeedback: true` and a multi-line `Summary`:

- Set `**Status:** Ready` when all dispatched lenses completed.
- Set `**Status:** Ready (strategic review incomplete — <lens> not run)` when any dispatched lens ended `not run`, and surface the explicit `Reviewer Status: <lens>: not run` caveat in chat above the approval request so the user can approve with eyes open or retry without deadlocking.
- **Transparent handoff disclosure:** In chat alongside the handoff, summarize your calls and **explicitly disclose every dismissed (`Declined` or `Answered already`) `[Blocker]` or `[Major]` finding** with its 1-line rationale so critical findings are never silently buried.

*Completion criterion:* Every finding is triaged into `Answered already`, `Declined`, or `Theirs`; user-approved exclusions/risks carry `[ACK: user — <reason>]`; any `"Theirs"` architectural pivot has completed at most one `strategic-zoom-out-goldfish` re-audit; dismissed `[Blocker]`/`[Major]` findings are disclosed in the handoff summary; and `UserFacing: true, RequestFeedback: true` is set only on the final `**Status:**` edit after all reviews settle.
