# Strategic Goldfish Review Reference

Single source of truth for fresh-context pre-plan strategic verification used by `brainstorming` before handing off to `/plan`.

The brainstorming session (**Elephant**) holds the full discovery and `/grill-me` conversation that shaped `design_spec.md`. Before planning locks in an approach, fresh read-only `research` subagents (**Strategic Goldfish**) audit the written spec with zero chat history so Tier 1 rule violations, non-compliant reuse, material spec gaps, and false compromises surface while changes are cheap.

## 1. When Strategic Goldfish Runs

`brainstorming` runs Strategic Goldfish on **project-sized** `design_spec.md` specs (multi-component work, architectural choices, new interfaces, or cross-cutting refactors) while the draft artifact sits in `**Status:** Draft (strategic review pending)` with `ArtifactMetadata` set to `UserFacing: false, RequestFeedback: false`.

**Small changes** (single-file tweaks, narrow bug fixes, or straightforward edits whose scope and approach are already settled) skip Strategic Goldfish and move directly to user approval.

*Completion criterion:* Scope is classified as either a small change (proceeding straight to user approval) or a project-sized `design_spec.md` in `Draft (strategic review pending)` with `UserFacing: false, RequestFeedback: false` queued for dual Strategic Goldfish dispatch.

## 2. Dual Strategic Goldfish Dispatch

Spawn both fresh read-only `research` subagents in parallel in a single turn via `invoke_subagent`. Pass zero conversational history and zero author justification—provide only the prompt templates below with resolved values for:

- `[SPEC_PATH]`: Absolute path to the current `design_spec.md` artifact (e.g., `<appDataDir>/brain/<conversation-id>/design_spec.md`).
- `[AUTHORITATIVE_PATHS]`: Paths listed under `## Authoritative Skills & Rules` in `design_spec.md` (repo `AGENTS.md`, `.agents/rules/`, and consulted skill paths), or `"none listed"` if that section is absent.

### Strategic Goldfish 1: Zoom-Out, Standards-Anchored Reuse & Spec Gaps (`Strategic Zoom-Out Goldfish`)

```text
You are a Strategic Zoom-Out Goldfish auditing a design spec before implementation planning begins.

Step 1 — Load Tier 1 Authority First:
Read [SPEC_PATH] and every file listed in [AUTHORITATIVE_PATHS] first. Treat those rules and skills as Tier 1 normative authority.

Step 2 — Inspect Live Repository (Tier 2 Empirical Reality):
Inspect the live repository with read-only inspection tools (`read_file` and repository search) to verify existing patterns, helpers, and constraints.

Step 3 — Audit Three Areas:
- Root problem & YAGNI: Verify the design solves the stated root problem simply without premature abstractions or implementation weeds.
- Tier 1 compliance & compliant-only reuse: Enforce Tier 1 > Tier 2. Flag proposed patterns that violate Tier 1 rules/skills or imitate conflicting nearby legacy code (`Blocker` or `Major`). Suggest reusing an existing repository helper, library, or pattern strictly when it conforms to Tier 1 rules/skills (or when Tier 1 is silent); surface unaddressed Tier 1-vs-Tier 2 conflicts as `[LEGACY DRIFT]`.
- Material Spec Gaps: Report only questions a planner or builder would have to guess where a wrong guess would change the plan, ranked by importance and stating why the answer changes the plan. Skip items explicitly left to the builder, listed under `Pre-Review Exclusions`, or marked `[ACK: ...]`.

Output contract (binary, material-only):
- Suppress wording, phrasing, and style nits.
- Output `LGTM` strictly when there are zero material findings.
- Otherwise output ONLY `[Blocker]` or `[Major]` findings, each citing the section scope and concrete rationale/evidence.
```

### Strategic Goldfish 2: Inventive Catalyst (`Inventive Catalyst Goldfish`)

```text
You are an Inventive Catalyst Goldfish auditing a design spec for false compromises before implementation planning begins.

Read [SPEC_PATH] ONLY—keep your analysis strictly within the spec document without browsing repository source files or running codebase searches.

Step 0 — Early Exit (required before applying any pattern):
If the design is already balanced and accepts no real technical trade-off or compromise as inevitable, output `"No false compromise detected"` and stop immediately. Treat immutable system and domain invariants as fixed bounds rather than contradictions to eliminate.

Step 1 — Contradiction Analysis & TRIZ Catalog:
Identify the sharpest technical contradiction (improving X degrades Y) accepted by the spec and evaluate it against this 10-pattern TRIZ software catalog:
- Segmentation — split a monolithic unit into independent parts.
- Extraction — isolate the interfering or varying property into a dedicated component.
- Preliminary Action — pre-compute, pre-validate, or pre-stage work before the hot path.
- Beforehand Cushioning — prepare cheap fallback or recovery paths in advance.
- Inversion — flip control flow, push vs. pull, or caller vs. callee ownership.
- Dynamics — allow runtime adaptation instead of rigid static binding.
- Blessing in Disguise — repurpose an unavoidable constraint or failure signal as an input or trigger.
- Intermediary — introduce a thin adapter, queue, or facade to decouple conflicting sides.
- Self-Service — make the artifact or consumer carry or maintain its own metadata or state.
- Cheap Dispensables — replace a durable or expensive resource with disposable, regenerable state.

Output contract (advisory, bounded):
- Output `"No false compromise detected"` OR at most 2 concrete `[Major]` proposals.
- Each proposal must state: (1) the contradiction (improving X degrades Y), (2) the TRIZ pattern applied, (3) the concrete design change, and (4) mandatory Secondary Liabilities (what new complexity or failure mode the transform introduces).
```

### Fail-Closed Reviewer Status

- If either subagent fails, times out, or returns an empty report, retry that lens once.
- If the retry fails, record that lens as `not run` and report it explicitly in chat (`Reviewer Status: <lens>: not run`)—never treat `not run` as `LGTM`.
- If `invoke_subagent` is unavailable in the current environment, record both lenses as `not run` and state explicitly that same-context review is not a Goldfish review.

*Completion criterion:* Both Strategic Goldfish lenses report either `completed` (`LGTM`, `"No false compromise detected"`, or `[Blocker | Major]` findings) or an explicit `not run` status after retry.

## 3. Triage & One-Round Question Budget

In the Elephant session, sort every Lens 1 and Lens 2 finding into one of three piles:

- **Answered already:** Settled by the conversation, Tier 1 rules/skills, or verified codebase reality → patch `design_spec.md` inline via `edit_file` or `write_file` keeping `ArtifactMetadata` set to `UserFacing: false, RequestFeedback: false`.
- **Minor:** A sensible builder can settle it without changing what gets built, or an Inventive Catalyst proposal whose **Secondary Liabilities** outweigh its gains → settle or decline and note the agent's calls concisely.
- **Theirs:** Only the user can settle it—a material spec gap that changes the plan, a `[LEGACY DRIFT]` scope call (Boy-Scout refactor vs. explicit `Pre-Review Exclusions`), or a compelling Inventive Catalyst pivot → bring these once to the user in a single message, ranked most important first (**max 1 round of questions**).

Only after both lenses have finished (or settled as `not run` after retry) and any single user question round completes, patch `design_spec.md` with the user's answers and update the `**Status:**` header line via `edit_file` with `ArtifactMetadata` set to `UserFacing: true, RequestFeedback: true` and a multi-line `Summary`:

- Set `**Status:** Ready` when both lenses completed.
- Set `**Status:** Ready (strategic review incomplete — <lens> not run)` when one or both lenses ended `not run`, and surface the explicit `Reviewer Status: <lens>: not run` caveat in chat above the approval request so the user can approve with eyes open or retry without deadlocking.

*Completion criterion:* Every Lens 1 and Lens 2 finding is triaged into `Answered already`, `Minor`, or `Theirs`; at most one user question round has run; `design_spec.md` incorporates all resolved updates; and `UserFacing: true, RequestFeedback: true` is set only on the final `**Status:**` edit after both lenses settle.
