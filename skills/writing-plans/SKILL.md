---
name: writing-plans
description: Write verified implementation_plan.md plans from design_spec.md or /plan requests; triages work type when /plan starts without a spec, then produces Zero-Decision contracts verified with verify-plan.mjs and Goldfish review.
---

# Writing Plans

## Overview

Write implementation plans that satisfy the **Zero-Decision Rule**: assume Swarm workers implement from exact interfaces, spec values, and right-sized verification, closing every `Left to Builder` design, API, schema, and edge-case choice upfront rather than leaving choices open. Document exact file paths, symbol names and signatures (or exact declarative blocks), spec values, and checkable verification in bite-sized tasks. DRY. YAGNI. Right-sized verification. Frequent commits.

**Context:** At execution time, `/wave-exec` automatically provisions isolated `"share"` workspaces for concurrent multi-worker waves (no manual git worktree setup required).

**Save plans to:** `<appDataDir>/brain/<conversation-id>/implementation_plan.md` (using `<slug>-` prefixes when splitting multiple subsystems in one conversation), leaving the workspace git tree clean. Override this path only on explicit user request or an explicit separate workflow.

## Entry Triage

Before researching or authoring a plan, determine whether the work type and scope are already settled:

- **Proceed directly to `## Scope, Spec Bridge & File Structure`** when an approved `design_spec.md` exists in `<appDataDir>/brain/<conversation-id>/` (or the user pointed at a concrete spec), or when the `/plan` request already specifies settled requirements and scope (e.g., a bounded bug fix or clear single-purpose change).
- **Ask straight up via `ask_question`** when `/plan` starts without a spec and the work type, scope, or design choices are open-ended or unclear:
  - Question: *"What kind of work is this, and how would you like to approach it?"*
  - Options:
    1. `(Recommended) Design spec first, then plan` — Run a `/grill-me` interview (`design_spec.md` + Strategic Goldfish) to settle open design choices before writing `implementation_plan.md`.
    2. `Direct implementation plan` — Requirements are settled; go straight to `implementation_plan.md` (`verify-plan.mjs` + Plan Goldfish).
    3. `Quick change (no formal plan)` — Skip planning artifacts and implement directly.
  - Route immediately on the answer:
    - **Design spec first:** Load [`../brainstorming/SKILL.md`](../brainstorming/SKILL.md) via `read_file` and run the interview; return here after `design_spec.md` is approved.
    - **Direct implementation plan:** Continue to `## Scope, Spec Bridge & File Structure`.
    - **Quick change:** Exit `writing-plans` and implement directly following repo Tier 1 rules.

*Completion criterion*: Work type is either already settled (existing spec or bounded `/plan` request) or explicitly chosen via `ask_question` and routed to the matching track.

## Scope, Spec Bridge & File Structure

If `design_spec.md` covers multiple independent subsystems, split them into separate `<slug>-implementation_plan.md` plans—one per subsystem—so each produces working, testable software on its own.

When building from `design_spec.md`, bridge its sections explicitly into the plan:
- Copy every path from `design_spec.md`'s `## Authoritative Skills & Rules` verbatim into `## Consulted Skills & Rules` (plus repo `AGENTS.md`, `.agents/rules/*.md`, and newly scanned domain skills).
- Resolve every `Left to Builder` item into concrete task contracts (`Files`, `Interfaces`, signatures, values, and verification) so single-task workers make zero unstated decisions.
- Carry every `Anti-Goals` item into `## Global Constraints` alongside version floors, dependency limits, naming/copy rules, and platform constraints.

Before defining tasks, map out which files will be created, modified, or deleted and what each one is responsible for:
- Design units with clear boundaries and single responsibilities; prefer focused files you can hold in context at once.
- Files that change together live together (split by responsibility, not technical layer).
- Follow Tier-1-compliant repo patterns; do not unilaterally restructure large files unless a split is part of the plan.

*Completion criterion*: Scope is single-subsystem, `Authoritative Skills & Rules`, `Left to Builder`, and `Anti-Goals` from `design_spec.md` are bridged into concrete plan sections/contracts, and the file layout is locked in.

## Task Authoring

### Task Right-Sizing & Step Granularity

A task is the smallest unit that carries its own verification cycle and is worth a fresh reviewer's gate: fold setup, scaffolding, and documentation into the task whose deliverable needs them, and split only where a reviewer could meaningfully reject one task while approving its neighbor.

**Each step is one action with a checkable result — match the verification archetype to what changes:**
- **Executable behavior added or changed (`red-green`):** Write the failing test → Run to verify it fails → Implement minimal code → Run to verify it passes → Commit. *(Functions, scripts, services, parsers, APIs, state transitions.)*
- **Declarative, config, CI, infra, schema, or docs changes (`edit-validate`):** Apply exact change → Run native validator/linter/build/runtime check → Commit. *(CI YAML, IaC, manifests, config, migrations/schema, docs, prompts/skills/rules, or glue wiring with no new branching logic.)*
- **Pure removal (`prune-verify`):** Prune obsolete tests → Delete target code/files and references → Run reference, build, and existing-suite checks → Commit.

### Plan Document Header

**Every plan MUST start with this header:**

```markdown
# [Feature Name] Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use /wave-exec (recommended) or /serial-exec to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** Draft (verification pending)

**Goal:** [One sentence describing what this builds]

**Architecture:** [2-3 sentences about approach]

**Tech Stack:** [Key technologies/libraries]

**Spec:** [path to the approved brain design doc this plan implements, e.g., `<appDataDir>/brain/<conversation-id>/design_spec.md` when present — the plan argues from the spec, so the spec travels with it; executors pass both]

## Consulted Skills & Rules

[Exact paths copied verbatim from `design_spec.md`'s `## Authoritative Skills & Rules`, plus repo `AGENTS.md`, `.agents/rules/*.md`, and any newly scanned domain skills — or `"none listed"` if absent. Passed as `[AUTHORITATIVE_PATHS]` to `codebase-reality-goldfish` (Goldfish 2).]

## Global Constraints

[Exact project-wide requirements and `Anti-Goals` copied from `design_spec.md` — version floors, dependency limits, naming/copy rules, platform requirements — one line each. Every task implicitly inherits this section.]

## Review Focus

[Up to five (or `'None — checked'`) uncovered input classes or failure modes implied by the spec — one line each, pinned in the owning task via a unit test or native validation/config contract.]

---
```

**Authoring `## Review Focus`:** With `design_spec.md` in front of you, list up to five (or `'None — checked'` if none apply) **boundary-crossing / untrusted input classes or realistic operational failure modes** implied by the spec that no task's verification exercises yet—one line each, naming the condition and expected behavior, most likely first. Skip invariants already enforced by internal callers/types and pathological edge cases; list `'None — checked'` when no realistic boundary gaps remain. For each line listed, pin it in the owning task using that task's archetype: a unit test for `red-green` behavior, or an explicit config/schema contract plus its native validator or runtime check for `edit-validate` changes—never by inventing synthetic config-parsing scripts.

### Task Structure (Executable Behavior — red-green)

````markdown
### Task N: [Component Name]

**Files:**
- Create: `exact/path/to/file.py`
- Modify: `exact/path/to/existing.py:123-145`
- Delete: `exact/path/to/obsolete.py` (when removing files)
- Test: `tests/exact/path/to/test.py` (omit when no test file is touched)

**Interfaces:**
- Consumes: [what this task uses from earlier tasks — exact signatures]
- Produces: [what later tasks rely on — exact function names, parameter and return types. A task's implementer sees only their own task; this block is how they learn neighboring contracts.]

- [ ] **Step 1: Write the failing test**

```python
def test_specific_behavior():
    result = function(input)
    assert result == expected
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest tests/path/test.py::test_name -v`
Expected: FAIL with "function not defined"

- [ ] **Step 3: Implement `function(input: InputType) -> ResultType` in `exact/path/to/file.py`**

One line on the approach when the signature and test leave a choice (library call, data structure); a code block only for an algorithm they do not determine.

- [ ] **Step 4: Run test to verify it passes**

Run: `pytest tests/path/test.py::test_name -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add tests/path/test.py src/path/file.py
git commit -m "feat: add specific feature"
```
````

### Declarative, Config, Infra & Docs Tasks (`edit-validate`)

When a task edits declarative artifacts (CI YAML, IaC, manifests, config, migrations/schema, docs, prompts/skills/rules, or glue wiring with no new branching logic), omit `- Test:` from `**Files:**` and replace Steps 1–5 with:

- [ ] **Step 1: Apply exact change to `exact/path/to/config.yml`** — specify exact keys, blocks, spec values, or copy so the worker makes zero unstated decisions.
- [ ] **Step 2: Validate with native verifier** — run the artifact's native validator, linter, typecheck/build, or dry-run (e.g., `glab ci lint`, `terraform validate`, `ansible-lint`, `agy plugin validate --strict`, schema check) with exact `Expected:` output; when only the target platform can evaluate the change, record an explicit runtime/MR check.
- [ ] **Step 3: Commit**

Match verification to the artifact. Write unit tests for executable code (or when the repository already has an established config-test harness). Never invent synthetic config-parsing scripts, add test-only dependencies (e.g., `js-yaml`), or create new CI test jobs solely to force red-green TDD onto declarative files when a native validator, linter, build, or platform check is the real verifier.

### Removal Tasks (Code, File, or Feature Deletion)

When a task removes code without adding new behavior, replace Steps 1–5 with:

- [ ] **Step 1: Prune obsolete tests** — delete tests specifying the removed behavior and update surviving tests whose expectations changed.
- [ ] **Step 2: Delete target code/files and references** — delete `Delete:` paths and clean up imports/callers in `Modify:` files.
- [ ] **Step 3: Verify clean removal** — run a zero-reference check, build/typecheck, and the affected test suite (`Expected: PASS`).
- [ ] **Step 4: Commit**

Tests specify **active requirements**, not deletion history. Add an absence test only when absence is an ongoing contract (security/privacy boundary, explicit `404`/`410`/error contract, or lint/architecture rule)—never add a **tombstone test** just to assert deleted code stays deleted.

### What a Step Contains

A step is done when the implementer can write exactly one reasonable thing from it:
- **Test step (`red-green` tasks):** exact test name and assertions as code, using exact spec values.
- **Code / change step:** exact signature (name, parameters, return type) or exact declarative keys/blocks, target file, and spec values; include a body only for an algorithm not determined by the signature and tests, or exact fixed copy/config.
- **Verification step:** exact command (test runner, native validator, linter, or build) and expected passing output.
- **Cross-task reference:** rely on the earlier task's `Interfaces` block rather than repeating its code.
- **Unverified assumptions:** mark unverified external contracts or runtime assumptions inline with `[UNVERIFIED: <what needs verifying>]`. Annotate or replace with `[ACK: user — <reason>]` strictly after an explicit user turn accepting the risk—never author `[ACK: user — ...]` prior to user confirmation.

Avoid both transcripts (a plan longer than the code it describes) and non-decisions ("TBD", "handle edge cases", "add appropriate validation", or undefined symbols).

*Completion criterion*: Every task has concrete `Files`, `Interfaces` (`Consumes`/`Produces`), checkable steps (5-step red-green, 3-step edit-validate, or 4-step prune-verify), `Review Focus` items pinned via right-sized verification, and zero `TBD` or `Left to Builder` gaps.

## Plan Verification

Govern brain artifact visibility strictly by this state table across drafting, checks, halts, and handoff:

| Plan State | `ArtifactMetadata` | Behavior & Transitions |
| --- | --- | --- |
| `Draft (verification pending)` / in-review `FIX` edits / pending re-audit | `UserFacing: false, RequestFeedback: false` | Keeps **Proceed** hidden while drafting, patching, running `verify-plan.mjs`, or awaiting Goldfish / re-audit subagents (never set `RequestFeedback: true` in the same turn as dispatching a review or re-audit subagent). |
| `Awaiting decisions (spec contradiction \| ESCALATE \| missing spec/authority)` | `UserFacing: true, RequestFeedback: false` | Surfaces the plan for user review without rendering **Proceed**. **Post-`ESCALATE` / contradiction resume:** once the user replies, flip back to `UserFacing: false, RequestFeedback: false`, apply user decisions (tagging confirmed risks `[ACK: user — <reason>]`) + paused `FIX` edits, run **Proportion / YAGNI** + any required re-audit, then proceed to Execution Handoff. |
| `Ready (Goldfish verified)` / `Ready (inline self-review passed)` (or `not run` caveat) | `UserFacing: true, RequestFeedback: true` (+ multi-line `Summary`) | Final handoff edit **only** after all checks and re-audits complete, surfacing the native **Proceed** button. |

### 1. Spec-to-Plan Contradiction Check (zero-subagent, when `**Spec:**` exists)

Diff `implementation_plan.md` against `design_spec.md` directly in this session:
- **Contradictions:** Quote both statements. Never silently revert the plan to match the spec—deeper code reading during `/plan` may mean the plan is right and the spec is stale.
- **Architectural Additions:** Surface new dependencies, module boundaries, or external interfaces absent from the spec.

If any conflict or unapproved addition exists, halt before `verify-plan.mjs`/Goldfish by setting `**Status:** Awaiting decisions (spec contradiction)` (`UserFacing: true, RequestFeedback: false`, multi-line `Summary`), present the conflicts, and run the resume transition above once settled.

### 2. Deterministic Pre-Gate Check (`verify-plan.mjs`)

Resolve [`verify-plan.mjs`](../../scripts/verify-plan.mjs) relative to this loaded `SKILL.md` path and run:

```bash
node "<resolved-script-path>" "<PLAN_PATH>" --cwd "<repo-root>"
```

- **Exit `0` (`ok: true`):** Read `result.authoritativePaths` (which merges `## Consulted Skills & Rules` with repo `AGENTS.md` and `.agents/rules/*.md`) as `[AUTHORITATIVE_PATHS]` and `result.adaptiveGate` for Step 3.
- **Exit `1` (`ok: false`):** Patch structural errors (`missingPaths`, `invalidLineRanges`, `tasksMissingInterfaces`, `missingAuthoritativePaths`, missing `specPath`, or zero tasks) inline (`UserFacing: false, RequestFeedback: false`) and re-run until `ok: true` (or halt on `Awaiting decisions` with `UserFacing: true, RequestFeedback: false` if a concrete `specPath` or authoritative path is missing on disk).
- **Exit `2` or runtime failure:** Record `verify-plan.mjs not run` and fall back to manual Adaptive Gate evaluation in [`PLAN-REVIEW.md`](../../references/PLAN-REVIEW.md).

### 3. Adaptive Gate & Verification Tier

Evaluate `result.adaptiveGate` (`>= 3` tasks, `>= 2` non-test files, or any `[UNVERIFIED]` tag) plus the semantic signals in [`PLAN-REVIEW.md`](../../references/PLAN-REVIEW.md) (public API/schema/migration changes, concurrency/async/shared-state logic, or single-file security/auth/billing/infra):

- **Small / Routine Plans (below all Adaptive Gate thresholds):** Run the 5-point inline self-review checklist yourself (1. **Spec coverage**, 2. **Step scan** / Zero-Decision check, 3. **Type consistency**, 4. **Review Focus** — up to five realistic boundary risks or `'None — checked'`, 5. **Proportion** & right-sized verification (no defensive/test bloat, tombstone, or synthetic config tests)), fix issues inline, and note in the handoff that `/plan-review` is available on demand.
- **Substantial Plans (any Adaptive Gate threshold met):**
  1. Run a quick inline pass on **Spec coverage** and **Review Focus**.
  2. Read [`PLAN-REVIEW.md`](../../references/PLAN-REVIEW.md) and dispatch both isolated Goldfish agents in parallel via `invoke_subagent` (`TypeName="plan-readiness-goldfish"` and `TypeName="codebase-reality-goldfish"`), passing `[PLAN_PATH]` and `[SPEC_PATH]` (when present) to both, and `[AUTHORITATIVE_PATHS]` (from `verify-plan.mjs` / `## Consulted Skills & Rules` plus repo `AGENTS.md` and `.agents/rules/*.md`, excluding `design_spec.md`) to `codebase-reality-goldfish`, enforcing fail-closed retry and `not run` handling.
  3. Inspect `plan-readiness-goldfish`'s `Paraphrase First` output before findings triage (a wrong or incomplete paraphrase is a defect even on `LGTM`), then classify every finding (`FIX`, `CONTEST`, `ESCALATE`) per `PLAN-REVIEW.md` and apply verified material `FIX` edits inline (never unilaterally `CONTEST` a `[Blocker]`, never silently `FIX` an inflated/speculative `[Blocker]` with defensive padding—`ESCALATE` it instead—and never author `[ACK: user — ...]` before an explicit user turn).
  4. Re-run **Proportion / YAGNI** after applying fixes.
  5. Cap re-audits at **at most 1 re-audit**, dispatching only the lens(es) whose `[Blocker]` (or `>= 3` `[Major]`) findings were patched (zero unapproved `CONTEST` carryover; escalate on any fix-reversion oscillation per `PLAN-REVIEW.md`).
  6. If `ESCALATE` decisions remain unsettled, halt with `**Status:** Awaiting decisions (ESCALATE)` (`UserFacing: true, RequestFeedback: false`) and apply the post-`ESCALATE` resume transition once answered.

*Completion criterion*: Contradiction Check, `verify-plan.mjs` (or explicit `verify-plan.mjs not run` fallback), and either inline self-review or `plan-readiness-goldfish` + `codebase-reality-goldfish` review (plus at most 1 re-audit and any post-`ESCALATE` resume) have completed cleanly.

## Execution Handoff

Only after verification completes, update the plan's `**Status:**` header line via `edit_file` (e.g., `Ready (Goldfish verified)` or `Ready (inline self-review passed)`, plus any `not run` caveat) with `ArtifactMetadata: { UserFacing: true, RequestFeedback: true }` and a multi-line `Summary` so the native **Proceed** button appears cleanly.

Link [`implementation_plan.md`](file:///<appDataDir>/brain/<conversation-id>/implementation_plan.md) for your human partner to read. Summarize any `CONTEST` calls or `not run` reviewer status above the execution choice; when only inline self-review ran, mention that `/plan-review` is available on demand.

Because `/wave-exec` and `/serial-exec` set `disable-model-invocation: true`, their metadata is absent from `<skills>` when **Proceed** is clicked. When your human partner clicks **Proceed** (or confirms execution), load the chosen executor via `read_file` before dispatching Swarm workers:
- [`../wave-exec/SKILL.md`](../wave-exec/SKILL.md) (`/wave-exec`) — Dispatches native Swarm workers in dependency waves, provisioning isolated `"share"` workspaces for concurrent multi-worker waves (and `"inherit"` for single-worker waves) and gating integration after each wave. Best when multiple tasks can run in parallel with disjoint `Files` sets.
- [`../serial-exec/SKILL.md`](../serial-exec/SKILL.md) (`/serial-exec`) — Dispatches one native Swarm worker per task in sequence on the parent working copy (`workspace: "inherit"`), with each worker committing its own task changes cleanly. Best when tasks are tightly coupled or touch overlapping files.

Recommend one of the two in a single sentence based on task count and whether their `Files` sets are disjoint.

*Completion criterion*: `**Status:** Ready (...)` is updated with `UserFacing: true, RequestFeedback: true`, the plan is linked via 3-slash `file:///`, executor choice (`../wave-exec/SKILL.md` or `../serial-exec/SKILL.md`) is presented with `read_file` loading instructions for **Proceed**, and execution waits for user confirmation.
