import test from 'node:test';
import assert from 'node:assert/strict';
import {
  readPluginFile,
  parseFrontmatter,
  assertLinksResolve,
  assertNoForbiddenTerms,
} from './helpers.mjs';

test('writing-plans, wave-exec, and serial-exec frontmatter tiers match invocation modes', () => {
  const wp = parseFrontmatter(readPluginFile('skills/writing-plans/SKILL.md')).data;
  assert.equal(wp.name, 'writing-plans');
  assert.equal(wp['disable-model-invocation'], undefined);
  assert.ok(wp.description.length > 0 && wp.description.length <= 300);

  for (const name of ['wave-exec', 'serial-exec']) {
    const fm = parseFrontmatter(readPluginFile(`skills/${name}/SKILL.md`)).data;
    assert.equal(fm.name, name);
    assert.equal(fm['disable-model-invocation'], true);
    assert.equal(fm['argument-hint'], '[plan] [Tasks X-Y]');
    assert.ok(fm.description.length > 0 && fm.description.length <= 160);
  }
});

test('relative links resolve across plan-exec skills and shared SWARM-BOARD.md', () => {
  for (const rel of [
    'references/SWARM-BOARD.md',
    'skills/writing-plans/SKILL.md',
    'skills/wave-exec/SKILL.md',
    'skills/serial-exec/SKILL.md',
  ]) {
    assertLinksResolve(rel);
    assertNoForbiddenTerms(rel, [/chore\(wave-/, /chore\(task-/]);
  }
  assert.match(readPluginFile('skills/wave-exec/SKILL.md'), /\.\.\/\.\.\/references\/SWARM-BOARD\.md/);
  assert.match(readPluginFile('skills/serial-exec/SKILL.md'), /\.\.\/\.\.\/references\/SWARM-BOARD\.md/);
});

test('commit ownership and finalization history are aligned across writing-plans, wave-exec, and serial-exec', () => {
  const wp = readPluginFile('skills/writing-plans/SKILL.md');
  const we = readPluginFile('skills/wave-exec/SKILL.md');
  const se = readPluginFile('skills/serial-exec/SKILL.md');

  // writing-plans keeps Step 5 per-task commit and references native Swarm workers
  assert.match(wp, /Step 5: Commit/);
  assert.match(wp, /Swarm/i);
  assert.doesNotMatch(wp, /isolated subagents/i);

  // wave-exec: workers commit per task; 2+ concurrent editing workers require workspace: "share"; keep commits by default
  assert.match(we, /workspace:\s*"share"/);
  assert.match(we, /index\.lock|concurrent editing/i);
  assert.doesNotMatch(we, /Leave parent git commits/i);
  assert.match(we, /keep.*per-task commits|preserve.*per-task commits/i);
  assert.doesNotMatch(we, /equals `1`\) unless separate commits were requested/);

  // serial-exec: workers commit per task; keep commits by default
  assert.doesNotMatch(se, /Leave git staging\/commits/i);
  assert.match(se, /keep.*per-task commits|preserve.*per-task commits/i);
  assert.doesNotMatch(se, /equals `1`, unless separate commits were requested/);
});

test('writing-plans integrates adaptive Goldfish review via shared PLAN-REVIEW.md and inline assumption tags', () => {
  const wp = readPluginFile('skills/writing-plans/SKILL.md');

  assertLinksResolve('skills/writing-plans/SKILL.md');
  assertNoForbiddenTerms('skills/writing-plans/SKILL.md', [
    /\bAgent tool\b/,
    /\bspawn_agent\b/,
    /\bisolated subagents\b/i,
  ]);
  assert.match(wp, /\.\.\/\.\.\/references\/PLAN-REVIEW\.md/);
  assert.match(wp, /\[UNVERIFIED\]/);
  assert.match(wp, /\[ACK:/);
  assert.match(wp, /Adaptive Gate|adaptive gate/i);
  assert.match(wp, /\/plan-review/);
  assert.match(wp, /Proportion/i);
  assert.match(wp, /\*\*Status:\*\*\s*Draft/);
  assert.match(wp, /UserFacing:\s*false,\s*RequestFeedback:\s*false/);
  assert.match(wp, /UserFacing:\s*true,\s*RequestFeedback:\s*true/);
  assert.match(wp, /## Consulted Skills & Rules/);
  assert.match(wp, /Spec-to-Plan Contradiction Check/i);
  assert.match(wp, /silently revert|never silently revert/i);
  assert.match(wp, /AUTHORITATIVE_PATHS|Consulted Skills & Rules.*Goldfish 2/i);
});

test('plan-exec skills support prune-verify removal tasks without tombstone tests', () => {
  const wp = readPluginFile('skills/writing-plans/SKILL.md');
  const we = readPluginFile('skills/wave-exec/SKILL.md');
  const se = readPluginFile('skills/serial-exec/SKILL.md');

  // writing-plans defines Delete:, prune-verify removal steps, active-contract rule, and tombstone test guardrail
  assert.match(wp, /Delete:/);
  assert.match(wp, /Prune obsolete tests/i);
  assert.match(wp, /tombstone test/i);
  assert.match(wp, /active requirements|ongoing contract/i);

  // wave-exec and serial-exec defer to planned verification and track Delete files
  assert.match(we, /`Delete`/);
  assert.match(we, /planned verification/i);
  assert.doesNotMatch(we, /task-scoped red-green verification/i);
  assert.match(se, /planned verification/i);
  assert.doesNotMatch(se, /task-scoped red-green verification/i);
});
