---
name: plan-review
description: Run fresh-context Goldfish reviews (Readiness & Comprehension + Codebase Reality) on an implementation plan.
argument-hint: "[plan]"
disable-model-invocation: true
---

Run an unconditional fresh-context dual Goldfish review on an implementation plan per [`PLAN-REVIEW.md`](../../references/PLAN-REVIEW.md), triage findings in this session (**Elephant**), apply clear fixes, and report execution readiness.

## 1. Resolve Target Plan

Use the supplied `[plan]` path, or default to `<appDataDir>/brain/<conversation-id>/implementation_plan.md`. Inspect the plan header with `read_file` to resolve the absolute `[PLAN_PATH]`, locate `**Spec:**` (`[SPEC_PATH]`) when present, and build `[AUTHORITATIVE_PATHS]` from `## Consulted Skills & Rules` (or `## Authoritative Skills & Rules` extracted from `**Spec:**` when present) plus repo `AGENTS.md` and `.agents/rules/*.md` when present (or `"none listed"` if absent; exclude `design_spec.md` itself from `[AUTHORITATIVE_PATHS]`). If no file exists at the target path, report the missing path and stop.

*Completion criterion*: Target `[PLAN_PATH]` exists and is readable, any `[SPEC_PATH]` is resolved (or confirmed absent), `[AUTHORITATIVE_PATHS]` is assembled (or set to `"none listed"`), or the missing path is reported and the run stops.

## 2. Dispatch Dual Goldfish (Unconditional)

Read [`PLAN-REVIEW.md`](../../references/PLAN-REVIEW.md) and bypass the Adaptive Gate: launch both fresh read-only `research` subagents in parallel in a single turn via `invoke_subagent` with zero chat history or author justification:

1. **Goldfish 1 — Readiness & Comprehension**: `[PLAN_PATH]` + optional `[SPEC_PATH]` only, using the Goldfish 1 prompt template in `PLAN-REVIEW.md`.
2. **Goldfish 2 — Codebase Reality**: `[PLAN_PATH]`, optional `[SPEC_PATH]`, and `[AUTHORITATIVE_PATHS]` + live repository inspection, using the Goldfish 2 prompt template in `PLAN-REVIEW.md`.

Enforce the fail-closed retry and `not run` status rules from `PLAN-REVIEW.md`.

*Completion criterion*: Both Goldfish lenses are dispatched in parallel with resolved paths and recorded as `completed` or explicit `not run` after retry.

## 3. Triage & Report

Compare Goldfish 1's **Paraphrase First** output against the plan's intent before triaging findings (a wrong paraphrase is a plan defect), then classify every finding into `FIX`, `ESCALATE`, or `CONTEST` per `PLAN-REVIEW.md` (comprehension gaps cannot be contested). Output a concise chat report containing:

- **Reviewer Status**: `completed` or `not run` for each Goldfish lens.
- **Goldfish 1 Paraphrase**: verbatim paraphrase from Readiness & Comprehension (or `not run`).
- **Findings**: numbered items grouped `FIX` -> `ESCALATE` -> `CONTEST` (or `LGTM` when both lenses return `LGTM`).

*Completion criterion*: Reviewer Status, Goldfish 1's verbatim paraphrase, and all triaged findings (or dual `LGTM`) are reported in chat.

## 4. Patch, Guard & Re-Audit

Apply clear, non-controversial `FIX` edits to the plan via `edit_file` (or `write_file`), pausing edits that depend on unsettled `ESCALATE` decisions. On brain artifacts, keep `ArtifactMetadata` set to `UserFacing: false` and `RequestFeedback: false` during patching and while any Blocker re-audit is pending—never set `RequestFeedback: true` in the same turn as dispatching a re-audit subagent. After patching:

1. Run the post-fix **Proportion & YAGNI** check from `PLAN-REVIEW.md` so edits tighten contracts without bloating steps.
2. Run at most 1 re-audit, dispatching only the Goldfish lens(es) whose `Blocker` findings were patched. Mark any user-accepted residual risk inline with `[ACK: <reason>]`.

*Completion criterion*: Clear `FIX` edits are applied with `UserFacing: false, RequestFeedback: false`, post-fix Proportion/YAGNI is verified, and at most 1 Blocker re-audit has run and returned.

## 5. Handoff

Once all Goldfish lenses (and any Blocker re-audit) have completed—or when halting on unsettled `ESCALATE` decisions—update the plan's `**Status:**` header line on brain artifacts (adding `**Status:**` below the title if absent, e.g., `Ready (Goldfish verified)` or `Awaiting decisions (ESCALATE)`) via `edit_file` with `ArtifactMetadata` set to `UserFacing: true`, `RequestFeedback: true`, and a multi-line `Summary`. Then link the reviewed plan and state next steps: confirm readiness for `/wave-exec` (recommended) or `/serial-exec`, or list open `ESCALATE` decisions and any `not run` reviewer caveats for the user to settle before execution.

*Completion criterion*: Brain artifacts have their `**Status:**` header updated with `UserFacing: true` and `RequestFeedback: true` only after all review subagents complete, the reviewed plan is linked, and either `/wave-exec` / `/serial-exec` readiness is stated or remaining `ESCALATE` decisions and `not run` caveats are presented to the user.
