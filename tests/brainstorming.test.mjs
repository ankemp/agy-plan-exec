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
  assert.ok(data.description.length > 0 && data.description.length <= 300,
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
  assert.match(skill, /writing-plans/);

  // Tier 1 authority & research grounding
  assert.match(skill, /Tier 1/);
  assert.match(skill, /\[LEGACY DRIFT\]/);
  assert.match(skill, /\[UNVERIFIED\]/);
  assert.match(skill, /test infrastructure|fixtures|mocks/i);

  // Anti-sycophancy & Failure Conditions
  assert.match(skill, /Critique First/i);
  assert.match(skill, /counter-argument/i);
  assert.match(skill, /Failure Conditions?/i);

  // Combined A+B framing
  assert.match(skill, /Two-way doors?/i);
  assert.match(skill, /One-way/i);
  assert.match(skill, /Flip Condition/i);
  assert.match(skill, /\(Recommended —/);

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
