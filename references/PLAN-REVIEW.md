# Goldfish Plan Review Reference

Single source of truth for fresh-context Goldfish plan verification shared by `writing-plans` and `/plan-review`.

The planning session (**Elephant**) holds the full design conversation, while `/wave-exec` and `/serial-exec` Swarm workers receive only their single task plus `Global Constraints`. Before execution, fresh read-only `research` subagents (**Goldfish**) audit the written plan without chat history so ambiguity and codebase drift surface early.

## 1. Adaptive Gate

`writing-plans` triggers dual Goldfish review automatically when a plan meets **any** of these 5 risk signals:

- `>= 3` tasks
- `>= 2` production code files
- Public API, schema, or migration changes
- Concurrency, async, or shared-state logic
- Any inline `[UNVERIFIED]` tag

When a plan stays below all 5 thresholds, `writing-plans` runs its fast inline self-review and notes that `/plan-review` is available on demand. `/plan-review` bypasses the Adaptive Gate and always runs both Goldfish lenses.

*Completion criterion:* Risk signals are evaluated against the finished plan; either inline self-review is justified or both Goldfish lenses are queued for dispatch.

## 2. Dual Goldfish Dispatch

Spawn both fresh read-only `research` subagents in parallel in a single turn via `invoke_subagent`. Pass zero conversational history and zero author justification—provide only the prompt templates below with resolved values for:

- `[PLAN_PATH]`: Absolute path to the target implementation plan (e.g., `<appDataDir>/brain/<conversation-id>/implementation_plan.md`).
- `[SPEC_PATH]`: Optional path from `**Spec:**` when present, passed to **both** Goldfish 1 and Goldfish 2 (omit the spec sentence when none exists).
- `[AUTHORITATIVE_PATHS]`: Paths listed under `## Consulted Skills & Rules` in the plan (or `## Authoritative Skills & Rules` extracted from `**Spec:**` when present) plus repo `AGENTS.md` and `.agents/rules/*.md` when present, or `"none listed"` if absent. Exclude `design_spec.md` itself from `[AUTHORITATIVE_PATHS]`—pass it strictly via `[SPEC_PATH]`.

### Goldfish 1: Readiness & Comprehension (`Plan Readiness Goldfish`)

```text
You are a Plan Readiness Goldfish auditing an implementation plan from a cold start.

Read [PLAN_PATH] (and [SPEC_PATH] if provided) ONLY—do not browse repository source files or run codebase searches. You must judge whether the plan stands on its own for a single-task worker.

Step 1 — Paraphrase First (required before any findings):
Write two concise blocks (2–5 sentences each):
- What this plan builds: ...
- How the existing system works, per this plan: ...
If a section is too vague to paraphrase accurately, record a Blocker finding.

Step 2 — Audit Material Readiness:
- Zero-Decision Rule: Verify a single-task Swarm worker can implement each task without making unstated design, API, schema, or edge-case choices.
- Interface consistency: Check Consumes/Produces signatures, file paths, and types across tasks.
- Spec coverage & active tests: Check missing requirements from [SPEC_PATH], uncovered failure paths, inline [UNVERIFIED] tags, and tombstone tests (`Major`: tests whose sole purpose is asserting deleted files, symbols, or retired behavior stay absent rather than verifying an active ongoing contract).
- Skip any item explicitly scoped out under `Pre-Review Exclusions` in [SPEC_PATH] or marked [ACK: ...].

Output contract (binary, material-only):
- Suppress style, phrasing, and formatting nits.
- Output `LGTM` strictly when there are zero material findings.
- Otherwise output ONLY `[Blocker]` or `[Major]` findings, each citing the Task/Section scope and concrete rationale.
```

### Goldfish 2: Codebase Reality (`Codebase Reality Goldfish`)

```text
You are a Codebase Reality Goldfish verifying an implementation plan against Tier 1 standards and the live repository.

Step 1 — Load Tier 1 Authority First:
Read [PLAN_PATH] and every file listed in [AUTHORITATIVE_PATHS] first. Treat those rules and skills as Tier 1 normative authority. Read [SPEC_PATH] when provided strictly for its `Pre-Review Exclusions` section.

Step 2 — Inspect Live Repository (Tier 2 Empirical Reality):
Inspect the live codebase using read-only inspection tools (`read_file` and repository search).

Audit against Tier 1 authority and live code:
- Tier 1 Compliance & Legacy-Pattern Imitation (`Blocker` or `Major`): Enforce Tier 1 > Tier 2. Flag plan steps that violate listed Tier 1 rules/skills or copy nearby legacy code that contradicts Tier 1.
- Contradicts the Code (`Blocker`): Plan claims about existing behavior, signatures, types, imports, or line ranges that disagree with current files.
- Non-Existent References (`Blocker`): Existing `Modify:` or `Delete:` paths, symbols, helpers, or tests cited as present that do not exist on disk.
- Proposed `Create:` files are not findings—apply missing-reference checks strictly to existing files and symbols.
- Reinvented utilities (`Major`): Existing repo helpers, patterns, or test utilities the plan duplicates unnecessarily—flag only when those existing utilities conform to Tier 1 rules/skills (or when Tier 1 is silent); recommend reusing compliant utilities only, never legacy code that violates Tier 1.
- Skip any item explicitly scoped out under `Pre-Review Exclusions` in [SPEC_PATH] (when provided) or marked [ACK: ...].

Output contract (binary, material-only):
- Suppress style, phrasing, and formatting nits.
- Output `LGTM` strictly when there are zero material findings.
- Otherwise output ONLY `[Blocker]` or `[Major]` findings, each citing the Task/Section scope and exact file, rule/skill, or symbol evidence from the repository.
```

### Fail-Closed Reviewer Status

- If either subagent fails, times out, or returns an empty report, retry that lens once.
- If the retry fails, record that lens as `not run` and report it explicitly to the user—never treat `not run` as `LGTM`.
- If `invoke_subagent` is unavailable in the current environment, record both lenses as `not run` and state explicitly that same-context review is not a Goldfish review.

*Completion criterion:* Both Goldfish lenses report either `completed` (`LGTM` or `[Blocker | Major]` findings) or an explicit `not run` status after retry.

## 3. Triage, Bloat Guard & Re-Audit Cap

In the Elephant session, read Goldfish 1's **Paraphrase First** output before triaging findings—a wrong or incomplete paraphrase is a real plan defect even when no finding explicitly names it.

Classify every finding into one bucket:

- **`FIX`:** Verified defect, contradiction, or ambiguity → patch the plan inline via `edit_file` or `write_file`. On brain artifacts, set `ArtifactMetadata` to `UserFacing: false, RequestFeedback: false` while review or a Blocker re-audit is still pending (never set `RequestFeedback: true` in the same turn as dispatching a review or re-audit subagent).
- **`CONTEST`:** False alarm → cite checkable evidence in the plan or live repository. **Comprehension or paraphrase gaps cannot be contested**—if a fresh reader misread the plan, a Swarm worker will too.
- **`ESCALATE`:** Resolving the finding requires a product or architectural trade-off unsettled by the spec, or depends on knowledge outside all reviewed files → pause and present the trade-off to the user before execution. Do not add context solely to appease a zero-context reviewer; add context when a Swarm worker or human reader needs it, and use `ESCALATE` when only knowledge outside all reviewed files settles a finding.

After applying `FIX` edits:

- **Proportion & YAGNI Guard:** Re-check patched sections so fixes stay proportional and YAGNI-aligned—tighten contracts and boundaries rather than pasting full function transcripts, adding speculative abstractions, or introducing tombstone tests on removals.
- **Re-Audit Cap & Settled Findings / Fix-Reversion Stop:** Run **at most 1 re-audit**, dispatching only the Goldfish lens(es) whose `Blocker` findings were patched. Carry accepted `CONTEST` rationales and `[ACK: ...]` marks across a re-audit so settled calls are not re-litigated. If a re-audit finding would be resolved by reverting a prior fix, stop and escalate the trade-off to the user. Stop after 1 re-audit; if a residual risk remains and the user accepts it, mark it inline with `[ACK: <reason>]`.
- **Handoff Presentation:** Only after all dispatched Goldfish lenses (and any Blocker re-audit) have completed—or when halting on unsettled `ESCALATE` items—update the plan's `**Status:**` header line (e.g., `Ready (Goldfish verified)` or `Awaiting decisions (ESCALATE)`) via `edit_file` with `ArtifactMetadata` set to `UserFacing: true, RequestFeedback: true`, and a multi-line `Summary`. This ensures a real diff surfaces the native **Proceed** button even when a re-audit returns `LGTM`.

*Completion criterion:* Every finding is triaged (`FIX`, `CONTEST`, or `ESCALATE`), anti-bloat and post-fix Proportion/YAGNI are verified, at most 1 Blocker re-audit has run (stopping to escalate on any fix-reversion oscillation), and brain-artifact `UserFacing: true, RequestFeedback: true` is set only on the final `**Status:**` handoff edit after all review subagents finish (or on an `ESCALATE` halt).

## 4. Inline Assumption Tagging

- **`[UNVERIFIED]`:** Mark any unverified external contract, library behavior, or runtime assumption inline with `[UNVERIFIED]` plus what needs verifying (e.g., `[UNVERIFIED: confirm endpoint returns 204 on idempotent retry]`). Any `[UNVERIFIED]` tag triggers the Adaptive Gate and surfaces the assumption to Goldfish reviewers and Swarm workers.
- **`[ACK: <reason>]`:** When the user explicitly accepts an unverified assumption or residual risk during review, replace or annotate it inline with `[ACK: <reason>]` so Goldfish lenses and re-audits skip it.

*Completion criterion:* Unverified assumptions carry `[UNVERIFIED]` prior to review, and user-accepted risks carry `[ACK: <reason>]`.
