---
name: plan-review
description: Run fresh-context Goldfish reviews (Readiness & Comprehension + Codebase Reality) on an implementation plan.
argument-hint: "[plan]"
disable-model-invocation: true
---

# Plan Review

Run an unconditional fresh-context dual Goldfish review on an implementation plan per [`PLAN-REVIEW.md`](../../references/PLAN-REVIEW.md), triage findings in this session (**Elephant**), apply clear fixes, and report execution readiness.

## 1. Resolve & Verify Target Plan

Use the supplied `[plan]` path, or default to `<appDataDir>/brain/<conversation-id>/implementation_plan.md`. If no file exists at the target path, report the missing path and stop.

Resolve [verify-plan.mjs](../../scripts/verify-plan.mjs) relative to this loaded `SKILL.md` path (`../../scripts/verify-plan.mjs`) and run:

```bash
node "<resolved-script-path>" "<PLAN_PATH>" --cwd "<repo-root>"
```

- **Exit `0` (`ok: true`):** Use `specPath` (`[SPEC_PATH]`) and `authoritativePaths` (`[AUTHORITATIVE_PATHS]`, merging `## Consulted Skills & Rules` with repo `AGENTS.md` and `.agents/rules/*.md`, or `"none listed"` if absent; excluding `design_spec.md` itself).
- **Exit `1` (`ok: false`):** Patch repairable structural errors (`missingPaths`, `invalidLineRanges`, `tasksMissingInterfaces`, `taskCount === 0`) in `implementation_plan.md` with `ArtifactMetadata` set to `{ UserFacing: false, RequestFeedback: false }` and re-run until `ok: true`. If a concrete `specPath` or listed authoritative path is missing on disk, halt and report the missing path with `UserFacing: true, RequestFeedback: false`.
- **Exit `2` or runtime failure:** Record `verify-plan.mjs not run` and resolve `[SPEC_PATH]` (`**Spec:**`) and `[AUTHORITATIVE_PATHS]` (`## Consulted Skills & Rules` or spec `## Authoritative Skills & Rules` plus repo `AGENTS.md` and `.agents/rules/*.md`) manually via `read_file`.

*Completion criterion*: Target `[PLAN_PATH]` is verified (`verify-plan.mjs` exit `0` or recorded `verify-plan.mjs not run` fallback), and `[SPEC_PATH]` and `[AUTHORITATIVE_PATHS]` are resolved (or missing external paths halt with `UserFacing: true, RequestFeedback: false`).

## 2. Dispatch Dual Goldfish (Unconditional)

Read [`PLAN-REVIEW.md`](../../references/PLAN-REVIEW.md) and bypass the Adaptive Gate: launch both isolated Goldfish subagents in parallel in a single turn via `invoke_subagent` using bare `TypeName`s with zero chat history or author justification, and await results via reactive wakeup:

1. **`plan-readiness-goldfish`**: pass `[PLAN_PATH]` and optional `[SPEC_PATH]` only.
2. **`codebase-reality-goldfish`**: pass `[PLAN_PATH]`, `[AUTHORITATIVE_PATHS]`, and optional `[SPEC_PATH]` (`Pre-Review Exclusions` and `Legacy Drift Decisions`).

Enforce the fail-closed retry and `not run` status rules from `PLAN-REVIEW.md`.

*Completion criterion*: Both `plan-readiness-goldfish` and `codebase-reality-goldfish` are dispatched in parallel with resolved paths, awaited reactively, and recorded as `completed` or explicit `not run` after retry.

## 3. Triage & Report

Inspect `plan-readiness-goldfish`'s **Paraphrase First** output against the plan's intent before triaging findings—a missing or wrong paraphrase is a real plan defect even when `## Findings` is `LGTM`. Classify every finding into `FIX`, `ESCALATE`, or `CONTEST` per `PLAN-REVIEW.md` (`[Blocker]` findings require `FIX` or `ESCALATE`—never unilateral `CONTEST`, and route inflated/speculative `[Blocker]` findings to `ESCALATE` rather than silently adding defensive padding; comprehension gaps cannot be contested). Output a concise chat report containing:

- **Reviewer Status**: `completed` or `not run` for each Goldfish lens (plus `verify-plan.mjs not run` if applicable).
- **Goldfish 1 Paraphrase**: verbatim `Paraphrase First` output from `plan-readiness-goldfish` (or `not run`).
- **Findings**: numbered items grouped `FIX` -> `ESCALATE` -> `CONTEST` (or `LGTM` when both lenses return `LGTM` and the paraphrase matches intent).

*Completion criterion*: Reviewer Status, Goldfish 1's verbatim paraphrase, and all triaged findings (or dual `LGTM` with verified paraphrase) are reported in chat.

## 4. Patch, Guard & Re-Audit

Apply clear, non-controversial `FIX` edits (including any paraphrase-defect fixes) to the plan via `edit_file` (or `write_file`), pausing edits that depend on unsettled `ESCALATE` decisions. On brain artifacts, keep `ArtifactMetadata` set to `UserFacing: false` and `RequestFeedback: false` during patching and while any re-audit is pending—never set `RequestFeedback: true` in the same turn as dispatching a re-audit subagent. After patching:

1. Run the post-fix **Proportion & YAGNI** check from `PLAN-REVIEW.md` so edits tighten contracts without bloating steps.
2. Run at most 1 re-audit whenever any `[Blocker]` OR `>= 3` `[Major]` findings were patched, dispatching only the Goldfish lens(es) whose patched findings triggered it and passing zero unapproved Elephant `CONTEST` rationales.
3. Never author `[ACK: user — <reason>]` before an explicit user turn; apply `[ACK: user — <reason>]` strictly after explicit user confirmation of a residual risk or Tier-1 exclusion.

*Completion criterion*: Clear `FIX` edits are applied with `UserFacing: false, RequestFeedback: false`, post-fix Proportion/YAGNI is verified, and at most 1 triggered re-audit has run without unapproved `CONTEST` rationales.

## 5. Handoff & Post-`ESCALATE` Resume

- **On `ESCALATE` halt:** If unsettled `ESCALATE` decisions remain after initial review (and any pre-halt `FIX` re-audit), update `**Status:** Awaiting decisions (ESCALATE)` on brain artifacts (adding `**Status:**` below the title if absent) via `edit_file` with `ArtifactMetadata` set to `UserFacing: true, RequestFeedback: false` and a multi-line `Summary`. Link `[implementation_plan.md](file:///<path-to-implementation_plan.md>)` and present the open `ESCALATE` decisions (plus any `not run` caveats) for the user to settle before execution.
- **Post-`ESCALATE` resume:** After the user replies, flip `ArtifactMetadata` back to `UserFacing: false, RequestFeedback: false`, apply the user-settled edits and paused `FIX` changes (annotating any user-accepted risk or exclusion with `[ACK: user — <reason>]`), run **Proportion & YAGNI** plus any triggered re-audit (within the max-1 cap), and then proceed to the ready handoff.
- **On Ready handoff:** Once all Goldfish lenses (and any triggered re-audit) have completed with zero unsettled `ESCALATE` decisions, update `**Status:** Ready (Goldfish verified)` on brain artifacts via `edit_file` with `ArtifactMetadata` set to `UserFacing: true, RequestFeedback: true` and a multi-line `Summary`. Link `[implementation_plan.md](file:///<path-to-implementation_plan.md>)`, state any `not run` reviewer caveats, and instruct that clicking **Proceed** loads the chosen executor via `read_file`: [../wave-exec/SKILL.md](../wave-exec/SKILL.md) (`/wave-exec`, recommended) or [../serial-exec/SKILL.md](../serial-exec/SKILL.md) (`/serial-exec`).

*Completion criterion*: `ESCALATE` halts use `UserFacing: true, RequestFeedback: false` with post-`ESCALATE` resume, and brain artifacts receive `**Status:** Ready (Goldfish verified)` with `UserFacing: true, RequestFeedback: true`, a 3-slash `file:///` plan link, and `read_file` executor links only after all reviews finish.
