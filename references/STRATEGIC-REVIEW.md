# Strategic Goldfish Review Reference

Single source of truth for fresh-context pre-plan strategic verification used by `brainstorming` on project-sized specs before handing off to `/plan`.

## 1. Dispatch (`strategic-zoom-out-goldfish`)

While `design_spec.md` sits in `**Status:** Draft (strategic review pending)` with `ArtifactMetadata` at `UserFacing: false, RequestFeedback: false`:

- Resolve concrete absolute `[SPEC_PATH]` (`<appDataDir>/brain/<conversation-id>/design_spec.md` or `<slug>-design_spec.md`).
- Resolve `[AUTHORITATIVE_PATHS]` from `## Authoritative Skills & Rules` merged with existing repo `AGENTS.md` and `.agents/rules/*.md` (or `"none listed"`).
- **Input Preflight:** Verify `[SPEC_PATH]` and every declared path in `[AUTHORITATIVE_PATHS]` are readable on disk before spawning Goldfish. Fix stale paths you authored; halt and report any remaining missing or unreadable path (`UserFacing: true, RequestFeedback: false`).
- Spawn [`strategic-zoom-out-goldfish`](../agents/strategic-zoom-out-goldfish.md) via `invoke_subagent(TypeName="strategic-zoom-out-goldfish")` passing **only** `[SPEC_PATH]` and `[AUTHORITATIVE_PATHS]` (zero chat history, zero author justification). Wait via reactive wakeup—do not poll.
- **Model override:** Leave `Model` unset (`inherit`) by default so the strategic audit matches the parent model's reasoning strength. Pass an explicit `Model` (a portable tier such as `pro` or `flash`, or a specific Gemini selector model when supported) only when the user explicitly requests one.

### Fail-Closed Reviewer Status
- If the subagent fails, times out, or returns empty, retry once.
- If the retry fails, record `Reviewer Status: strategic-zoom-out-goldfish: not run` and disclose it explicitly in chat—never treat `not run` as `LGTM`.

## 2. Triage & One-Round Question Budget

First, check `strategic-zoom-out-goldfish`'s `## Comprehension Playback` against conversation intent—even when `## Findings` is `LGTM`. Route any silent spec misreading into **Answered already** (clarify ambiguous wording in `design_spec.md`) or **Theirs** (if the underlying intent is unsettled).

Then triage `## Findings`: apply **design-first precedence** (when a finding replaces a proposed mechanism with an existing primitive/sibling, drop micro-nits inside it) and **ground every `[Blocker]`/`[Major]` on disk**: verify its cited spec section plus `file:line`, symbol/quote, rule/skill, or manifest reference—checking the spec and live repo directly whenever a finding lacks a citation or cites only line numbers. Sort every finding into three piles:

- **Answered already:** Settled by the conversation, repo rules, or verified codebase reality → patch `design_spec.md` inline (`UserFacing: false, RequestFeedback: false`).
- **Declined:** Non-material or disproven by a concrete `file:line` or Tier-1 receipt → decline with that receipt and disclose any dismissed `[Blocker]`/`[Major]` in the final handoff. **Route any disputed `[Blocker]` citing a Tier-1 rule violation to `Theirs` (or fix the spec).**
- **Theirs:** Requires a user decision—material spec gaps, undocumented peer splits or conflicting repo defaults, `[LEGACY DRIFT]` fix-vs-contain calls, load-bearing `[UNVERIFIED]` assumptions, requested Tier-1 exceptions, or `ungrounded` findings (uncited/unconfirmable after disk check) → present once in a single message ranked most important first (**max 1 round of questions**).

### Post-Triage Updates & Pivot Re-Audit
- Record user-confirmed exclusions or accepted risks inline only **after** the user explicitly confirms them in chat.
- If a `"Theirs"` decision materially pivots the architecture (rewriting `Approaches / Alternatives Weighed` or cross-cutting contracts), run **one** fresh `strategic-zoom-out-goldfish` re-audit on the updated spec (`UserFacing: false, RequestFeedback: false`).

## 3. Ready Handoff

Once review (and any single `"Theirs"` round / pivot re-audit) completes, apply final edits and update `**Status:**` and `**Strategic Audit:**` via `edit_file` with `ArtifactMetadata: { UserFacing: true, RequestFeedback: true, Summary }` (per `rules/AGENTS.md`):
- `**Status:** Ready` and `**Strategic Audit:** Completed` when review completed, or `**Status:** Ready (strategic review incomplete — strategic-zoom-out-goldfish not run)` and `**Strategic Audit:** Not run` with the `Reviewer Status` caveat in chat.
- Report a 1-line **Comprehension Check:** (`aligned`, `clarified mismatch`, or `not run`) and disclose any dismissed `[Blocker]`/`[Major]` findings with their 1-line receipt in chat alongside the handoff.
