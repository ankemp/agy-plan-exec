import test from 'node:test';
import assert from 'node:assert/strict';
import {
  readPluginFile,
  assertLinksResolve,
  assertNoForbiddenTerms,
} from './helpers.mjs';

const EXTRA_FORBIDDEN = [/\bAgent tool\b/, /\bspawn_agent\b/, /\bisolated subagents\b/i];

test('references/STRATEGIC-REVIEW.md defines dual strategic Goldfish lenses, Tier 1 authority, TRIZ early exit, and 1-round triage', () => {
  const doc = readPluginFile('references/STRATEGIC-REVIEW.md');

  assertLinksResolve('references/STRATEGIC-REVIEW.md');
  assertNoForbiddenTerms('references/STRATEGIC-REVIEW.md', EXTRA_FORBIDDEN);

  // Section 1: Triggering scope (project-sized design_spec.md; small changes skip)
  assert.match(doc, /## 1\. When Strategic Goldfish Runs/);
  assert.match(doc, /design_spec\.md/);
  assert.match(doc, /small change/i);
  assert.match(doc, /project/i);

  // Section 2: Parallel 2-lens dispatch via invoke_subagent with fresh research subagents
  assert.match(doc, /## 2\. Dual Strategic Goldfish Dispatch/);
  assert.match(doc, /invoke_subagent/);
  assert.match(doc, /research/);
  assert.match(doc, /\[SPEC_PATH\]/);
  assert.match(doc, /\[AUTHORITATIVE_PATHS\]/);

  // Lens 1: Zoom-Out, Standards-Anchored Reuse & Spec Gaps (Tier 1 > Tier 2)
  assert.match(doc, /Zoom-Out, Standards-Anchored Reuse & Spec Gaps/);
  assert.match(doc, /Tier 1/);
  assert.match(doc, /Tier 2/);
  assert.match(doc, /YAGNI/);
  assert.match(doc, /\[LEGACY DRIFT\]/);
  assert.match(doc, /Pre-Review Exclusions/);
  assert.match(doc, /Spec Gaps|Material Spec Gaps/i);

  // Lens 2: Inventive Catalyst (TRIZ 10-pattern catalog, Step 0 early exit, Secondary Liabilities)
  assert.match(doc, /Inventive Catalyst/);
  assert.match(doc, /No false compromise detected/);
  assert.match(doc, /Secondary Liabilities/i);
  for (const pattern of [
    'Segmentation',
    'Extraction',
    'Preliminary Action',
    'Beforehand Cushioning',
    'Inversion',
    'Dynamics',
    'Blessing in Disguise',
    'Intermediary',
    'Self-Service',
    'Cheap Dispensables',
  ]) {
    assert.ok(doc.includes(pattern), `missing TRIZ pattern: ${pattern}`);
  }

  // Binary contract & fail-closed status
  assert.match(doc, /LGTM/);
  assert.match(doc, /Blocker/);
  assert.match(doc, /Major/);
  assert.match(doc, /not run/i);

  // Section 3: Triage & 1-round question budget + deferred Proceed gate
  assert.match(doc, /## 3\. Triage & One-Round Question Budget/);
  assert.match(doc, /Answered already/i);
  assert.match(doc, /Minor/i);
  assert.match(doc, /Theirs/i);
  assert.match(doc, /UserFacing:\s*false,\s*RequestFeedback:\s*false/);
  assert.match(doc, /UserFacing:\s*true,\s*RequestFeedback:\s*true/);
  assert.match(doc, /\*\*Status:\*\*/);
});
