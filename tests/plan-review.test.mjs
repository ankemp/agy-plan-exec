import test from 'node:test';
import assert from 'node:assert/strict';
import {
  readPluginFile,
  parseFrontmatter,
  assertLinksResolve,
  assertNoForbiddenTerms,
} from './helpers.mjs';

const EXTRA_FORBIDDEN = [/\bAgent tool\b/, /\bspawn_agent\b/, /\bisolated subagents\b/i];

test('references/PLAN-REVIEW.md defines adaptive gate, dual isolated Goldfish lenses, triage, bloat guard, and re-audit cap', () => {
  const doc = readPluginFile('references/PLAN-REVIEW.md');

  assertLinksResolve('references/PLAN-REVIEW.md');
  assertNoForbiddenTerms('references/PLAN-REVIEW.md', EXTRA_FORBIDDEN);

  // Adaptive gate thresholds and inline assumption tags
  assert.match(doc, /## 1\. Adaptive Gate/);
  assert.match(doc, /3 tasks|>= 3|3 or more/i);
  assert.match(doc, /2 production|>= 2/i);
  assert.match(doc, /\[UNVERIFIED\]/);
  assert.match(doc, /\[ACK:/);

  // Dual Goldfish dispatch via invoke_subagent with fresh research subagents
  assert.match(doc, /## 2\. Dual Goldfish Dispatch/);
  assert.match(doc, /invoke_subagent/);
  assert.match(doc, /research/);

  // Goldfish 1: Readiness & Comprehension — strict no-repo isolation + Paraphrase First + Zero-Decision + tombstone tests
  assert.match(doc, /Readiness & Comprehension/);
  assert.match(doc, /Paraphrase First/i);
  assert.match(doc, /Zero-Decision/i);
  assert.match(doc, /do not browse|no repository|plan.*spec only|without.*codebase/i);
  assert.match(doc, /tombstone tests/i);

  // Goldfish 2: Codebase Reality — live code verification + Delete: existence + proposed Create: files guardrail
  assert.match(doc, /Codebase Reality/);
  assert.match(doc, /Contradicts the Code/i);
  assert.match(doc, /Non-Existent References/i);
  assert.match(doc, /`Delete:`/);
  assert.match(doc, /Create:.*not findings|Proposed.*not findings/i);

  // Binary material-only contract + fail-closed reviewer status
  assert.match(doc, /LGTM/);
  assert.match(doc, /Blocker/);
  assert.match(doc, /Major/);
  assert.match(doc, /not run/i);

  // Anti-bias triage, post-fix bloat guard, and max 1 re-audit cap
  assert.match(doc, /## 3\. Triage, Bloat Guard & Re-Audit Cap/);
  assert.match(doc, /\bFIX\b/);
  assert.match(doc, /\bCONTEST\b/);
  assert.match(doc, /\bESCALATE\b/);
  assert.match(doc, /comprehension.*cannot be contested|never contest.*comprehension/i);
  assert.match(doc, /Proportion|YAGNI/i);
  assert.match(doc, /max(?:imum)? 1 re-audit|at most 1 re-audit/i);
  assert.match(doc, /UserFacing:\s*false,\s*RequestFeedback:\s*false/);
  assert.match(doc, /\*\*Status:\*\*/);
  assert.match(doc, /UserFacing:\s*true,\s*RequestFeedback:\s*true/);

  // Tier 1 authority, legacy-pattern check, Pre-Review Exclusions, anti-bloat ESCALATE, and fix-reversion stop
  assert.match(doc, /\[AUTHORITATIVE_PATHS\]/);
  assert.match(doc, /Tier 1/);
  assert.match(doc, /legacy/i);
  assert.match(doc, /Pre-Review Exclusions/);
  assert.match(doc, /solely to appease|only to satisfy/i);
  assert.match(doc, /reverting (?:a|an) (?:prior|earlier) fix|fix-reversion/i);
});

test('skills/plan-review/SKILL.md meets user-invoked frontmatter tier and delegates to PLAN-REVIEW.md', () => {
  const raw = readPluginFile('skills/plan-review/SKILL.md');
  const { data: fm } = parseFrontmatter(raw);

  assert.equal(fm.name, 'plan-review');
  assert.equal(fm['disable-model-invocation'], true);
  assert.equal(fm['argument-hint'], '[plan]');
  assert.ok(fm.description.length > 0 && fm.description.length <= 160);

  assertLinksResolve('skills/plan-review/SKILL.md');
  assertNoForbiddenTerms('skills/plan-review/SKILL.md', EXTRA_FORBIDDEN);

  assert.match(raw, /\.\.\/\.\.\/references\/PLAN-REVIEW\.md/);
  assert.match(raw, /implementation_plan\.md/);
  assert.match(raw, /invoke_subagent/);
  assert.match(raw, /Reviewer Status/i);
  assert.match(raw, /UserFacing:\s*false/);
  assert.match(raw, /RequestFeedback:\s*false/);
  assert.match(raw, /\*\*Status:\*\*/);
  assert.match(raw, /RequestFeedback:\s*true/);
  assert.match(raw, /\/wave-exec/);
  assert.match(raw, /\/serial-exec/);
  assert.match(raw, /Consulted Skills & Rules/);
  assert.match(raw, /AUTHORITATIVE_PATHS|authoritative/i);
});
