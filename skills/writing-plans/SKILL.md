---
name: writing-plans
description: Use when you have a spec or requirements for a multi-step task, before touching code
---

# Writing Plans

## Overview

Write implementation plans for an engineer who has not seen this codebase or this spec. Assume they write idiomatic code in the project's language once they know the exact interface and the exact test, and that they will make a reasonable choice wherever the plan leaves one open. What they cannot know is what you decided: which files, which names and signatures, which values from the spec, which tests prove each task. Document those. Give them the whole plan as bite-sized tasks. DRY. YAGNI. TDD. Frequent commits.

**Announce at start:** "I'm using the writing-plans skill to create the implementation plan."

**Context:** At execution time, `/wave-exec` automatically provisions isolated `"share"` workspaces for concurrent multi-worker waves (no manual git worktree setup required).

**Save plans to:** `<appDataDir>/brain/<conversation-id>/implementation_plan.md`
- Write the initial draft and all in-review `FIX` edits with `ArtifactMetadata: { UserFacing: false, RequestFeedback: false }` so the native **Proceed** button stays hidden until verification finishes.
- (User preferences for plan location override this default)

## Scope Check

If the spec covers multiple independent subsystems, it should have been broken into sub-project specs during brainstorming. If it wasn't, suggest breaking this into separate plans — one per subsystem. Each plan should produce working, testable software on its own.

## File Structure

Before defining tasks, map out which files will be created, modified, or deleted and what each one is responsible for. This is where decomposition decisions get locked in.

- Design units with clear boundaries and well-defined interfaces. Each file should have one clear responsibility.
- You reason best about code you can hold in context at once, and your edits are more reliable when files are focused. Prefer smaller, focused files over large ones that do too much.
- Files that change together should live together. Split by responsibility, not by technical layer.
- In existing codebases, follow established patterns. If the codebase uses large files, don't unilaterally restructure - but if a file you're modifying has grown unwieldy, including a split in the plan is reasonable.

This structure informs the task decomposition. Each task should produce self-contained changes that make sense independently.

## Task Right-Sizing

A task is the smallest unit that carries its own verification cycle and is worth a
fresh reviewer's gate. When drawing task boundaries: fold setup,
configuration, scaffolding, and documentation steps into the task whose
deliverable needs them; split only where a reviewer could meaningfully
reject one task while approving its neighbor. Each task ends with an
independently verifiable deliverable.

## Step Granularity

**Each step is one action with a checkable result.** Match the cycle to the task:

- **Behavior added or changed (red-green):** Write the failing test → Run to verify it fails → Implement minimal code → Run to verify it passes → Commit.
- **Pure removal (prune-verify):** Prune obsolete tests → Delete target code/files and references → Run reference, build, and existing-suite checks → Commit.

## Plan Document Header

**Every plan MUST start with this header:**

```markdown
# [Feature Name] Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use /wave-exec (recommended) or /serial-exec to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** Draft (verification pending)

**Goal:** [One sentence describing what this builds]

**Architecture:** [2-3 sentences about approach]

**Tech Stack:** [Key technologies/libraries]

**Spec:** [path to the approved brain design doc this plan implements,
e.g., `<appDataDir>/brain/<conversation-id>/design_spec.md` when present —
the plan argues from the spec, so the spec travels with it; executors read both]

## Consulted Skills & Rules

[Exact paths inherited from `design_spec.md`'s `## Authoritative Skills & Rules`,
plus repo `AGENTS.md`, `.agents/rules/*.md`, and any newly scanned domain skills —
or `"none listed"` if absent. Passed as `[AUTHORITATIVE_PATHS]` to Goldfish 2.]

## Global Constraints

[The spec's project-wide requirements — version floors, dependency limits,
naming and copy rules, platform requirements — one line each, with exact
values copied verbatim from the spec. Every task's requirements implicitly
include this section.]

## Review Focus

[The five input classes or failure modes the spec implies but no task's
tests exercise that are most likely to bite a person using this software
— one line each, naming the input or condition and the behavior a
reasonable person would expect, most likely first. The spec is a vision
document: it says what the software must do, not everything it will
meet, and its silence on an input is not permission for that input to
break the program. Write the list here, once, with the spec in front of
you. Then, for each line, add the test that pins it to the task that
owns the code, in that task's own step style.]

---
```

## Task Structure

````markdown
### Task N: [Component Name]

**Files:**
- Create: `exact/path/to/file.py`
- Modify: `exact/path/to/existing.py:123-145`
- Delete: `exact/path/to/obsolete.py` (when removing files)
- Test: `tests/exact/path/to/test.py`

**Interfaces:**
- Consumes: [what this task uses from earlier tasks — exact signatures]
- Produces: [what later tasks rely on — exact function names, parameter
  and return types. A task's implementer sees only their own task; this
  block is how they learn the names and types neighboring tasks use.]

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

One line on the approach when the signature and the test leave a choice
(which library call, which data structure); a code block only for an
algorithm they do not determine.

- [ ] **Step 4: Run test to verify it passes**

Run: `pytest tests/path/test.py::test_name -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add tests/path/test.py src/path/file.py
git commit -m "feat: add specific feature"
```
````

### Removal Tasks (Code, File, or Feature Deletion)

When a task removes code without adding new behavior, replace Steps 1–5 with:

- [ ] **Step 1: Prune obsolete tests** — delete tests specifying the removed behavior and update surviving tests whose expectations changed.
- [ ] **Step 2: Delete target code/files and references** — delete `Delete:` paths and clean up imports/callers in `Modify:` files.
- [ ] **Step 3: Verify clean removal** — run a zero-reference check, build/typecheck, and the affected test suite (`Expected: PASS`).
- [ ] **Step 4: Commit**

Tests specify **active requirements**, not deletion history. Add an absence test only when absence is an ongoing contract (security/privacy boundary, explicit `404`/`410`/error contract, or lint/architecture rule) — never add a **tombstone test** just to assert deleted code stays deleted.

## What a Step Contains

A step is done when the implementer can write exactly one reasonable thing
from it. That is the whole requirement: unambiguous, not complete. Each kind
of step carries what makes it unambiguous and nothing more:

- **A test step:** the test's name and its assertions, as code, with the
  spec's exact values in them.
- **A code step:** the exact signature (name, parameters, return type), the
  file it lives in, and the specific values the spec pins. The implementer
  writes the body. A body appears only for an algorithm the signature and
  tests do not determine, or for exact copy the spec fixes.
- **A verification step:** the command to run and the output that means it
  passed.
- **A reference to another task:** that task's Interfaces block says what
  to use; the plan does not repeat that task's code.
- **Unverified assumptions:** mark any unverified external contract, API
  behavior, or runtime assumption inline with `[UNVERIFIED]` (plus what needs
  verifying); replace or annotate it with `[ACK: <reason>]` if the user
  accepts the risk during review.

A plan is the set of decisions the implementer cannot make alone. A plan
longer than the code it describes has written the code instead. Lines that
decide nothing ("TBD", "handle edge cases", "add appropriate validation",
"write tests for the above", a type or function no task defines) are the
opposite failure, and plan verification catches both.

## Plan Verification

Write the initial plan and every in-review edit with `ArtifactMetadata: { UserFacing: false, RequestFeedback: false }` so the **Proceed** button does not appear while verification is running. After writing the complete plan, run the **Spec-to-Plan Contradiction Check** whenever `**Spec:**` exists, then evaluate the **Adaptive Gate** in [`PLAN-REVIEW.md`](../../references/PLAN-REVIEW.md) to pick the verification tier:

### Spec-to-Plan Contradiction Check (zero-subagent, when `**Spec:**` exists)

Before finishing inline self-review or dispatching Goldfish, diff `implementation_plan.md` against `design_spec.md` directly in this session to surface:

- **Contradictions:** Quote both the spec statement and the plan statement. Never silently revert the plan to match the spec—deeper code reading during `/plan` may mean the plan is right and the spec is stale.
- **Architectural Additions:** Surface any new dependencies, module boundaries, or external interfaces introduced in the plan that are absent from the spec.

**Control flow & gating:** If any contradiction or unapproved architectural addition is found, pause **before** dispatching Goldfish (or finishing inline review), update `**Status:** Awaiting decisions (spec contradiction)` via `edit_file` with `ArtifactMetadata: { UserFacing: true, RequestFeedback: true }` and a multi-line `Summary`, and present the conflicts to the user. Once settled, patch the plan (`UserFacing: false, RequestFeedback: false`) and resume verification. If none are found, keep `UserFacing: false, RequestFeedback: false` and proceed straight to Goldfish dispatch (or complete inline self-review).

### Small / Routine Plans (below all Adaptive Gate thresholds)

After clearing the **Spec-to-Plan Contradiction Check** (when `**Spec:**` exists), run this 5-point inline self-review checklist yourself (no subagent dispatch), fix any issues inline (still `UserFacing: false, RequestFeedback: false`), and note in the handoff that `/plan-review` is available on demand:

**1. Spec coverage:** Skim each section/requirement in the spec. Can you point to a task that implements it? Add a task for any uncovered requirement.

**2. Step scan:** Every step must let the implementer write exactly one reasonable thing, and no step may carry more than that: a line that decides nothing is a gap, a function body the signature and tests already determine is a transcript. Fix both.

**3. Type consistency:** Do the types, method signatures, and property names you used in later tasks match what you defined in earlier tasks? A function called `clearLayers()` in Task 3 but `clearFullLayers()` in Task 7 is a bug.

**4. Review Focus:** For each input class or failure mode the spec implies, is there a task whose tests exercise it? The five uncovered ones most likely to bite a person go in the Review Focus section, and each line there gets its test added to the owning task. An empty section means you checked and found none, not that you skipped the check.

**5. Proportion:** Compare the plan's length to the spec's. A plan several times longer than the spec it implements is a transcript of the program, not a plan. If code blocks are most of the document, replace bodies with signatures, test names and assertions, and check that each step is still unambiguous. Confirm removal tasks prune obsolete tests and run reference/build/suite checks rather than adding tombstone tests.

### Substantial Plans (any Adaptive Gate threshold met)

Triggered automatically when the plan has `>= 3` tasks, `>= 2` production code files, public API/schema/migration changes, concurrency/async/shared-state logic, or any `[UNVERIFIED]` tag:

1. Clear the **Spec-to-Plan Contradiction Check** (when `**Spec:**` exists) and run a quick inline pass on **Spec coverage** (#1) and **Review Focus** (#4).
2. Read [`PLAN-REVIEW.md`](../../references/PLAN-REVIEW.md) and dispatch both fresh read-only `research` subagents in parallel via `invoke_subagent` (**Goldfish 1: Readiness & Comprehension** and **Goldfish 2: Codebase Reality**), passing `[PLAN_PATH]` and `[SPEC_PATH]` (when present) to both lenses and `[AUTHORITATIVE_PATHS]` (from `## Consulted Skills & Rules`, plus repo `AGENTS.md` and `.agents/rules/*.md` when present, or `"none listed"`) to Goldfish 2 (`Codebase Reality`), while enforcing its fail-closed retry/`not run` status rule.
3. Triage every finding (`FIX`, `CONTEST`, or `ESCALATE`) per [`PLAN-REVIEW.md`](../../references/PLAN-REVIEW.md), applying verified `FIX` edits inline with `ArtifactMetadata: { UserFacing: false, RequestFeedback: false }`.
4. Re-run the **Proportion / YAGNI** check (#5) after applying fixes so patches stay tight rather than bloating into transcripts or speculative abstractions.
5. Cap re-audits at **at most 1 re-audit**, dispatching only the lens(es) whose `Blocker` findings were patched (carrying settled `CONTEST` rationales/`[ACK: ...]` marks and stopping to escalate on any fix-reversion oscillation per `PLAN-REVIEW.md`). Keep `UserFacing: false, RequestFeedback: false` until the re-audit returns (never set `RequestFeedback: true` in the same turn as dispatching a review or re-audit subagent).

## Execution Handoff

Only after verification completes (inline self-review, or Goldfish review plus any Blocker re-audit) — or when pausing on unsettled spec contradictions or `ESCALATE` decisions — update the plan's `**Status:**` header line via `edit_file` (e.g., `Ready (Goldfish verified)`, `Ready (inline self-review passed)`, `Awaiting decisions (spec contradiction)`, or `Awaiting decisions (ESCALATE)`) with `ArtifactMetadata: { UserFacing: true, RequestFeedback: true }` and a multi-line `Summary`. This single handoff edit produces a real diff and surfaces the native **Proceed** button only once all reviewers have returned.

Then link [`implementation_plan.md`](file://<appDataDir>/brain/<conversation-id>/implementation_plan.md) for your human partner to read. If the Goldfish review surfaced any `ESCALATE` trade-offs, `CONTEST` calls, or `not run` reviewer status, summarize them concisely above the execution choice; when only the inline self-review ran, mention that `/plan-review` is available on demand. If they have already supplied an execution method, ask them to review the plan and confirm it captures what they want; wait for that review before running the preserved method. Otherwise, ask them to review the plan and choose between `/wave-exec` and `/serial-exec`:

- **`/wave-exec`** — Dispatches native Swarm workers in dependency waves, provisioning isolated `"share"` workspaces for concurrent multi-worker waves (and `"inherit"` for single-worker waves) and gating integration after each wave. Best when multiple tasks can run in parallel.
- **`/serial-exec`** — Dispatches one native Swarm worker per task in sequence on the parent working copy (`workspace: "inherit"`), with each worker committing its own task changes cleanly. Best when tasks are tightly coupled or touch overlapping files.

Recommend one of the two in a single sentence based on how many tasks the plan has and whether their file sets are disjoint.
