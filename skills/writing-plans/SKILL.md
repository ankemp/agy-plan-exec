---
name: writing-plans
description: Write verified implementation_plan.md plans from design_spec.md or /plan requests; triages work type when /plan starts without a spec, then produces Zero-Decision contracts verified with Goldfish review.
---

# Writing Plans

Write bite-sized, **Zero-Decision** implementation plans for Swarm workers. Save strictly to `<appDataDir>/brain/<conversation-id>/implementation_plan.md` (or `<slug>-implementation_plan.md` per subsystem), keeping workspace git clean.

## 1. Entry Triage

- **Proceed directly to Section 2** when an approved `design_spec.md` exists (or the user pointed to one), or when the `/plan` request already specifies settled, bounded requirements.
- **Ask via `ask_question`** when `/plan` starts without a spec and scope or design choices are open-ended:
  - Question: *"What kind of work is this, and how would you like to approach it?"*
  - Options:
    1. `(Recommended) Design spec first, then plan` — Run `/grill-me` (`../brainstorming/SKILL.md`) before planning.
    2. `Direct implementation plan` — Requirements are settled; go straight to `implementation_plan.md`.
    3. `Quick change (no formal plan)` — Exit `writing-plans` and implement directly following repo Tier 1 rules.

## 2. Pre-Draft Recon & Spec Bridge

Before drafting a single task, verify live codebase reality (delegate to `research` via `invoke_subagent(TypeName="research")` when inspecting `> 2` files; omit `Model` by default, or pass `Model: "flash"` / the user's requested model when the user asks for fast or tiered subagents):

1. **Repo authority & manifests:** Read `AGENTS.md`, `.agents/rules/*.md`, stack-matched `.agents/skills/` (+ 1-hop domain references—never loading unrelated stacks), and relevant manifests/scripts (`package.json`, `build.gradle*`, `nx.json`, `tsconfig*`, `pyproject.toml`) to verify pinned versions, module boundaries, and real test/lint/build commands.
2. **Live targets, intent-based reuse & peer divergence:**
   - Read every target `Modify:`/`Delete:` file and verify `Create:` paths do not collide.
   - Before proposing a new helper, base class, module, or test setup, run targeted `rg`/`git grep` searches by capability/intent across the repo to locate existing utilities and shared test infrastructure.
   - Inspect **3–5 peers** across the target directory/repo (running `git log -n 3 --oneline -- <peer-paths>` when patterns diverge) rather than stopping at the first 1–2 alphabetically.
   - Surface any undocumented competing pattern or conflicting repo default explicitly for user confirmation rather than silently copying one sibling; reserve `[LEGACY DRIFT: nearby <file:symbol> does X; <rule/skill> requires Y]` for Tier-1 rule conflicts.
3. **Bridge `design_spec.md` (when present):**
   - Split multi-subsystem specs into separate `<slug>-implementation_plan.md` files.
   - Copy `## Authoritative Skills & Rules` verbatim into `## Consulted Skills & Rules` (adding any newly discovered repo rules/skills/1-hop references).
   - Carry `**Strategic Audit:**` (`Completed`, `Skipped (Small change)`, or `Not run`) from `design_spec.md` into the plan header.
   - Resolve every `Left to Builder` item into concrete task contracts and carry all `Anti-Goals` and constraints into `## Global Constraints`.

## 3. Task Authoring

### Right-Sizing & Verification Archetypes
Fold setup and docs into the task whose deliverable needs them; split only where a reviewer could accept one task while rejecting its neighbor. Match each task's steps to what changes:

- **Executable behavior (`red-green`):** Write failing behavioral test → run to verify red → implement minimal code → run to verify green → commit. For settled, load-bearing invariants (state machines, concurrency, protocols, auth/billing), prefer invariant or property-based checks (or formal/model checks when the repo supports them) over sprawling example matrices; keep exploratory work lightweight until intent settles.
- **Declarative, config, CI, infra, schema, or docs (`edit-validate`):** Omit `- Test:`; specify exact keys/blocks/copy → run native validator, linter, build, or platform check → commit. Never invent synthetic config-parsing tests or test-only dependencies.
- **Pure removal (`prune-verify`):** Prune obsolete tests → delete target files/code and update callers → run zero-reference, build, and existing-suite checks → commit. Never add tombstone tests asserting deleted code stays deleted unless absence is an active ongoing contract.

### Plan Document Header

```markdown
# [Feature Name] Implementation Plan

> **For agentic workers:** Use `/wave-exec` (recommended for disjoint tasks) or `/serial-exec` to implement task-by-task.

**Status:** Draft (verification pending)

**Goal:** [One sentence describing what this builds]

**Architecture:** [2-3 sentences on approach and key boundaries]

**Tech Stack:** [Key technologies/pinned major versions]

**Spec:** [<abs-path-to-design_spec.md> OR None (direct /plan)]

**Strategic Audit:** [<from spec: Completed | Skipped (Small change) | Not run> OR Pending (direct /plan)]

## Requirements (omit when **Spec:** links a design_spec.md)
- [Concrete acceptance criteria, Non-Goals, and Anti-Goals]

## Consulted Skills & Rules
- [Exact paths from spec + repo AGENTS.md, applicable .agents/rules/*.md, stack-matched skills, and 1-hop delegated references — passed verbatim to Goldfish and Swarm workers]

## Global Constraints
- [Project-wide constraints and Anti-Goals — one line each; inherited verbatim by every task]

---
```

### Task Structure

````markdown
### Task N: [Component Name]

**Files:**
- Create: `exact/path/to/new_file.ext`
- Modify: `exact/path/to/existing.ext:123-145`
- Delete: `exact/path/to/obsolete.ext`
- Test: `exact/path/to/test_file.ext` (omit for `edit-validate`)

**Interfaces:** (required on multi-task plans with dependencies; optional on standalone single-task or pure config/docs/removal tasks)
- Consumes: [exact upstream signatures/contracts or ordering dependencies like migrations/shared fixtures]
- Produces: [exact exported names, parameter/return types, or artifacts downstream tasks depend on]

- [ ] **Step 1..K:** Concrete, checkable steps matching the task's archetype (`red-green`, `edit-validate`, or `prune-verify`), naming exact signatures, spec values, real repo verification commands + expected output, and commit message.
````

**Altitude & hygiene:**
- **Zero-Decision (Pinned vs. Worker Discretion):** Pin files, exported interfaces/contracts, spec values, invariants, behavioral assertions, exact config, and verification commands (zero non-decisions such as `TBD` or *"handle edge cases"*); leave internal helper structure and local mechanics to worker discretion within Tier 1 rules, keeping full implementation transcripts (which drift before execution) out of the plan.
- **Deterministic enforcement:** Express invariants through types, schemas, path-enforced boundaries (`depConstraints`, directory/suffix conventions), and lint/build checks rather than prose comments or narrative docs.
- **Skeptical proof:** Verify each task's checks produce falsifiable observable evidence proving the behavior works—and fail if it breaks—rather than passing by accident (e.g., mocked-out assertions or builds that skip the changed target).
- **Boundary scan:** Before finishing, scan for realistic boundary/untrusted-input failure modes and pin any uncovered ones in their owning task; mark unverified assumptions inline with `[UNVERIFIED: ...]`.

## 4. Plan Verification

Follow `rules/AGENTS.md` for `ArtifactMetadata` gating (`UserFacing: false, RequestFeedback: false` until final ready handoff).

1. **Spec-to-Plan Contradiction Check (when `**Spec:**` exists):** Diff the plan against `design_spec.md`. If contradictions or unapproved architectural additions exist, halt with `**Status:** Awaiting decisions (spec contradiction)` (`UserFacing: true, RequestFeedback: false`) until settled.
2. **Adaptive Gate ([`PLAN-REVIEW.md`](../../references/PLAN-REVIEW.md) Section 1):**
   - **Below all thresholds (Small / Routine):** Run a quick inline check covering: (1) all `Modify:`/`Delete:` paths, `Create:` non-collision, and verification commands verified on disk; (2) Tier 1 rules + 1-hop references + intent-based reuse, shared test infrastructure, and peer-pattern alignment; (3) Zero-Decision contracts and type consistency; (4) spec/scope containment (no unrequested redesigns); (5) right-sized, falsifiable verification without bloat. Fix inline and note `/plan-review` is available on demand.
   - **Any threshold met (Substantial):** Read [`PLAN-REVIEW.md`](../../references/PLAN-REVIEW.md) and execute Sections 2–4 (Dual Goldfish dispatch, disk-verified patching, up to 2 convergence re-audits, and chat report).

## 5. Execution Handoff

Only after verification completes with zero unsettled `ESCALATE` items, update `**Status:**` via `edit_file` (`Ready (Goldfish verified)` or `Ready (inline self-review passed)`, plus any `not run` caveat) with `ArtifactMetadata: { UserFacing: true, RequestFeedback: true, Summary }` so the native **Proceed** button renders.

Link [`implementation_plan.md`](file:///<appDataDir>/brain/<conversation-id>/implementation_plan.md). When the user clicks **Proceed** (or confirms execution), load the chosen executor via `read_file` before dispatching Swarm workers (user-invoked skills are hidden from `<skills>`):
- [`../wave-exec/SKILL.md`](../wave-exec/SKILL.md) (`/wave-exec`) — Parallel dependency waves (`workspace: "share"` for concurrent disjoint tasks, `"inherit"` for single-worker waves).
- [`../serial-exec/SKILL.md`](../serial-exec/SKILL.md) (`/serial-exec`) — Sequential task-by-task queue on `workspace: "inherit"`.

Recommend one in a single sentence based on task count and file disjointness, then wait for user confirmation.
