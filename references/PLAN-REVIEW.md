# Goldfish Plan Review Reference

Single source of truth for fresh-context Goldfish plan verification shared by `writing-plans` and `/plan-review`.

## 1. Structural Risk Adaptive Gate

`writing-plans` triggers Dual Goldfish automatically when the plan meets **any** of these signals (bypassed by `/plan-review`, which always runs Dual Goldfish):

- Introduces a new module, component, service, or UI surface, OR spans `>= 3` tasks
- Touches a shared library, sibling-facing interface, public API, schema, or migration
- Touches concurrency, async/shared-state, auth/security, billing, or CI/infra
- Contains any `[UNVERIFIED]` tag

Below all thresholds, `writing-plans` runs its inline self-review and notes `/plan-review` is available on demand.

## 2. Dual Goldfish Dispatch

Resolve concrete runtime inputs (plain absolute filesystem paths—not `file:///` URIs—zero chat history, zero author justification):

- `[PLAN_PATH]`: Absolute path to `implementation_plan.md` (e.g., `<appDataDir>/brain/<conversation-id>/implementation_plan.md`).
- `[SPEC_PATH]`: Concrete path from `**Spec:**` when present (omit when `None`).
- `[AUTHORITATIVE_PATHS]`: Paths from `## Consulted Skills & Rules` (or spec `## Authoritative Skills & Rules`) merged with existing repo `AGENTS.md` and `.agents/rules/*.md`, excluding `design_spec.md` itself (or `"none listed"`).

**Input Preflight:** Verify `[PLAN_PATH]`, present `[SPEC_PATH]`, and every declared path in `[AUTHORITATIVE_PATHS]` are readable on disk before spawning Goldfish. Fix stale paths you authored; halt and report any remaining missing or unreadable path (`UserFacing: true, RequestFeedback: false`).

Keep `ArtifactMetadata` at `UserFacing: false, RequestFeedback: false` (per `rules/AGENTS.md`) and spawn both agents in parallel via `invoke_subagent` using bare `TypeName`s, waiting via reactive wakeup:

- **`plan-readiness-goldfish`** ([`plan-readiness-goldfish.md`](../agents/plan-readiness-goldfish.md)): pass `[PLAN_PATH]` and optional `[SPEC_PATH]` only.
- **`codebase-reality-goldfish`** ([`codebase-reality-goldfish.md`](../agents/codebase-reality-goldfish.md)): pass `[PLAN_PATH]`, `[AUTHORITATIVE_PATHS]`, and optional `[SPEC_PATH]`.
- **Model override:** Leave `Model` unset (`inherit`) by default so both auditors match the parent model's reasoning strength. Pass an explicit `Model` (a portable tier such as `pro` or `flash`, or a specific Gemini selector model when supported) only when the user explicitly requests one.

### Fail-Closed Reviewer Status
- If a subagent fails, times out, or returns empty, retry that lens once.
- If the retry fails, record `<lens>: not run` and report it explicitly in chat—never treat `not run` as `LGTM`.

## 3. Triage, Disk-Verified Patching & Convergence

First, check `plan-readiness-goldfish`'s `## Comprehension Playback` against `[SPEC_PATH]` / settled intent—even when `## Findings` is `LGTM`. If the cold-start reader silently misread what the plan builds, what changes, or its scope boundaries, treat the ambiguity as a `[Blocker]` `FIX` (clarify the ambiguous task/header wording in `implementation_plan.md` and trigger a convergence re-audit of `plan-readiness-goldfish`) or `ESCALATE` when the underlying intent is unsettled.

Then triage `## Findings`: apply **design-first precedence** (when a finding replaces a planned mechanism with an existing primitive or sibling, drop internal micro-nits inside it) and **ground every `[Blocker]`/`[Major]` on disk**: verify its cited Task/Section plus `file:line`, symbol/quote, rule/skill, or manifest reference—checking the target and live repo file directly whenever a finding lacks a citation or cites only line numbers. Evaluate materiality (`[Blocker]` = concrete contract, path/symbol, Tier-1, scope, or runtime failure; `[Major]` = material reuse, sibling convention, or defensive/test bloat; drop speculative nits) and classify each finding:

- **`FIX`:** Verified material defect, contradiction, scope creep, or bloat → **re-read touched repo files on disk before patching** so fixes don't introduce fresh symbol/line/import contradictions. Patch `implementation_plan.md` with `ArtifactMetadata: { UserFacing: false, RequestFeedback: false }`, keeping edits concise and proportional.
- **`CONTEST` (`[Major]` only):** Disproven or non-material → cite a concrete `file:line` or Tier-1 receipt disproving it. **`[Blocker]` findings require `FIX` or `ESCALATE`.**
- **`ESCALATE`:** Unsettled product/architectural trade-off, undocumented peer splits or unconfirmed repo policy/default forks, external knowledge gap, an `ungrounded` finding (uncited/unconfirmable after disk check), or a disputed `[Blocker]` (include the disproving receipt when disproven on disk, or note defensive bloat) → pause dependent edits, set `**Status:** Awaiting decisions (ESCALATE)` (`UserFacing: true, RequestFeedback: false`, multi-line `Summary`), and present the open decisions without surfacing **Proceed**. Once answered, flip back to `UserFacing: false, RequestFeedback: false`, apply user decisions (recording any user-confirmed exception inline) plus paused `FIX` edits, and continue.

### Convergence Re-Audit (Max 2 Re-Audits)
- Whenever any `[Blocker]` or `>= 3` `[Major]` findings were patched, re-dispatch **only** the Goldfish lens(es) whose findings triggered the patch—passing zero author justification and zero unapproved `CONTEST` rationales.
- If the re-audit still surfaces a `[Blocker]` (for example, from `codebase-reality-goldfish`), re-read disk, patch, and run one final convergence re-audit (**max 2 re-audits total**). Escalate any residual blocker to the user rather than shipping an unverified fix.

### Chat Report & Ready Handoff
Only after all dispatched lenses (and triggered re-audits) complete with zero unsettled `ESCALATE` items, update `**Status:** Ready (Goldfish verified)` (noting any `not run` caveat) with `ArtifactMetadata: { UserFacing: true, RequestFeedback: true, Summary }` and report concisely in chat:
- **Reviewer Status:** `completed` or `not run` per lens.
- **Comprehension Check:** `aligned`, `patched mismatch`, or `not run`.
- **Triage Summary:** grouped `FIX` / `ESCALATE` / `CONTEST` (with receipts) or `LGTM`.

## 4. `[UNVERIFIED]` & User-Confirmed Exceptions

- Mark unverified external contracts or runtime assumptions inline with `[UNVERIFIED: <what needs verifying>]`.
- Record user-confirmed exceptions, Tier-1 exclusions, or accepted risks inline (e.g., `(user-confirmed: <reason>)`) **strictly after** an explicit user turn confirms them—never unilaterally before user confirmation.
