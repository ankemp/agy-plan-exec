import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  PLUGIN_ROOT,
  ALLOWED_MANIFEST_KEYS,
  readPluginFile,
  parseFrontmatter,
  assertLinksResolve,
  assertNoForbiddenTerms,
} from './helpers.mjs';

const ALLOWED_SKILL_FRONTMATTER_KEYS = new Set([
  'name',
  'description',
  'disable-model-invocation',
  'argument-hint',
  'license',
  'metadata',
  'compatibility',
]);

test('plugin.json has valid AGY manifest schema and allowed keys only', () => {
  const manifest = JSON.parse(readPluginFile('plugin.json'));
  for (const key of Object.keys(manifest)) {
    assert.ok(ALLOWED_MANIFEST_KEYS.has(key), `unexpected top-level key: ${key}`);
  }
  assert.equal(manifest.name, 'agy-plan-exec');
  assert.equal(manifest.displayName, 'AGY Plan & Exec');
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
  assert.match(manifest.version, /^1\.2\./);
  assert.equal(typeof manifest.author, 'string');
  assert.ok(manifest.author.trim().length > 0, 'plugin.json must include non-empty author');
  assert.equal(manifest.repository, 'https://github.com/ankemp/agy-plan-exec');
  assert.equal(typeof manifest.description, 'string');
  assert.ok(manifest.description.length >= 20 && manifest.description.length <= 240);
  assert.equal(manifest.logo, 'assets/logo.svg');
  assert.ok(Array.isArray(manifest.suggestedPrompts));
  assert.equal(manifest.suggestedPrompts.length, 3);
  for (const p of manifest.suggestedPrompts) {
    assert.equal(typeof p, 'string');
    assert.ok(p.trim().length > 0);
  }
});

test('assets/logo.svg exists and is a 128x128 transparent-background SVG', () => {
  const svgPath = path.join(PLUGIN_ROOT, 'assets/logo.svg');
  assert.ok(fs.existsSync(svgPath), 'assets/logo.svg must exist');
  const svg = readPluginFile('assets/logo.svg');
  assert.match(svg, /<svg[^>]*viewBox="0 0 128 128"/);
  assert.match(svg, /width="128"/);
  assert.match(svg, /height="128"/);
});

test('README.md documents workflow, components, install/dev/verify flows, and migration hygiene', () => {
  const readme = readPluginFile('README.md');

  for (const component of [
    'brainstorming',
    'writing-plans',
    'plan-review',
    'wave-exec',
    'serial-exec',
    'agents/strategic-zoom-out-goldfish.md',
    'agents/inventive-catalyst-goldfish.md',
    'agents/plan-readiness-goldfish.md',
    'agents/codebase-reality-goldfish.md',
    'scripts/verify-plan.mjs',
    'plan.json',
    'rules/AGENTS.md',
    'references/STRATEGIC-REVIEW.md',
    'references/SWARM-BOARD.md',
    'references/PLAN-REVIEW.md',
  ]) {
    assert.ok(readme.includes(component), `README.md must document ${component}`);
  }

  assert.doesNotMatch(readme, /\bview\.json\b/, 'README.md must not reference retired view.json');
  assert.doesNotMatch(readme, /\bpure-Markdown\b/i, 'README.md must not describe plugin as pure-Markdown');

  assert.ok(
    readme.includes('agy plugin install https://github.com/ankemp/agy-plan-exec'),
    'README.md must include agy plugin install command',
  );
  assert.match(readme, /\bln -s\b/, 'README.md must include clone-and-symlink dev flow');
  assert.ok(readme.includes('agy plugin list'), 'README.md must include agy plugin list');
  assert.ok(
    readme.includes('agy plugin validate --strict'),
    'README.md must include agy plugin validate --strict',
  );
  assert.ok(
    readme.includes('~/.gemini/config/skills/'),
    'README.md must include migration guidance for ~/.gemini/config/skills/',
  );
  assert.ok(
    readme.includes('~/.gemini/GEMINI.md'),
    'README.md must include migration guidance for ~/.gemini/GEMINI.md',
  );

  assertLinksResolve('README.md');
  assertNoForbiddenTerms('README.md');
});

test('every bundled skill directory has valid SKILL.md frontmatter matching directory name', () => {
  const skillsDir = path.join(PLUGIN_ROOT, 'skills');
  const dirs = fs
    .readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

  assert.ok(dirs.length > 0, 'skills/ must contain at least one skill directory');

  for (const dir of dirs) {
    const relPath = path.join('skills', dir, 'SKILL.md');
    const fullPath = path.join(PLUGIN_ROOT, relPath);
    assert.ok(fs.existsSync(fullPath), `${relPath} must exist`);

    const { data, hasFrontmatter } = parseFrontmatter(readPluginFile(relPath));
    assert.ok(hasFrontmatter, `${relPath} must have YAML frontmatter`);
    assert.equal(data.name, dir, `${relPath} frontmatter name must equal directory "${dir}"`);
    assert.equal(typeof data.description, 'string', `${relPath} must have a string description`);
    assert.ok(data.description.trim().length > 0, `${relPath} description must be non-empty`);

    for (const key of Object.keys(data)) {
      assert.ok(
        ALLOWED_SKILL_FRONTMATTER_KEYS.has(key),
        `${relPath} has disallowed frontmatter key: ${key}`,
      );
    }
  }
});

test('agy plugin validate --strict --json reports expected components and zero findings', (t) => {
  const result = spawnSync('agy', ['plugin', 'validate', PLUGIN_ROOT, '--strict', '--json'], {
    encoding: 'utf8',
  });

  if (result.error && result.error.code === 'ENOENT') {
    t.skip('agy CLI not found on PATH');
    return;
  }

  assert.equal(
    result.status,
    0,
    `agy plugin validate exited ${result.status}: ${result.stderr || result.stdout}`,
  );

  const report = JSON.parse(result.stdout);
  assert.equal(report.components?.agents, 4);
  assert.equal(report.components?.skills, 5);
  assert.equal(report.components?.rules, 1);

  const blockingFindings = (report.findings ?? []).filter(
    (f) => f.severity === 'error' || f.severity === 'warning',
  );
  assert.equal(
    blockingFindings.length,
    0,
    `Unexpected strict validation findings: ${JSON.stringify(blockingFindings)}`,
  );
});
