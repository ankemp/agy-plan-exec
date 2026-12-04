import test from 'node:test';
import assert from 'node:assert/strict';
import {
  readPluginFile,
  parseFrontmatter,
  assertLinksResolve,
  assertNoForbiddenTerms,
} from './helpers.mjs';

const EXTRA_FORBIDDEN = [/\bAgent tool\b/, /\bspawn_agent\b/, /\bisolated subagents\b/i];

test('references/PLAN-REVIEW.md defines verify-plan.mjs precheck, adaptive gate, isolated Goldfish dispatch, anti-self-dealing triage, and ESCALATE resume', () => {
  const doc = readPluginFile('references/PLAN-REVIEW.md');

  assertLinksResolve('references/PLAN-REVIEW.md');
  assertNoForbiddenTerms('references/PLAN-REVIEW.md', EXTRA_FORBIDDEN);

  // Links to scripts/verify-plan.mjs and isolated Goldfish agent files
  assert.ok(doc.includes('../scripts/verify-plan.mjs'), 'must link ../scripts/verify-plan.mjs');
  assert.ok(
    doc.includes('../agents/plan-readiness-goldfish.md'),
    'must link ../agents/plan-readiness-goldfish.md',
  );
  assert.ok(
    doc.includes('../agents/codebase-reality-goldfish.md'),
    'must link ../agents/codebase-reality-goldfish.md',
  );

  // Deterministic verify-plan.mjs CLI pre-check with --cwd and exit 1 / exit 2 handling
  assert.match(doc, /--cwd/);
  assert.match(doc, /exit\s*`?1`?/i);
  assert.match(doc, /exit\s*`?2`?/i);
  assert.match(doc, /verify-plan\.mjs not run/i);

  // Broadened Adaptive Gate thresholds and inline assumption tags
  assert.match(doc, /## 1\. Adaptive Gate/);
  assert.match(doc, /3 tasks|>= 3|3 or more/i);
  assert.match(doc, /2`?\s*non-test files|>=\s*2`?\s*non-test files/i);
  assert.match(doc, /security|auth|billing|migrations/i);
  assert.match(doc, /\[UNVERIFIED\]/);
  assert.match(doc, /\[ACK:\s*user\s*—/);

  // Dual Goldfish dispatch via invoke_subagent with bare TypeNames and reactive wakeup
  assert.match(doc, /## 2\. Dual Goldfish Dispatch/);
  assert.match(doc, /invoke_subagent/);
  assert.match(doc, /\bplan-readiness-goldfish\b/);
  assert.match(doc, /\bcodebase-reality-goldfish\b/);
  assert.match(doc, /reactive wakeup/i);
  assert.match(doc, /not run/i);

  // Tier 1 authority, spec exclusions + Legacy Drift Decisions
  assert.match(doc, /\[AUTHORITATIVE_PATHS\]/);
  assert.match(doc, /Tier 1/);
  assert.match(doc, /Pre-Review Exclusions/);
  assert.match(doc, /Legacy Drift Decisions/);

  // Triage, Paraphrase First (even on LGTM), anti-self-dealing, bloat guard, re-audit cap, and ESCALATE resume
  assert.match(doc, /## 3\. Triage, Bloat Guard & Re-Audit Cap/);
  assert.match(doc, /Paraphrase First[\s\S]*LGTM/i);
  assert.match(doc, /\bFIX\b/);
  assert.match(doc, /\bCONTEST\b/);
  assert.match(doc, /\bESCALATE\b/);
  assert.match(doc, /\[Blocker\][\s\S]*(?:FIX|ESCALATE)[\s\S]*never[\s\S]*CONTEST/i);
  assert.match(doc, /comprehension.*cannot be contested|never contest.*comprehension/i);
  assert.match(doc, /Proportion|YAGNI/i);
  assert.match(doc, /max(?:imum)? 1 re-audit|at most 1 re-audit/i);
  assert.match(doc, /\[Blocker\][\s\S]*(?:>=|3)[\s\S]*\[Major\]/);
  assert.match(doc, /(?:exclude|never|prohibit|zero)[\s\S]*CONTEST[\s\S]*re-audit/i);
  assert.match(doc, /explicit user turn[\s\S]*\[ACK:\s*user\s*—|\[ACK:\s*user\s*—[\s\S]*explicit user turn/i);
  assert.match(doc, /solely to appease|only to satisfy/i);
  assert.match(doc, /reverting (?:a|an) (?:prior|earlier) fix|fix-reversion/i);
  assert.match(doc, /UserFacing:\s*false,\s*RequestFeedback:\s*false/);
  assert.match(doc, /Awaiting decisions \(ESCALATE\)[\s\S]*UserFacing:\s*true,\s*RequestFeedback:\s*false|UserFacing:\s*true,\s*RequestFeedback:\s*false[\s\S]*Awaiting decisions \(ESCALATE\)/);
  assert.match(doc, /Post-`?ESCALATE`?\s*resume/i);
  assert.match(doc, /\*\*Status:\*\*/);
  assert.match(doc, /Ready \(Goldfish verified\)[\s\S]*UserFacing:\s*true,\s*RequestFeedback:\s*true|UserFacing:\s*true,\s*RequestFeedback:\s*true[\s\S]*Ready \(Goldfish verified\)/);
});

test('skills/plan-review/SKILL.md meets user-invoked frontmatter tier, verifies via verify-plan.mjs, dispatches isolated Goldfish, and links Proceed executors', () => {
  const raw = readPluginFile('skills/plan-review/SKILL.md');
  const { data: fm, body } = parseFrontmatter(raw);

  assert.equal(fm.name, 'plan-review');
  assert.equal(fm['disable-model-invocation'], true);
  assert.equal(fm['argument-hint'], '[plan]');
  assert.ok(fm.description.length > 0 && fm.description.length <= 160);

  assertLinksResolve('skills/plan-review/SKILL.md');
  assertNoForbiddenTerms('skills/plan-review/SKILL.md', EXTRA_FORBIDDEN);

  assert.match(body, /^#\s+Plan Review\b/m);
  assert.match(raw, /\.\.\/\.\.\/references\/PLAN-REVIEW\.md/);
  assert.ok(raw.includes('../../scripts/verify-plan.mjs'), 'must link ../../scripts/verify-plan.mjs');
  assert.match(raw, /--cwd/);
  assert.match(raw, /exit\s*`?1`?/i);
  assert.match(raw, /exit\s*`?2`?/i);
  assert.match(raw, /implementation_plan\.md/);
  assert.match(raw, /invoke_subagent/);
  assert.match(raw, /\bplan-readiness-goldfish\b/);
  assert.match(raw, /\bcodebase-reality-goldfish\b/);
  assert.match(raw, /Paraphrase First[\s\S]*LGTM/i);
  assert.match(raw, /Reviewer Status/i);
  assert.match(raw, /\[ACK:\s*user\s*—/);
  assert.match(raw, /explicit user/i);
  assert.match(raw, /UserFacing:\s*false.*RequestFeedback:\s*false/s);
  assert.match(raw, /Awaiting decisions \(ESCALATE\)[\s\S]*UserFacing:\s*true,\s*RequestFeedback:\s*false|UserFacing:\s*true,\s*RequestFeedback:\s*false[\s\S]*Awaiting decisions \(ESCALATE\)/);
  assert.match(raw, /Post-`?ESCALATE`?\s*resume/i);
  assert.match(raw, /\*\*Status:\*\*/);
  assert.match(raw, /Ready \(Goldfish verified\)[\s\S]*UserFacing:\s*true,\s*RequestFeedback:\s*true|UserFacing:\s*true,\s*RequestFeedback:\s*true[\s\S]*Ready \(Goldfish verified\)/);
  assert.match(raw, /file:\/\/\//);
  assert.doesNotMatch(raw, /file:\/\/[^/]/);
  assert.ok(raw.includes('../wave-exec/SKILL.md'), 'must link ../wave-exec/SKILL.md');
  assert.ok(raw.includes('../serial-exec/SKILL.md'), 'must link ../serial-exec/SKILL.md');
  assert.match(raw, /read_file[\s\S]*\.\.\/wave-exec\/SKILL\.md[\s\S]*\.\.\/serial-exec\/SKILL\.md/);
  assert.match(raw, /\/wave-exec/);
  assert.match(raw, /\/serial-exec/);
  assert.match(raw, /Consulted Skills & Rules/);
  assert.match(raw, /AUTHORITATIVE_PATHS|authoritative/i);
});
