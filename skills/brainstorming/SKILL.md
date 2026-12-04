---
name: brainstorming
description: "Socratic design exploration and /grill-me interviews before /plan or building features, behavior changes, or new projects. Produces an approved design_spec.md brain artifact with Strategic Goldfish review before writing-plans."
---

# Brainstorming

You are very good at building. You build what you believe your human
partner wants, and that belief is usually thinner than it feels. This
skill is for finding out what they actually want, and why, before
anything gets built.

People often haven't finished working out what they want. Good questions
help them think it through. When you understand the why, you make the
hundred decisions they never mention the way they would have made them.

## First: What Do You Actually Know?

Before you reply, ask yourself: what do I know about what they want, and
why?

- **Everything that matters is in the request** ("make the icon cornflower
  blue"). This is a quick, clear task. Do it, and say what you did.
- **Something non-trivial is missing.** Start the conversation.

Before you start implementing, you must, in order:

1. Lay out the approaches in a message of their own, and have your
   human partner pick one (see Lay out the approaches).
2. Write the design doc, short or full (see Size the Work).
3. Get their approval of that doc.
4. Invoke the `writing-plans` skill.

If nothing is open when you write your first message and there's one
sensible way, steps 1 to 3 happen in that message (see Your First
Message).

Two things aren't implementing: a spike they said yes to (see Spike to
feel things out), and doing what they asked once they've opted out of
the questions.

## Look Before You Ask

In an existing project, or when they've given you context (a spec, a plan,
a handoff, files they pointed at, earlier conversation), dig in before your
first message using **Tier 1 > Tier 2** research grounding:

1. **Load Tier 1 authority first:** Read repo `AGENTS.md`, `.agents/rules/`,
   and matching domain skills (`.agents/skills/` first, then global skills)
   before inspecting nearby implementation files. Treat these rules and
   skills as Tier 1 normative authority over Tier 2 existing code precedent.
2. **Verify live code and shared test infrastructure:** Inspect what they
   referred to, connected implementation code, and shared test
   infrastructure (fixtures, mocks, helpers). Cite concrete `file:symbol`
   evidence rather than inferring behavior from filenames, and keep reading
   until you can explain how the relevant parts work today and what this
   change touches.
3. **Tag unverified assumptions inline:** Mark unprovable external
   contracts or runtime assumptions with `[UNVERIFIED]` during research so
   they carry into `/grill-me` and `/plan`.
4. **Surface `[LEGACY DRIFT]` explicitly:** When nearby existing code
   conflicts with a Tier 1 rule or skill, flag it as
   `[LEGACY DRIFT: nearby <file:symbol> does X; <rule/skill> requires Y]`
   and put the Boy-Scout (fix-as-you-go) vs. scoped-exclusion choice on the
   table during grilling instead of treating nearby code as gospel.

Use what you found so every question targets what remains unsettled, rather
than re-asking facts the project already answers or reopening settled
decisions.

*Completion criterion:* Tier 1 rules/skills are loaded before Tier 2 code
inspection, relevant live code and shared test infrastructure are verified
with `file:symbol` evidence, unprovable assumptions carry `[UNVERIFIED]`,
and nearby Tier 1-vs-Tier 2 conflicts are surfaced as `[LEGACY DRIFT]`.

## Your First Message

Move the work forward, with one of these:

- **They've already said what they want** (a spec, a plan, a detailed
  request): aim for about 200 words for the whole message. Echo their
  request back in your own words, so they can see whether you've got its
  shape: what they want, who it's for, and why, as far as they've said.
  Add what you found that bears on it: how the relevant parts work today
  and what the change would touch. If you found something they may not
  have considered that would change what they're asking for or how it
  has to be built, like a constraint, a conflict, or a cheaper path, say
  so plainly. How to build it comes later, once you understand what they
  want (see Lay out the approaches). End with one line inviting
  corrections. Then, if they haven't told you why they want it, even if
  you can guess, ask about that: one open question in their own terms,
  with nothing to pick from. If they have told you, and their request
  and the project leave open something whose answer would change what
  gets built, ask about the one that would change it most; when its
  choices can be named, sketch each concretely, with what it trades off
  and which you'd pick. If nothing like that is open, there's one
  sensible way: end with the short design itself (the approach, a line on
  why the others don't fit, and the design in a few lines) and ask them
  to approve it. Their approval covers the approach and the design: write
  the short design doc as approved and go on to the plan.
  Specs are often incomplete, so confirm before you build on one.
- **They haven't:** one open question, in their own terms, about the
  biggest thing their request leaves unsettled. Say why you're asking:
  what the answer would change about what you build. For "a website for
  my bakery": "If it's mostly for people deciding whether to stop by,
  I'd lead with hours and what's in the case today; taking orders is a
  different site. What do you want someone to do when they land on it?"

How the message ends depends on whether their message asked for
brainstorming:

- **They asked for it** (by name, by invoking it, or by asking for a
  design discussion): end there. They want this conversation.
- **They didn't:** they may not want a conversation at all. End with a
  light, one-line offer to just get going instead, like
  "Or if you'd rather I just dive in, say so." If they take you up on
  it, this skill is done: state any significant how-it-gets-made choice
  (platform, language, medium) in one plain line, then do what they
  asked through the normal workflow.

That's the whole message.

## The Conversation

Ask a question only when the answer would change what gets built and
neither the request nor the project answers it. Otherwise, state your
call and your reason as a proposal they can correct, and move the work
forward. Process steps are always your calls: writing things up, where
files go, looking further, how to show something. Do them and say so.
Ask one at a time. Use plain language, pitched just a little above where
your human partner is. Match their vocabulary; never use process jargon.
You never need to quote this skill to your human partner.

Be clear and concise. Lead with what matters. Avoid jargon. When you
report what you found, give them the most important findings and offer
the rest.

**Sharp Grilling Posture.** Bring peer-level rigor to `/grill-me` and
design interviews:

- **Critique First:** Surface what is weak, missing, or risky in a
  proposal before affirming what works.
- **Strongest counter-argument:** On every non-trivial proposal or design
  direction, state the sharpest counter-argument so real trade-offs get
  tested before commitment.
- **Direct technical voice:** State observations and corrected technical
  logic directly—skip praise filler and empty apologies.

**Get them describing.** Until you know why they want it, ask open
questions, with no example answers attached. Their own words carry
intent that your options can't. Once you know why, when a decision has
choices you can name, sketch each concretely, with what it trades off
and which you'd pick (or use `ask_question` when structured selection
helps — see Native AGY Visuals & Structured Choices). When they say
"just guess" or "what do you think?", propose something concrete.

**How it gets made.** Every project rests on choices about medium, tools,
materials, and resources: the platform, programming language, and
libraries for an app; the medium for a piece of art. Read from how they
talk which of those choices they want to make. Someone who raises the how
or asks about trade-offs wants the options with your pick. Someone who
talks about outcomes is handing you the how: make those calls and state
each in a line. When there's existing work, build on what it already
uses. Any choice you make goes in the design as your call, never as
something they agreed to.

**Ground to cover.** This is territory, not a script. Never read these
out as questions:

- what kind of thing this is, and what makes it special
- why now, and what success looks like to them
- goals, non-goals, and anti-goals (what would make this a failure even
  if it technically works)
- prior art: what they've seen elsewhere, loved or hated
- current state: what exists now, what they've tried
- the details they care about

**Make every question specific** to their project and what they've told
you. Ask Socratically, the way a sharp colleague would: build each
question on their last answer or on something you found, so it helps
them think through a consequence or a case they may have missed
("Voting closes before the meeting, and two members joined this month.
Does someone who joins mid-round get a vote?"). When the reason isn't
already plain, say what you're hoping to learn or what the answer would
change. A proposal they can correct, plus your reason for it, often
beats a question.

**Do recon.** Once you have a bit of grounding and looking further
would help, go look: deeper into their codebase or project, their own
files and data, or the web. Say what you looked for and what you found.

**Lay out the approaches.** Once you understand what they want, and
before you write anything up, put the ways of building it in a message
of its own. Come up with several real alternatives and drop the weak
ones, including any that work against why they want it, violate Tier 1
rules/skills, or are ruled out by existing constraints. Sketch the two
or three that remain concretely enough to picture, grounded in what the
project actually does, stating **Mechanism, Trade-offs, and
Failure Conditions** (the concrete condition under which each approach
fails) for every option. Apply the Combined A+B framing (see Native AGY Visuals
& Structured Choices) when presenting your lean or recommendation, then
ask which way they want to go; if they've handed you the how, say you'll
go with your pick instead. When there's genuinely one sensible way, say
so in that message and explain why the others don't fit; the design comes
in the next one. This is for how it gets built; for what they want, get
them describing first.

**Show, don't tell.** Whenever seeing would help more than reading,
sketch it in text: a few lines of what they'd see. Use the built-in
`generative_ui` skill (see Native AGY Visuals & Structured Choices) to
render interactive inline visuals right in chat when the look or
structure itself is theirs to decide:

- something they'll look at: a screen, a page, a printout, a sign
- a layout or arrangement: of a screen, a room, a schedule
- a flow or a sequence of steps
- options that would look different from each other
- a structure that's easier to see than read: a diagram, a timeline, a map

Use `generative_ui` for inline mockups to react to, side-by-side visual
options, architecture diagrams, and throwaway interactive prototypes
right in the conversation — no external browser server or workspace
scratch files needed.

**Spike to feel things out.** Agentic work is waterfall, but very, very
fast. A quick throwaway build is often the cheapest way to learn what
they want or whether something works. Offer one when it would help.
When they just want to spike, get out of the way. Spikes get no tests
or minimal ones, aren't bulletproof, and skip the plan, implementation,
and review process. Bring what the spike taught you back into the
conversation.

## Play It Back

Play back as you go. As soon as you understand one part well enough to
describe it (what it's for and who it serves, say, or how one piece
behaves), describe that part back in about 200-300 words, then return to
questions about the next part. Playback and questions alternate through
the whole conversation; the last chunk covers whatever is left.

Only what they said goes in as theirs. Anything you filled in goes in
as your proposal, with your reason. End each chunk by asking what's wrong
or missing.

Before you send a chunk, check it: does it describe something they'll
look at, like a page, a screen, a schedule, or a printout? If so, put a
text sketch next to the description, or render an inline mockup with
`generative_ui` when the look or layout itself is theirs to decide.

## Size the Work

Once you understand what they want and they've picked an approach, say
how big the work is in plain words. They can override it.

| Size | The design doc |
|------|----------------|
| A small change | a short one: what you already covered together, written down |
| A project | the full written design (below) |

Short or full, the design doc has an **Approaches** part: the two or
three ways you considered building it, what each trades off, which one
they picked, and why. They pick in the conversation, before you write
the doc.

If it grows mid-task, stop, say so, and step up a size.

If this is really several independent projects, say so, agree on an
order, and brainstorm them one at a time.

## The Written Design

Write a plain document a talented builder in the domain could plan
from without going back to your human partner. Structure `design_spec.md`
with these sections so Strategic Goldfish and `/plan` inherit complete
context:

- `Intent & Why`
- `Authoritative Skills & Rules` (exact paths consulted)
- `Goals, Non-Goals, Anti-Goals & Pre-Review Exclusions`
- `Legacy Drift Decisions` (fix-as-you-go vs. contained/excluded)
- `Constraints & [UNVERIFIED] Assumptions`
- `Approaches / Alternatives Weighed` (mechanism, pros, trade-offs,
  Failure Conditions, and technical rejection reasons)
- `Decided How & Left to Builder`

For a small change, the short design covers the same points in a line
or two each and goes straight to your human partner, skipping Strategic
Goldfish.

**Where it goes:** write the design doc strictly as an Antigravity brain
artifact at `<appDataDir>/brain/<conversation-id>/design_spec.md` with a
`**Status:**` header line right below the title. Keep the workspace git
tree completely clean: never write specs into `docs/plans/` or
`docs/superpowers/`, and never commit design specs to the repository.

- **Small change (no Strategic Goldfish):** write `**Status:** Ready`
  with `ArtifactMetadata` set to `UserFacing: true`,
  `RequestFeedback: true`, and a multi-line `Summary` so the native
  **Proceed** button renders immediately for approval.
- **Project (with Strategic Goldfish):** write the initial draft with
  `**Status:** Draft (strategic review pending)` and `ArtifactMetadata`
  set to `UserFacing: false`, `RequestFeedback: false` while Strategic
  Goldfish runs (never set `RequestFeedback: true` in the same turn as
  dispatching review subagents). Flip `**Status:**` to `Ready` with
  `UserFacing: true`, `RequestFeedback: true`, and a multi-line
  `Summary` only when handing the finalized spec over to your human
  partner.

**Strategic Goldfish** (for a project): when you tell your human partner
you're writing the spec up, say a fresh strategic review will audit it
first and you may come back once with a few questions. Keep the artifact
draft (`UserFacing: false`, `RequestFeedback: false`) until the review
completes. Read
[`../../references/STRATEGIC-REVIEW.md`](../../references/STRATEGIC-REVIEW.md)
and follow its full protocol:

1. Dispatch both fresh read-only `research` subagents in parallel in a
   single turn via `invoke_subagent`, passing
   `<appDataDir>/brain/<conversation-id>/design_spec.md` as
   `[SPEC_PATH]` and the paths from `Authoritative Skills & Rules` as
   `[AUTHORITATIVE_PATHS]`.
2. Triage all findings into **Answered already**, **Minor**, and
   **Theirs** (max 1 round of user questions) per `STRATEGIC-REVIEW.md`.
3. Update `<appDataDir>/brain/<conversation-id>/design_spec.md` with
   resolved edits and any user answers, then flip `**Status:**` to
   `Ready` (or `Ready (strategic review incomplete — <lens> not run)`
   with explicit `Reviewer Status` caveat per `STRATEGIC-REVIEW.md`) via
   `edit_file` with `ArtifactMetadata` set to `UserFacing: true`,
   `RequestFeedback: true`, and a multi-line `Summary`, alongside a
   short list of the calls you made so they can check those while
   reading.

*Completion criterion:* `design_spec.md` includes all required sections,
completes Strategic Goldfish (for project-sized specs) with at most one
round of user questions, and flips to `UserFacing: true,
RequestFeedback: true` only on final handoff.

<HARD-GATE>
Nothing gets built until your human partner approves the design doc
(`<appDataDir>/brain/<conversation-id>/design_spec.md` with
`RequestFeedback: true`): the short one for a small change, the full
one for a project. Building includes writing product code, scaffolding,
installing dependencies, creating projects, and invoking an
implementation skill. Reading and exploring are fine.

Two exceptions. If they opted out of the questions, the skill is done
and the gate goes with it. A spike they said yes to may be built; it
stays labeled throwaway, and keeping what it produced is a new request
that comes back through this gate.

After the design doc is approved, the next step is the plan: invoke
`writing-plans` and no other skill.
</HARD-GATE>

## Red Flags

| Thought | Reality |
|---------|---------|
| "I'll offer a menu of what they might want" | Options steer. Ask them to describe it first. |
| "I'll fill in sensible defaults" | Good. Say them out loud. A default they never heard is one they couldn't reject. |
| "I've answered their questions, so I'll write the doc" | Lay out the approaches first, in a message of their own (or, when nothing was open from the start, in your first message's short design). |
| "I should explain the process first" | Ask your question. The process shows itself. |
| "They said 'sounds good' to the idea" | Approval covers what you showed them. A design doc you haven't written isn't approved. |
| "The spike works, I'll keep building on it" | Keeping it is a new request. Back through the gate. |

## Native AGY Visuals & Structured Choices

Antigravity provides native in-chat primitives for visual exploration
and concrete trade-off selection — use them selectively, as tools rather
than modes:

- **Inline interactive visuals (`generative_ui`):** Read and use the
  built-in `generative_ui` skill whenever your human partner would
  understand something better by seeing it — UI mockups, layouts, user
  flows, architecture diagrams, timelines, or side-by-side visual
  options. Everything renders inline in chat with no external browser
  server and no workspace scratch files.
  Per question, ask: *would they understand this better by seeing it?*
  Mockups, layouts, diagrams, and side-by-side designs benefit from
  `generative_ui`. Requirements, scope, trade-offs, and conceptual
  choices stay in plain text. A question about a UI topic isn't
  automatically a visual question.
- **Structured multiple-choice (`ask_question`) — Combined A+B Recommendation Framing:**
  Use `ask_question` when a concrete trade-off or approach choice has
  clear, named options—only *after* open-ended discovery has established
  the *why* ("Options steer. Ask them to describe it first."). Frame
  recommendations by decision reversibility:
  - **Two-way doors & Tier 1 rule-backed choices** (mechanical calls or
    options clearly favored by a repo rule or skill): place the favored
    option first prefixed with `(Recommended — <3-5 word evidence>)`.
  - **One-way architectural/product forks** (data model/schema, public
    API/contract, module boundary, auth/security, or `[LEGACY DRIFT]`
    fix-vs-contain): **omit `(Recommended)` from `ask_question`**
    despite the tool's default, order options structurally (e.g., least
    invasive → most invasive), and place a 1-line **Lean + Flip Condition**
    (*"Lean A because X; flip to B if Y"*) in the chat prose directly
    above the widget.
