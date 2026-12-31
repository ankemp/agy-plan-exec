---
name: brainstorming
description: "Run Socratic /grill-me design interviews for open-ended features, behavior changes, or projects, producing an approved design_spec.md artifact with Strategic Goldfish review before writing-plans."
---

# Brainstorming

Use this skill to clarify *what* the user wants, *why*, and *how* it fits the repository before writing an implementation plan or product code.

- **If everything that matters is already settled and trivial** (e.g., a 1-line tweak), skip brainstorming and just do it.
- **If non-trivial requirements, architecture, or trade-offs are open**, run this interview through `<HARD-GATE>` below.

## 1. Look Before You Ask (`Tier 1 > Tier 2`)

Before your first question in an existing project, ground yourself in this order (delegate to `research` via `invoke_subagent(TypeName="research")` when inspecting `> 2` files; omit `Model` by default, or pass `Model: "flash"` / the user's requested model when the user asks for fast or tiered subagents):

1. **Repo authority & manifests first:** Read `AGENTS.md`, `.agents/rules/*.md`, and stack-matched skills (`.agents/skills/` first, then global skills, following directly linked 1-hop domain references—never loading unrelated stacks), plus relevant manifests (`package.json`, `build.gradle*`, `nx.json`, `tsconfig*`, `pyproject.toml`) to verify pinned versions and boundaries.
2. **Live code, intent-based reuse & peer divergence:** Run targeted `rg`/`git grep` searches by capability/intent across the repo for existing utilities and shared test infrastructure, and inspect referenced code plus **3–5 peers** of the same archetype (running `git log -n 3 --oneline -- <peer-paths>` when patterns diverge) rather than stopping at the first 1–2 alphabetically. Cite concrete `file:symbol` evidence.
3. **Tag unknowns & legacy drift:**
   - Mark unprovable external/runtime assumptions inline with `[UNVERIFIED: <what needs verifying>]` in your notes and `design_spec.md` (state them as plain assumptions in chat).
   - When nearby code conflicts with a Tier 1 rule/skill, record `[LEGACY DRIFT: nearby <file:symbol> does X; <rule/skill> requires Y]` and put fix-as-you-go vs. scoped exclusion on the table instead of copying legacy code.

## 2. The Interview

Bring peer-level **Sharp Grilling Posture**:
- **Critique First:** Surface what is weak, missing, or risky before affirming what works.
- **Strongest counter-argument:** On every non-trivial direction, state the sharpest counter-argument so trade-offs are tested before commitment.
- **Direct technical voice:** State findings and proposals plainly—skip filler and process jargon.

**How to run the conversation:**
- **First message:** In an existing repository (detailed or open-ended request), open with a concise **3–5 bullet Current System Mental Model** citing `file:symbol` anchors plus any constraint, conflict, or cheaper path uncovered (echoing the request's core shape if detailed), invite corrections, and ask the single most impactful unsettled question. In a greenfield project, ask one open question in the user's own terms explaining what the answer changes (echoing the core shape first if given a detailed spec). When brainstorming was not explicitly invoked, close with a 1-line offer to dive straight in if they prefer.
- **One question at a time, open-first on `why`:** Ask a question only when the answer changes what gets built and neither the request nor the repo answers it. Don't steer with option menus until intent (`why`) is clear. Once intent is clear, proposals they can correct often beat raw questions; if they hand you the "how", make sensible calls aligned with the repo and state them plainly.
- **Play back periodically:** Summarize settled parts in plain prose as you go so misunderstandings surface early, separating user decisions from your proposals.
- **Visuals selectively:** Use `generative_ui` (if available; otherwise concise ASCII/Mermaid) only when seeing beats reading—UI layouts, flows, architecture diagrams, or side-by-side options. Keep requirements and trade-offs in plain text.
- **Spikes when cheaper than debating:** When intent or viability is still exploratory, prefer a lightweight throwaway spike over pouring concrete early with heavy specs or rigid abstractions. Keep throwaway spikes inside `<appDataDir>/brain/<conversation-id>/scratch/` (or clean the repo before planning); keeping spike code is a new request that comes back through `<HARD-GATE>`.

### Lay Out Approaches
Before writing `design_spec.md`, lay out **2–3 realistic approaches** in a dedicated message (dropping any that violate Tier 1 rules or constraints), stating **Mechanism, Trade-offs, and Failure Conditions** for each. Prefer **deterministic enforcement** over prose—encode invariants in types, schemas, path/directory boundaries, or existing lint/boundary rules rather than comments or conventions, and when `[LEGACY DRIFT]` or a recurring footgun API appears, weigh fixing the API or boundary directly.

When using `ask_question` for named options:
- On **two-way doors or Tier-1-backed defaults**, put your pick first with `(Recommended)`.
- On **one-way architectural/product forks** (schema, public API, module boundaries, auth/security, `[LEGACY DRIFT]` fix-vs-contain), present options neutrally without `(Recommended)` and state a 1-line **Lean + Flip Condition** (*"Lean A because X; flip to B if Y"*) directly above the widget.

If there is genuinely only one sensible way for a small change, state why alternatives don't fit and write the short `design_spec.md` immediately.

## 3. Size & Split the Work

Classify the work explicitly once the approach is picked:
- **Small change** (single-file tweak, narrow fix, settled approach): write a short `design_spec.md` (1–2 lines per section) straight to `**Status:** Ready` with `**Strategic Audit:** Skipped (Small change)` (`UserFacing: true, RequestFeedback: true`) for approval, skipping Strategic Goldfish.
- **Project** (multi-component, architectural choice, new interface, cross-cutting refactor): write the full `design_spec.md` with `**Strategic Audit:** Pending` and run Strategic Goldfish before asking for approval.
- **Multiple independent subsystems:** Agree on an order and brainstorm one at a time, saving each to `<appDataDir>/brain/<conversation-id>/<slug>-design_spec.md` so specs never overwrite each other.

## 4. The Written Design (`design_spec.md`)

Save strictly as a brain artifact at `<appDataDir>/brain/<conversation-id>/design_spec.md` (or `<slug>-design_spec.md`), keeping workspace git clean, with `**Status:**` and `**Strategic Audit:**` right below the title and these sections:

- `Intent & Why`
- `Authoritative Skills & Rules` (exact paths consulted, including 1-hop delegated references — carried verbatim into `implementation_plan.md`)
- `Behavior & Acceptance Criteria` (concrete observable outcomes, **falsifiable proof an independent verifier can check without follow-up questions**, invariants that must always hold, and key boundary failure modes)
- `Goals, Non-Goals & Anti-Goals` (what would make this a failure even if it technically works)
- `Pre-Review Exclusions & Legacy Drift Decisions` (fix-as-you-go vs. contained/excluded; note explicitly user-confirmed exceptions)
- `Constraints & [UNVERIFIED] Assumptions`
- `Approaches / Alternatives Weighed` (mechanism, trade-offs, Failure Conditions, and rejection reasons)
- `Decided How & Left to Builder`

**Strategic Goldfish (projects only):** Write the initial draft as `**Status:** Draft (strategic review pending)` with `UserFacing: false, RequestFeedback: false`. Read [`../../references/STRATEGIC-REVIEW.md`](../../references/STRATEGIC-REVIEW.md) and execute its full protocol before flipping `**Status:** Ready` (`UserFacing: true, RequestFeedback: true`).

<HARD-GATE>
Do not write product code, scaffold, install dependencies, or start planning until the user approves the brain `design_spec.md` artifact (`**Status:** Ready`, `UserFacing: true, RequestFeedback: true`).

Exceptions: (1) the user opted out of brainstorming, or (2) a user-approved throwaway spike in `<appDataDir>/brain/<conversation-id>/scratch/`.

Once `design_spec.md` is approved, load [`../writing-plans/SKILL.md`](../writing-plans/SKILL.md) via `read_file` and follow it (or proceed directly for a trivial small change if the user asks to skip formal planning).
</HARD-GATE>
