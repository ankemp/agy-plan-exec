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
  assert.ok(data.description.length > 0 && data.description.length <= 300,
    `description too long: ${data.description.length}`);
});

test('brainstorming uses native AGY artifacts, generative_ui, ask_question, and invoke_subagent', () => {
  const skill = readPluginFile('skills/brainstorming/SKILL.md');
  const builderPrompt = readPluginFile('skills/brainstorming/references/builder-check-prompt.md');

  assert.match(skill, /<appDataDir>\/brain\/<conversation-id>\/design_spec\.md/);
  assert.match(skill, /\*\*Status:\*\*/);
  assert.match(skill, /UserFacing:\s*false/);
  assert.match(skill, /RequestFeedback:\s*false/);
  assert.match(skill, /RequestFeedback:\s*true/);
  assert.match(skill, /generative_ui/);
  assert.match(skill, /ask_question/);
  assert.match(skill, /invoke_subagent/);
  assert.match(skill, /references\/builder-check-prompt\.md/);
  assert.match(skill, /writing-plans/);

  assert.match(builderPrompt, /invoke_subagent/);
  assert.match(builderPrompt, /research/);
  assert.doesNotMatch(builderPrompt, /general-purpose/);

  assertLinksResolve('skills/brainstorming/SKILL.md');
  assertNoForbiddenTerms('skills/brainstorming/SKILL.md', [
    /visual-companion\.md/,
    /start-server\.sh/,
    /stop-server\.sh/,
    /\.superpowers\//,
  ]);
  assertNoForbiddenTerms('skills/brainstorming/references/builder-check-prompt.md');
});

test('brainstorming directory excludes legacy visual-companion server files', () => {
  const dir = path.join(PLUGIN_ROOT, 'skills/brainstorming');
  assert.equal(fs.existsSync(path.join(dir, 'visual-companion.md')), false);
  assert.equal(fs.existsSync(path.join(dir, 'scripts')), false);
});
