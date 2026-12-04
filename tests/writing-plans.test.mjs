import test from 'node:test';
import assert from 'node:assert/strict';
import {
  readPluginFile,
  parseFrontmatter,
  assertLinksResolve,
  assertNoForbiddenTerms,
} from './helpers.mjs';

test('writing-plans SKILL.md frontmatter uses third-person description <= 220 chars hooking /plan, design_spec.md, and implementation_plan.md', () => {
  const raw = readPluginFile('skills/writing-plans/SKILL.md');
  const { data, hasFrontmatter } = parseFrontmatter(raw);

  assert.equal(hasFrontmatter, true);
  assert.equal(data.name, 'writing-plans');
  assert.equal(data['disable-model-invocation'], undefined);
  assert.equal(typeof data.description, 'string');
  assert.match(data.description, /^(?:Write|Author)\b/);
  assert.match(data.description, /\/plan\b/);
  assert.match(data.description, /design_spec\.md/);
  assert.match(data.description, /implementation_plan\.md/);
  assert.ok(
    data.description.length > 0 && data.description.length <= 220,
    `description must be <= 220 chars, got ${data.description.length}`,
  );
});

test('writing-plans resolves links, avoids forbidden terms, and integrates verify-plan.mjs and isolated Goldfish agents', () => {
  const skill = readPluginFile('skills/writing-plans/SKILL.md');

  assertLinksResolve('skills/writing-plans/SKILL.md');
  assertNoForbiddenTerms('skills/writing-plans/SKILL.md', [
    /chore\(wave-/,
    /chore\(task-/,
  ]);

  // Pre-Goldfish deterministic verifier link, --cwd invocation, and exit 1 / exit 2 handling
  assert.match(skill, /\.\.\/\.\.\/scripts\/verify-plan\.mjs/);
  assert.match(skill, /--cwd/);
  assert.match(skill, /exit\s*`?1`?|ok:\s*false/i);
  assert.match(skill, /exit\s*`?2`?|verify-plan\.mjs not run/i);

  // Shared plan-review reference and isolated Goldfish agent TypeNames
  assert.match(skill, /\.\.\/\.\.\/references\/PLAN-REVIEW\.md/);
  assert.match(skill, /\bplan-readiness-goldfish\b/);
  assert.match(skill, /\bcodebase-reality-goldfish\b/);

  // Zero-Decision alignment & spec-to-plan bridge
  assert.match(skill, /Zero-Decision/i);
  assert.match(skill, /Left to Builder/);
  assert.match(skill, /Authoritative Skills & Rules/);
  assert.match(skill, /## Consulted Skills & Rules/);
  assert.match(skill, /Anti-Goals/);
  assert.match(skill, /## Global Constraints/);

  // Review Focus flexibility & user-confirmed ACK provenance
  assert.match(skill, /Up to five/i);
  assert.match(skill, /None\s*—\s*checked/i);
  assert.match(skill, /\[ACK: user —/);

  // ArtifactMetadata deferral, Awaiting decisions gating, and post-ESCALATE resume
  assert.match(
    skill,
    /Awaiting decisions[^\n]*UserFacing:\s*true,\s*RequestFeedback:\s*false|UserFacing:\s*true,\s*RequestFeedback:\s*false[^\n]*Awaiting decisions/i,
  );
  assert.match(skill, /ESCALATE[^\n]*resume|post-`?ESCALATE`?\s*resume/i);

  // 3-slash file:/// URI and explicit read_file executor links for Proceed handoff
  assert.match(skill, /file:\/\/\//);
  assert.match(skill, /\.\.\/wave-exec\/SKILL\.md/);
  assert.match(skill, /\.\.\/serial-exec\/SKILL\.md/);
  assert.match(skill, /read_file/);
  assert.match(skill, /\*\*Proceed\*\*/);

  // Section completion gates (>= 4)
  const completionGates = skill.match(/\*Completion criterion\*/gi) ?? [];
  assert.ok(
    completionGates.length >= 4,
    `Expected >= 4 *Completion criterion* gates, found ${completionGates.length}`,
  );
});
