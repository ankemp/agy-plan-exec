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

test('SWARM-BOARD.md and executors migrate to plan.json and prohibit view.json', () => {
  const sb = readPluginFile('references/SWARM-BOARD.md');
  const we = readPluginFile('skills/wave-exec/SKILL.md');
  const se = readPluginFile('skills/serial-exec/SKILL.md');

  assert.match(sb, /\.system_generated\/swarm\/plan\.json/);
  assert.match(sb, /"goal"/);
  assert.match(sb, /"tasks"/);
  assert.match(sb, /"threads"/);
  assert.match(sb, /never\s+write.*view\.json/i);
  assert.match(sb, /view\.json.*overrides.*plan\.json/i);
  assert.match(sb, /hive\.js.*board\.jsonl|board\.jsonl.*hive\.js/is);
  assert.match(sb, /\[done\]/);
  assert.match(sb, /zero\s+`?@`?\s*mentions/i);
  assert.match(sb, /Screenshot:/);
  assert.match(sb, />=\s*2|at least 2/i);
  assert.match(sb, /<last-seen-seq>.*0|initialized to `0`/is);
  assert.match(sb, /swarm\{action:\s*"model"/);

  for (const [name, doc] of [
    ['wave-exec', we],
    ['serial-exec', se],
  ]) {
    assert.match(doc, /plan\.json/, `${name} must reference plan.json`);
    assert.doesNotMatch(doc, /view\.json/, `${name} must not reference view.json`);
  }
});

test('wave-exec and serial-exec enforce H1 headings, Turn 1 preflight, EGM brief propagation, wait loop, and finalization', () => {
  const we = readPluginFile('skills/wave-exec/SKILL.md');
  const se = readPluginFile('skills/serial-exec/SKILL.md');

  assert.match(we, /^# Wave Execution$/m);
  assert.match(se, /^# Serial Execution$/m);

  for (const [name, doc] of [
    ['wave-exec', we],
    ['serial-exec', se],
  ]) {
    assert.match(doc, /\*\*Status:\*\*\s*Ready/, `${name} must check **Status:** Ready`);
    assert.match(doc, /git status --porcelain/, `${name} must check git status --porcelain`);
    assert.match(doc, /git rev-parse --verify HEAD/, `${name} must check git rev-parse --verify HEAD`);

    assert.match(doc, /\[SPEC_PATH\]|Spec\b/, `${name} must pass Spec in worker briefs`);
    assert.match(doc, /Consulted Skills & Rules/, `${name} must pass Consulted Skills & Rules in worker briefs`);
    assert.match(doc, /Never call swarm\{action:\s*"add"\}/, `${name} must forbid worker sub-helpers`);
    assert.match(doc, /\[UNVERIFIED\]/, `${name} must define [UNVERIFIED] worker handling`);

    assert.match(doc, /git diff --name-only/, `${name} must run git diff --name-only boundary check`);
    assert.match(doc, /revert.*escalat|escalat.*revert/is, `${name} must define revert/escalate action on out-of-scope edits`);

    assert.match(doc, /<last-seen-seq>.*0|0.*<last-seen-seq>/is, `${name} must initialize <last-seen-seq> to 0`);
    assert.match(doc, /mentions_only:\s*false/, `${name} must use mentions_only: false on swarm_wait`);

    assert.match(doc, /walkthrough\.md/, `${name} must specify walkthrough.md`);
    assert.match(doc, /<appDataDir>\/brain\/<conversation-id>\/walkthrough\.md/, `${name} must specify brain path for walkthrough.md`);
    assert.match(doc, /RequestFeedback:\s*false/, `${name} must set RequestFeedback: false`);
    assert.match(doc, /\*\*Status:\*\*\s*Completed/, `${name} must set **Status:** Completed`);

    assert.match(doc, /(?:wave|serial)-integrator/, `${name} must define Section 4 repair-worker fallback`);
    assert.match(doc, /max\s*2/i, `${name} must define retry cap`);

    assert.match(doc, /file:\/\/\//, `${name} must use 3-slash file:/// URIs`);
    assert.doesNotMatch(doc, /file:\/\/(?!\/)/, `${name} must not use 2-slash file:// URIs`);
  }
});

test('wave-exec enforces disjoint concurrent waves, share worktree rules, cherry-pick recovery, and post-landing verifier', () => {
  const we = readPluginFile('skills/wave-exec/SKILL.md');

  assert.match(we, /disjoint/i);
  assert.match(we, /shared.*(?:ports|DBs|resources)|(?:ports|DBs|resources).*disjoint/is);
  assert.match(we, /\.gitignore.*(?:node_modules|\.venv|\.env)/is);
  assert.match(we, /ln -s/);
  assert.match(we, /workspace:\s*"inherit"/);

  // Replacement worker rules: explicit workspace: "share" without fork across killed share worktrees, plus inherit dirty-tree reset
  assert.match(we, /<roster-name>-2.*workspace:\s*"share"|workspace:\s*"share".*<roster-name>-2/is);
  assert.match(we, /never.*fork.*share|never.*pass.*fork/is);
  assert.match(we, /git checkout -- \./);

  // Cherry-pick abort + wave-integrator + sharded branch enumeration + post-landing verifier + monitor
  assert.match(we, /git cherry-pick --abort/);
  assert.match(we, /wave-integrator/);
  assert.match(we, /<name>-1\.\.<name>-k/);
  assert.match(we, /swarm\{action:\s*"status"\}/);
  assert.match(we, /verifier[\s\S]*Section 3|Section 3[\s\S]*verifier|post-landing[\s\S]*verifier|after Step 3\.2[\s\S]*verifier/i);
  assert.match(we, /swarm_monitor/);
});

test('serial-exec defines scoped dirty-tree reset before replacement worker', () => {
  const se = readPluginFile('skills/serial-exec/SKILL.md');

  assert.match(se, /git checkout -- \./);
  assert.match(se, /Create:.*Test:|declared.*Create:/is);
  assert.match(se, /unrelated untracked|outside.*Files:/is);
  assert.match(se, /escalate/i);
  assert.match(se, /<roster-name>-2/);
});
