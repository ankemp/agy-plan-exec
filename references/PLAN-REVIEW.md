# Goldfish Plan Review Reference

Single source of truth for fresh-context Goldfish plan verification shared by `writing-plans` and `/plan-review`.

The planning session (**Elephant**) holds the full design conversation, while `/wave-exec` and `/serial-exec` Swarm workers receive only their single task, `[SPEC_PATH]`, `## Consulted Skills & Rules`, and `## Global Constraints`. Before execution, isolated Goldfish subagents audit the written plan from a cold start without chat history so ambiguity and codebase drift surface early.

## 0. Deterministic Pre-Check

Before evaluating the Adaptive Gate or dispatching Goldfish, resolve [verify-plan.mjs](../scripts/verify-plan.mjs) relative to the loaded `SKILL.md` path (two levels up from `skills/<skill>/SKILL.md`, at `<plugin-root>/scripts/verify-plan.mjs`) and run:

```bash
node "<resolved-script-path>" "<PLAN_PATH>" --cwd "<repo-root>"
```

- **Exit `0` (`ok: true`):** Consume `specPath`, `authoritativePaths` (which merges `## Consulted Skills & Rules` with auto-discovered repo `AGENTS.md` and `.agents/rules/*.md`), and `adaptiveGate` directly.
- **Exit `1` (`ok: false`):** Patch repairable structural errors (`missingPaths`, `invalidLineRanges`, `tasksMissingInterfaces`, `taskCount === 0`) in `implementation_plan.md` with `ArtifactMetadata` set to `{ UserFacing: false, RequestFeedback: false }` and re-run until `ok: true`. If a concrete `specPath` or listed authoritative path is missing on disk, halt and report the missing path to the user with `UserFacing: true, RequestFeedback: false`.
- **Exit `2` or runtime failure:** Record `verify-plan.mjs not run` and fall back to manual `[SPEC_PATH]` / `[AUTHORITATIVE_PATHS]` assembly and manual Adaptive Gate evaluation.

*Completion criterion:* `verify-plan.mjs` exits `0` (`ok: true`), halts with `UserFacing: true, RequestFeedback: false` on missing external paths, or records `verify-plan.mjs not run` on exit `2` / runtime failure.

## 1. Adaptive Gate

`writing-plans` triggers dual Goldfish review automatically when `verify-plan.mjs` reports `adaptiveGate.triggersGoldfish: true` or when any semantic risk signal applies—i.e., when the plan meets **any** of these 5 risk signals:

- `>= 3` tasks
- `>= 2` non-test files (code, SQL, config, CI, skills, or rules)
- Public API, schema, or migration changes
- Concurrency, async, or shared-state logic (or single-file high-stakes domains: security, auth, billing, or migrations)
- Any inline `[UNVERIFIED]` tag

When a plan stays below all 5 thresholds, `writing-plans` runs its fast inline self-review and notes that `/plan-review` is available on demand. `/plan-review` bypasses the Adaptive Gate and always runs both Goldfish lenses.

*Completion criterion:* All 5 deterministic and semantic risk signals are evaluated; either inline self-review is justified or both Goldfish lenses are queued for dispatch.

## 2. Dual Goldfish Dispatch

Spawn both isolated Goldfish subagents in parallel in a single turn via `invoke_subagent` using their bare `TypeName`s. Pass zero conversational history and zero author justification—provide only the resolved runtime paths below:

- **`plan-readiness-goldfish`** ([`plan-readiness-goldfish.md`](../agents/plan-readiness-goldfish.md)): Doc-only (`[read_file, send_message]`, `commandExecutionPolicy: off`). Pass `[PLAN_PATH]` and optional `[SPEC_PATH]` only.
- **`codebase-reality-goldfish`** ([`codebase-reality-goldfish.md`](../agents/codebase-reality-goldfish.md)): Live-repo (`[read_file, run_command, send_message]`, `commandExecutionPolicy: sandbox`). Pass `[PLAN_PATH]`, `[AUTHORITATIVE_PATHS]`, and optional `[SPEC_PATH]` (read for both `Pre-Review Exclusions` and `Legacy Drift Decisions`).

Resolved dispatch inputs:

- `[PLAN_PATH]`: Absolute path to the target implementation plan (e.g., `file:///<appDataDir>/brain/<conversation-id>/implementation_plan.md`).
- `[SPEC_PATH]`: Resolved `specPath` from `verify-plan.mjs` / `**Spec:**` when present (omit when none exists); carries both `Pre-Review Exclusions` and `Legacy Drift Decisions`.
- `[AUTHORITATIVE_PATHS]`: Resolved `authoritativePaths` from `verify-plan.mjs` (Tier 1 rules/skills from plan `## Consulted Skills & Rules` or spec `## Authoritative Skills & Rules` merged with repo `AGENTS.md` and `.agents/rules/*.md`), or `"none listed"` if absent. Exclude `design_spec.md` itself from `[AUTHORITATIVE_PATHS]`—pass it strictly via `[SPEC_PATH]`.

Wait via reactive wakeup: end the turn or handle non-conflicting work after dispatching both `invoke_subagent` calls without polling; Antigravity resumes when `send_message` reports arrive.

### Fail-Closed Reviewer Status

- If either subagent fails, times out, or returns an empty report, retry that lens once.
- If the retry fails, record that lens as `not run` and report it explicitly to the user—never treat `not run` as `LGTM`.
- If `invoke_subagent` is unavailable in the current environment, record both lenses as `not run` and state explicitly that same-context review is not a Goldfish review.

*Completion criterion:* Both `plan-readiness-goldfish` and `codebase-reality-goldfish` are dispatched in parallel, awaited via reactive wakeup, and recorded as `completed` or explicit `not run` after retry.

## 3. Triage, Materiality Rubric, Bloat Guard & Re-Audit Cap

In the Elephant session, inspect `plan-readiness-goldfish`'s **Paraphrase First** output before triaging findings—a missing, incomplete, or inaccurate paraphrase is a real plan defect that must be fixed even when `## Findings` is `LGTM`.

### Severity & Materiality Rubric

Evaluate Goldfish findings against this materiality bar before patching:

- **`[Blocker]`:** Concrete contract, schema, type, path, Tier-1, or runtime failure reachable under realistic production inputs, OR a `Paraphrase First` comprehension gap.
- **`[Major]`:** Material design/correctness gap, missing Tier-1-compliant reuse, or **defensive/test bloat** (redundant internal guards inside trusted boundaries, premature abstractions, tombstone/synthetic config tests, or bloated pathological test matrices).
- **Non-material (do not pad the plan):** Pathological edge cases, internal-caller-contract paranoia, speculative future scale, or style/phrasing nits.

Classify every finding into one bucket:

- **`FIX`:** Verified material defect, contradiction, bloat, or ambiguity → patch the plan inline via `edit_file` or `write_file`. Verify materiality before patching—never silently `FIX` a speculative or inflated finding by adding defensive guards or test bloat. Keep `ArtifactMetadata` at `UserFacing: false, RequestFeedback: false` while patching or while any re-audit subagent is pending (never set `RequestFeedback: true` in the same turn as dispatching a review or re-audit subagent).
- **`CONTEST`:** False alarm or non-material speculative nit on a `[Major]` finding only → cite checkable evidence in the plan or live repository. **`[Blocker]` findings require `FIX` or `ESCALATE`—never unilateral Elephant `CONTEST` without explicit user sign-off.** **Comprehension or paraphrase gaps cannot be contested**—if a fresh reader misread the plan, a Swarm worker will too.
- **`ESCALATE`:** Resolving the finding requires a product or architectural trade-off unsettled by the spec, depends on knowledge outside all reviewed files, or involves a disputed or inflated/speculative `[Blocker]` asking for defensive code or test bloat → pause dependent edits and present the trade-off to the user before execution rather than silently padding the plan to appease the reviewer. Do not add context solely to appease a zero-context reviewer; add context when a Swarm worker or human reader needs it, and use `ESCALATE` when only knowledge outside all reviewed files settles a finding.

After applying `FIX` edits:

- **Proportion & YAGNI Guard:** Re-check patched sections so fixes stay proportional and YAGNI-aligned—tighten contracts and boundaries rather than pasting full function transcripts, adding speculative abstractions or redundant internal defensive guards, ballooning edge-case test matrices, introducing tombstone tests on removals, or inventing synthetic config/prose tests or test-only dependencies when a native validator or contract suffices.
- **Re-Audit Cap & Anti-Self-Dealing Rule:** Run **at most 1 re-audit**, triggering whenever **any `[Blocker]` OR `>= 3` `[Major]` findings** were patched, and dispatching only the Goldfish lens(es) whose patched findings meet that trigger. **Exclude unapproved Elephant `CONTEST` rationales from re-audits**—pass zero author justification, identical to initial dispatch. Only `[ACK: user — <reason>]` tags authored **after** an explicit user turn survive re-audit; the Elephant must never author `[ACK: user — ...]` before an explicit user turn.
- **Fix-Reversion Oscillation Stop:** If a re-audit finding would be resolved by reverting a prior fix, stop and `ESCALATE` the trade-off to the user. Stop after 1 re-audit; if a residual risk remains, escalate it and mark `[ACK: user — <reason>]` only after the user explicitly accepts it.
- **Handoff & Post-`ESCALATE` Resume:**
  - **On `ESCALATE` halt:** When initial Goldfish lenses (and any pre-halt `FIX` re-audit) finish with unsettled `ESCALATE` decisions, update `**Status:** Awaiting decisions (ESCALATE)` via `edit_file` with `ArtifactMetadata` set to `UserFacing: true, RequestFeedback: false` and a multi-line `Summary`, then present the open decisions without surfacing a premature **Proceed** button.
  - **Post-`ESCALATE` resume:** After the user answers, flip `ArtifactMetadata` back to `UserFacing: false, RequestFeedback: false`, apply the user-settled edits and paused `FIX` changes (annotating any user-accepted risk or Tier-1 exclusion with `[ACK: user — <reason>]`), run **Proportion & YAGNI** plus any triggered re-audit (within the max-1 cap), and proceed to the ready handoff.
  - **On Ready handoff:** Only after all dispatched Goldfish lenses (and any triggered re-audit) have completed with zero unsettled `ESCALATE` items, update `**Status:** Ready (Goldfish verified)` via `edit_file` with `ArtifactMetadata` set to `UserFacing: true, RequestFeedback: true` and a multi-line `Summary`. This real diff surfaces the native **Proceed** button even when a re-audit returns `LGTM`.

*Completion criterion:* `Paraphrase First` is verified even on `LGTM`, every finding is triaged (`[Blocker]` via `FIX`/`ESCALATE` only), Proportion/YAGNI is checked, at most 1 re-audit runs without unapproved `CONTEST` rationales, `ESCALATE` halts use `UserFacing: true, RequestFeedback: false` with post-`ESCALATE` resume, and `RequestFeedback: true` is set only on the final `Ready (Goldfish verified)` edit.

## 4. Inline Assumption Tagging

- **`[UNVERIFIED]`:** Mark any unverified external contract, library behavior, or runtime assumption inline with `[UNVERIFIED]` plus what needs verifying (e.g., `[UNVERIFIED: confirm endpoint returns 204 on idempotent retry]`). Any `[UNVERIFIED]` tag triggers the Adaptive Gate and surfaces the assumption to Goldfish reviewers and Swarm workers.
- **`[ACK: user — <reason>]`:** Strictly **after** an explicit user turn accepting an unverified assumption, Tier-1 exclusion, or residual risk, annotate it inline with `[ACK: user — <reason>]` so Goldfish lenses and re-audits skip it. Unmarked `[ACK: ...]` tags without `user —` are treated as unconfirmed.

*Completion criterion:* Unverified assumptions carry `[UNVERIFIED]` prior to review, and only user-confirmed risks carry `[ACK: user — <reason>]` authored after an explicit user turn.
