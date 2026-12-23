---
name: plan-review
description: Run fresh-context Goldfish reviews (Plan Readiness + Codebase Reality) on an implementation plan.
argument-hint: "[plan]"
disable-model-invocation: true
---

# Plan Review

Run an unconditional fresh-context Dual Goldfish review on an implementation plan per [`PLAN-REVIEW.md`](../../references/PLAN-REVIEW.md), triage findings in this session, apply disk-verified fixes, and report execution readiness.

## 1. Resolve Target Plan

Use the supplied `[plan]` path, or default to `<appDataDir>/brain/<conversation-id>/implementation_plan.md`. Read the target plan via `read_file`—if missing, report the path and stop.

Resolve concrete absolute `[PLAN_PATH]`, optional `[SPEC_PATH]` (from `**Spec:**`), and `[AUTHORITATIVE_PATHS]` (`## Consulted Skills & Rules` merged with repo `AGENTS.md` and `.agents/rules/*.md`, excluding `design_spec.md`). If a referenced `**Spec:**` or authoritative path does not exist on disk, halt and report it (`UserFacing: true, RequestFeedback: false`).

## 2. Run Dual Goldfish & Triage

Read [`PLAN-REVIEW.md`](../../references/PLAN-REVIEW.md) and **bypass the Adaptive Gate**: execute Sections 2–4 unconditionally (parallel `plan-readiness-goldfish` + `codebase-reality-goldfish`, fail-closed status, design-first triage, disk-verified `FIX` patching, receipt-backed `CONTEST` on `[Major]` only, `ESCALATE` halt/resume, up to 2 convergence re-audits, and concise chat report).

## 3. Ready Handoff

Once review completes with zero unsettled `ESCALATE` items, update `**Status:** Ready (Goldfish verified)` (noting any `not run` caveat) on brain artifacts via `edit_file` with `ArtifactMetadata: { UserFacing: true, RequestFeedback: true, Summary }` (per `rules/AGENTS.md`). Link `[implementation_plan.md](file:///<absolute-plan-path>)` and note that clicking **Proceed** loads the chosen executor via `read_file`: [`../wave-exec/SKILL.md`](../wave-exec/SKILL.md) (`/wave-exec`) or [`../serial-exec/SKILL.md`](../serial-exec/SKILL.md) (`/serial-exec`).
