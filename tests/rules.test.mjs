import test from 'node:test';
import assert from 'node:assert/strict';
import {
  readPluginFile,
  parseFrontmatter,
  assertLinksResolve,
  assertNoForbiddenTerms,
} from './helpers.mjs';

test('rules/AGENTS.md is plain Markdown without frontmatter, resolves links, and stays <= 2400 bytes', () => {
  const raw = readPluginFile('rules/AGENTS.md');
  const { hasFrontmatter } = parseFrontmatter(raw);
  assert.equal(hasFrontmatter, false, 'plugin rules/AGENTS.md must not contain YAML frontmatter');
  assert.ok(Buffer.byteLength(raw, 'utf8') <= 2400, 'rules/AGENTS.md must stay <= 2,400 bytes');
  assertLinksResolve('rules/AGENTS.md');
});

test('rules/AGENTS.md carries portable Pre-Flight Skill and Plan Artifact protocols only', () => {
  const raw = readPluginFile('rules/AGENTS.md');
  assert.match(raw, /^# Pre-Flight Skill Protocol/m);
  assert.match(raw, /^# Plan Artifact Protocol/m);
  assert.doesNotMatch(raw, /^# Subagent Delegation/m);
  assert.doesNotMatch(raw, /^# Tool Selection/m);
  assert.match(raw, /writing-plans/);
  assert.match(raw, /\/grill-me/);
  assert.match(raw, /\/plan/);
  assert.match(raw, /brainstorming/);
  assert.match(raw, /Tier 1/i);
  assert.match(raw, /Tier 2/i);
  assert.match(raw, /\[LEGACY DRIFT\]/);
  assert.match(raw, /Strategic Goldfish/i);
  assert.match(raw, /<appDataDir>\/brain\/<conversation-id>\/implementation_plan\.md/);
  assert.match(raw, /<appDataDir>\/brain\/<conversation-id>\/design_spec\.md/);
  assert.match(raw, /<slug>-/);
  assert.match(raw, /unless the user or an explicit separate workflow requests a repo path/i);
  assert.match(raw, /workspace git tree (?:clean|untouched)/i);
  assert.match(raw, /UserFacing:\s*false/);
  assert.match(raw, /RequestFeedback:\s*false/);
  assert.match(
    raw,
    /UserFacing:\s*true,\s*RequestFeedback:\s*false[^.\n]*(?:Awaiting decisions|ESCALATE)/i,
  );
  assert.match(
    raw,
    /UserFacing:\s*true,\s*RequestFeedback:\s*true[^.\n]*\*\*only\*\*[^.\n]*final ready handoff/i,
  );
  assert.match(raw, /RequestFeedback:\s*true/);
  assert.match(raw, /never in the same turn as dispatching a review subagent/i);
  assert.match(raw, /\/wave-exec/);
  assert.match(raw, /\/serial-exec/);
  assertNoForbiddenTerms('rules/AGENTS.md', [
    /~\/\.gemini\/config\/skills\//,
    /\bview_file\b/,
    /\bwrite_to_file\b/,
  ]);
});
