import test from 'node:test';
import assert from 'node:assert/strict';
import {
  readPluginFile,
  assertLinksResolve,
  assertNoForbiddenTerms,
} from './helpers.mjs';

const EXTRA_FORBIDDEN = [/\bAgent tool\b/, /\bspawn_agent\b/, /\bisolated subagents\b/i];

test('references/STRATEGIC-REVIEW.md wires isolated Strategic Goldfish agents, conditional TRIZ gating, 3-pile triage, and pivot re-audit', () => {
  const doc = readPluginFile('references/STRATEGIC-REVIEW.md');

  assertLinksResolve('references/STRATEGIC-REVIEW.md');
  assertNoForbiddenTerms('references/STRATEGIC-REVIEW.md', EXTRA_FORBIDDEN);

  // Section 1: Triggering scope (project-sized design_spec.md; small changes skip)
  assert.match(doc, /## 1\. When Strategic Goldfish Runs/);
  assert.match(doc, /design_spec\.md/);
  assert.match(doc, /small change/i);
  assert.match(doc, /project/i);

  // Section 2: Isolated custom agent links, bare TypeNames, and conditional Lens 2 dispatch
  assert.match(doc, /## 2\. Dual Strategic Goldfish Dispatch/);
  assert.match(doc, /invoke_subagent/);
  assert.match(doc, /\.\.\/agents\/strategic-zoom-out-goldfish\.md/);
  assert.match(doc, /\.\.\/agents\/inventive-catalyst-goldfish\.md/);
  assert.match(doc, /\bstrategic-zoom-out-goldfish\b/);
  assert.match(doc, /\binventive-catalyst-goldfish\b/);
  assert.match(doc, /\[SPEC_PATH\]/);
  assert.match(doc, /\[AUTHORITATIVE_PATHS\]/);
  assert.match(doc, /AGENTS\.md[\s\S]*\.agents\/rules/);
  assert.match(doc, /conditional[\s\S]*inventive-catalyst-goldfish|inventive-catalyst-goldfish[\s\S]*only when[\s\S]*(?:Approaches|Constraints)/i);
  assert.match(doc, /Approaches[\s\S]*Constraints|Constraints[\s\S]*Approaches/);
  assert.match(doc, /trade-off|bottleneck/i);

  // Lens 1 & Lens 2 summaries and fail-closed reactive wakeup status
  assert.match(doc, /Tier 1/);
  assert.match(doc, /Tier 2/);
  assert.match(doc, /YAGNI/);
  assert.match(doc, /\[LEGACY DRIFT\]/);
  assert.match(doc, /Pre-Review Exclusions/);
  assert.match(doc, /Secondary Liabilities/i);
  assert.match(doc, /LGTM/);
  assert.match(doc, /Blocker/);
  assert.match(doc, /Major/);
  assert.match(doc, /not run/i);
  assert.match(doc, /reactive wakeup/i);

  // Section 3: 3-pile triage, transparent dismissal disclosure, [ACK: user —] provenance, single pivot re-audit
  assert.match(doc, /## 3\. Triage & One-Round Question Budget/);
  assert.match(doc, /Answered already/i);
  assert.match(doc, /Declined/i);
  assert.match(doc, /Theirs/i);
  assert.match(doc, /disclose|disclosure/i);
  assert.match(doc, /\[ACK:\s*user\s*—/);
  assert.match(doc, /re-audit[\s\S]*strategic-zoom-out-goldfish|strategic-zoom-out-goldfish[\s\S]*re-audit/i);
  assert.match(doc, /Theirs[\s\S]*pivot|pivot[\s\S]*re-audit/i);
  assert.match(doc, /UserFacing:\s*false,\s*RequestFeedback:\s*false/);
  assert.match(doc, /UserFacing:\s*true,\s*RequestFeedback:\s*true/);
  assert.match(doc, /\*\*Status:\*\*/);
});
