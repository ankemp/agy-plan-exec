import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  PLUGIN_ROOT,
  readPluginFile,
  parseFrontmatter,
  assertLinksResolve,
  assertNoForbiddenTerms,
} from './helpers.mjs';

test('brainstorming SKILL.md frontmatter meets AGY model-invoked budget', () => {
  const raw = readPluginFile('skills/brainstorming/SKILL.md');
  const { data, hasFrontmatter } = parseFrontmatter(raw);
  assert.equal(hasFrontmatter, true);
  assert.equal(data.name, 'brainstorming');
  assert.equal(data['disable-model-invocation'], undefined);
  assert.equal(typeof data.description, 'string');
  assert.match(data.description, /\/grill-me/);
  assert.ok(data.description.length > 0 && data.description.length <= 220,
    `description too long: ${data.description.length}`);
});

test('brainstorming uses native AGY artifacts, /grill-me rigor, and Strategic Goldfish', () => {
  const skill = readPluginFile('skills/brainstorming/SKILL.md');

  assert.match(skill, /<appDataDir>\/brain\/<conversation-id>\/design_spec\.md/);
  assert.match(skill, /\*\*Status:\*\*/);
  assert.match(skill, /UserFacing:\s*false/);
  assert.match(skill, /RequestFeedback:\s*false/);
  assert.match(skill, /RequestFeedback:\s*true/);
  assert.match(skill, /generative_ui/);
  assert.match(skill, /ask_question/);
  assert.match(skill, /invoke_subagent/);
  assert.match(skill, /\.\.\/\.\.\/references\/STRATEGIC-REVIEW\.md/);
  assert.match(skill, /\[(\.\.\/writing-plans\/SKILL\.md)\]\(\1\)/);
  assert.match(skill, /writing-plans\/SKILL\.md[\s\S]*read_file|read_file[\s\S]*writing-plans\/SKILL\.md/);

  // Strategic Goldfish isolated agent names, [ACK: user —] provenance, and 3-pile triage
  assert.match(skill, /\bstrategic-zoom-out-goldfish\b/);
  assert.match(skill, /\binventive-catalyst-goldfish\b/);
  assert.match(skill, /\[ACK:\s*user\s*—/);
  assert.match(skill, /Answered already/);
  assert.match(skill, /Declined/);
  assert.match(skill, /Theirs/);

  // Small-change contract writes design_spec.md (Ready, UserFacing: true, RequestFeedback: true) before waiting for approval
  assert.match(skill, /Small change[\s\S]*\*\*Status:\*\*\s*Ready[\s\S]*UserFacing:\s*true[\s\S]*RequestFeedback:\s*true/i);
  assert.match(skill, /Your First Message[\s\S]*design_spec\.md[\s\S]*\*\*Status:\*\*\s*Ready[\s\S]*RequestFeedback:\s*true[\s\S]*approv/i);

  // >2-file recon delegates to research subagent; spikes stay in brain scratch
  assert.match(skill, /(?:more than 2|>2) files[\s\S]*invoke_subagent[\s\S]*research|research[\s\S]*invoke_subagent/i);
  assert.match(skill, /<appDataDir>\/brain\/<conversation-id>\/scratch\//);

  // >= 4 *Completion criterion* gates across sections
  const completionCount = (skill.match(/\*Completion criterion[:\*]/g) ?? []).length;
  assert.ok(completionCount >= 4, `expected >= 4 *Completion criterion* gates, got ${completionCount}`);

  // Tier 1 authority & research grounding
  assert.match(skill, /Tier 1/);
  assert.match(skill, /\[LEGACY DRIFT\]/);
  assert.match(skill, /\[UNVERIFIED\]/);
  assert.match(skill, /test infrastructure|fixtures|mocks/i);
  assert.match(skill, /Authoritative Skills & Rules[\s\S]*verbatim[\s\S]*Consulted Skills & Rules|Consulted Skills & Rules/);

  // Anti-sycophancy & Failure Conditions
  assert.match(skill, /Critique First/i);
  assert.match(skill, /counter-argument/i);
  assert.match(skill, /Failure Conditions?/i);

  // Co-located Combined A+B framing under Lay out the approaches and generative_ui under Show, don't tell
  const approachesMatch = skill.match(/\*\*Lay out the approaches\.\*\*[\s\S]*?\*\*Show, don't tell\.\*\*/);
  assert.ok(approachesMatch, 'expected Lay out the approaches section before Show, don\'t tell');
  assert.match(approachesMatch[0], /Two-way doors?/i);
  assert.match(approachesMatch[0], /One-way/i);
  assert.match(approachesMatch[0], /Flip Condition/i);
  assert.match(approachesMatch[0], /\(Recommended —/);

  const showMatch = skill.match(/\*\*Show, don't tell\.\*\*[\s\S]*?\*\*Spike to feel things out\.\*\*/);
  assert.ok(showMatch, 'expected Show, don\'t tell section before Spike to feel things out');
  assert.match(showMatch[0], /generative_ui/);

  // Persisted spec sections
  assert.match(skill, /Authoritative Skills & Rules/);
  assert.match(skill, /Pre-Review Exclusions/);
  assert.match(skill, /Alternatives Weighed/);
  assert.match(skill, /Legacy Drift Decisions/);

  assertLinksResolve('skills/brainstorming/SKILL.md');
  assertNoForbiddenTerms('skills/brainstorming/SKILL.md', [
    /visual-companion\.md/,
    /start-server\.sh/,
    /stop-server\.sh/,
    /\.superpowers\//,
    /\bAgent tool\b/,
    /\bspawn_agent\b/,
    /\bisolated subagents\b/i,
  ]);
});

test('brainstorming directory excludes legacy visual-companion server files', () => {
  const dir = path.join(PLUGIN_ROOT, 'skills/brainstorming');
  assert.equal(fs.existsSync(path.join(dir, 'visual-companion.md')), false);
  assert.equal(fs.existsSync(path.join(dir, 'scripts')), false);
});
