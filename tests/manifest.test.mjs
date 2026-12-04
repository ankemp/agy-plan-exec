import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  PLUGIN_ROOT,
  ALLOWED_MANIFEST_KEYS,
  readPluginFile,
  assertLinksResolve,
  assertNoForbiddenTerms,
} from './helpers.mjs';

test('plugin.json has valid AGY manifest schema and allowed keys only', () => {
  const manifest = JSON.parse(readPluginFile('plugin.json'));
  for (const key of Object.keys(manifest)) {
    assert.ok(ALLOWED_MANIFEST_KEYS.has(key), `unexpected top-level key: ${key}`);
  }
  assert.equal(manifest.name, 'agy-plan-exec');
  assert.equal(manifest.displayName, 'AGY Plan & Exec');
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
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
    'rules/AGENTS.md',
    'references/STRATEGIC-REVIEW.md',
    'references/SWARM-BOARD.md',
    'references/PLAN-REVIEW.md',
  ]) {
    assert.ok(readme.includes(component), `README.md must document ${component}`);
  }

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
