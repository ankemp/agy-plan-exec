import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { verifyPlan } from '../scripts/verify-plan.mjs';

const REPO_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const SCRIPT_PATH = path.join(REPO_ROOT, 'scripts', 'verify-plan.mjs');

const tempDirs = [];

function makeTempRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-plan-'));
  tempDirs.push(dir);
  return dir;
}

function writeFile(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

after(() => {
  for (const dir of tempDirs) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('scripts/verify-plan.mjs', () => {
  it('passes on a valid plan, ignores Create:/Test: and fenced code blocks, and computes Adaptive Gate', () => {
    const repo = makeTempRepo();
    writeFile(path.join(repo, 'AGENTS.md'), '# Repo rules\n');
    writeFile(path.join(repo, '.agents/rules/style.md'), '# Style\n');
    writeFile(path.join(repo, 'spec.md'), '# Spec\n');
    writeFile(path.join(repo, 'src/app.js'), 'l1\nl2\nl3\nl4\nl5\n');
    writeFile(path.join(repo, 'db/schema.sql'), 's1\ns2\ns3\n');

    const specUrl = pathToFileURL(path.join(repo, 'spec.md')).href;
    const planPath = path.join(repo, 'plan.md');
    writeFile(
      planPath,
      [
        '# Sample Plan',
        '',
        '**Status:** Ready (Goldfish verified)',
        `**Spec:** [spec.md](${specUrl})`,
        '',
        '## Consulted Skills & Rules',
        '',
        '- `AGENTS.md`',
        '',
        '### Task 1: Update app and schema',
        '',
        '**Files:**',
        '- Modify: `src/app.js:1-5`',
        '- Modify: `db/schema.sql:1-3`',
        '- Test: `tests/app.test.mjs`',
        '',
        '**Interfaces:**',
        '- Consumes: Existing config',
        '- Produces: Updated app',
        '',
        '```markdown',
        '### Task 99: Example inside fence',
        '- Modify: `fake/nonexistent.js:1-99`',
        '- [UNVERIFIED: example inside fence]',
        '```',
        '',
        '### Task 2: Add new module',
        '',
        '**Files:**',
        '- Create: `src/new.js`',
        '',
        '**Interfaces:**',
        '- Consumes: Updated app',
        '- Produces: `newHelper()`',
        '',
        '````markdown',
        '```js',
        '- Delete: `another/fake.js`',
        '```',
        '````',
      ].join('\n'),
    );

    const result = verifyPlan(planPath, { cwd: repo });

    assert.equal(result.ok, true);
    assert.deepEqual(result.errors, []);
    assert.equal(result.status, 'Ready (Goldfish verified)');
    assert.equal(result.specPath, path.join(repo, 'spec.md'));
    assert.equal(result.taskCount, 2);
    assert.deepEqual(result.missingPaths, []);
    assert.deepEqual(result.invalidLineRanges, []);
    assert.deepEqual(result.missingAuthoritativePaths, []);
    assert.deepEqual(result.tasksMissingInterfaces, []);
    assert.deepEqual(result.unverifiedTags, []);
    assert.deepEqual(result.ackTags, []);
    assert.ok(result.touchedFiles.includes('src/app.js'));
    assert.ok(result.touchedFiles.includes('src/new.js'));
    assert.ok(result.touchedFiles.includes('db/schema.sql'));
    assert.ok(!result.touchedFiles.includes('tests/app.test.mjs'));
    assert.ok(result.authoritativePaths.includes(path.join(repo, 'AGENTS.md')));
    assert.ok(result.authoritativePaths.includes(path.join(repo, '.agents/rules/style.md')));
    assert.equal(result.adaptiveGate.taskCountMet, false);
    assert.equal(result.adaptiveGate.touchedFilesMet, true);
    assert.equal(result.adaptiveGate.hasUnverified, false);
    assert.equal(result.adaptiveGate.triggersGoldfish, true);
    assert.equal(result.adaptiveGate.semanticSignalsToCheck.length, 3);
  });

  it('flags missing Modify/Delete paths, out-of-bounds line ranges, missing interfaces, missing authoritative paths, and tags with 1-based line numbers', () => {
    const repo = makeTempRepo();
    writeFile(path.join(repo, 'src/app.js'), 'l1\nl2\nl3\nl4\nl5\n');

    const planPath = path.join(repo, 'plan.md');
    const lines = [
      '# Broken Plan', // 1
      '', // 2
      '**Status:** Draft', // 3
      '**Spec:** none', // 4
      '', // 5
      '## Consulted Skills & Rules', // 6
      '', // 7
      '- `missing/rule.md`', // 8
      '', // 9
      '```text', // 10
      '[UNVERIFIED: ignored inside fence]', // 11
      '```', // 12
      '', // 13
      '### Task 1: Missing paths and bad range', // 14
      '', // 15
      '**Files:**', // 16
      '- Modify: `src/missing.js`', // 17
      '- Delete: `src/gone.js`', // 18
      '- Modify: `src/app.js:2-50`', // 19
      '', // 20
      '**Interfaces:**', // 21
      '- Consumes: Nothing', // 22
      '', // 23
      'Note: [UNVERIFIED: check API] and [ACK: accepted]', // 24
    ];
    writeFile(planPath, lines.join('\n'));

    const result = verifyPlan(planPath, { cwd: repo });

    assert.equal(result.ok, false);
    assert.equal(result.specPath, null);
    assert.deepEqual(result.missingPaths, ['src/missing.js', 'src/gone.js']);
    assert.deepEqual(result.invalidLineRanges, [
      { file: 'src/app.js', start: 2, end: 50, lineCount: 5 },
    ]);
    assert.equal(result.missingAuthoritativePaths.length, 1);
    assert.equal(result.tasksMissingInterfaces.length, 1);
    assert.equal(result.unverifiedTags.length, 1);
    assert.equal(result.unverifiedTags[0].line, 24);
    assert.match(result.unverifiedTags[0].text, /UNVERIFIED/);
    assert.equal(result.ackTags.length, 1);
    assert.equal(result.ackTags[0].line, 24);
    assert.match(result.ackTags[0].text, /ACK:/);
    assert.equal(result.adaptiveGate.hasUnverified, true);
    assert.equal(result.adaptiveGate.triggersGoldfish, true);
    assert.ok(result.errors.length >= 4);
  });

  it('handles single :line ranges, trailing newlines, Test: exclusion, non-test config files, and missing Spec:', () => {
    const repo = makeTempRepo();
    writeFile(path.join(repo, 'src/app.js'), 'l1\nl2\nl3\nl4\nl5\n');
    writeFile(path.join(repo, 'config/settings.yml'), 'key: val\n');
    writeFile(path.join(repo, 'src/empty.js'), '');

    const planPath = path.join(repo, 'plan.md');
    writeFile(
      planPath,
      [
        '# Edge Case Plan',
        '',
        '**Status:** Draft',
        '**Spec:** `docs/missing-spec.md`',
        '',
        '## Consulted Skills & Rules',
        '- "none listed"',
        '',
        '### Task 1: Exact last line and Test exclusion',
        '- Modify: `src/app.js:5`',
        '- Modify: `config/settings.yml:1`',
        '- Test: `tests/brand-new.test.mjs`',
        '- Consumes: A',
        '- Produces: B',
        '',
        '### Task 2: Out-of-bounds single line and empty file',
        '- Modify: `src/app.js:6`',
        '- Modify: `src/empty.js:1`',
        '- Consumes: B',
        '- Produces: C',
        '',
        '### Task 3: Third task triggers taskCountMet',
        '- Create: `skills/demo/SKILL.md`',
        '- Consumes: C',
        '- Produces: D',
      ].join('\n'),
    );

    const result = verifyPlan(planPath, { cwd: repo });

    assert.equal(result.ok, false);
    assert.equal(result.taskCount, 3);
    assert.equal(result.adaptiveGate.taskCountMet, true);
    assert.deepEqual(result.missingPaths, []);
    assert.deepEqual(result.missingAuthoritativePaths, []);
    assert.deepEqual(result.invalidLineRanges, [
      { file: 'src/app.js', start: 6, end: 6, lineCount: 5 },
      { file: 'src/empty.js', start: 1, end: 1, lineCount: 0 },
    ]);
    assert.ok(result.touchedFiles.includes('config/settings.yml'));
    assert.ok(result.touchedFiles.includes('skills/demo/SKILL.md'));
    assert.ok(!result.touchedFiles.includes('tests/brand-new.test.mjs'));
    assert.ok(result.errors.some((e) => /Spec/i.test(e)));
  });

  it('CLI exits 0 on valid plan, 1 on structural errors or missing planPath with JSON stdout, and 2 on invalid args', () => {
    const repo = makeTempRepo();
    writeFile(path.join(repo, 'src/app.js'), 'a\nb\n');

    const validPlan = path.join(repo, 'valid.md');
    writeFile(
      validPlan,
      [
        '# Valid CLI Plan',
        '**Status:** Ready',
        '### Task 1: One',
        '- Modify: `src/app.js:1-2`',
        '- Consumes: None',
        '- Produces: Output',
      ].join('\n'),
    );

    const okOut = execFileSync(process.execPath, [SCRIPT_PATH, validPlan, '--cwd', repo], {
      encoding: 'utf8',
    });
    const okJson = JSON.parse(okOut);
    assert.equal(okJson.ok, true);
    assert.equal(okJson.taskCount, 1);

    const symlinkScript = path.join(repo, 'verify-plan-link.mjs');
    fs.symlinkSync(SCRIPT_PATH, symlinkScript);
    const linkOut = execFileSync(process.execPath, [symlinkScript, validPlan, '--cwd', repo], {
      encoding: 'utf8',
    });
    assert.equal(JSON.parse(linkOut).ok, true);

    const invalidPlan = path.join(repo, 'invalid.md');
    writeFile(
      invalidPlan,
      [
        '# Invalid CLI Plan',
        '### Task 1: Missing',
        '- Modify: `src/nope.js`',
        '- Consumes: None',
        '- Produces: None',
      ].join('\n'),
    );

    const failRun = spawnSync(process.execPath, [SCRIPT_PATH, invalidPlan, '--cwd', repo], {
      encoding: 'utf8',
    });
    assert.equal(failRun.status, 1);
    const failJson = JSON.parse(failRun.stdout);
    assert.equal(failJson.ok, false);
    assert.deepEqual(failJson.missingPaths, ['src/nope.js']);

    const missingPlanPath = path.join(repo, 'does-not-exist.md');
    const missingRun = spawnSync(process.execPath, [SCRIPT_PATH, missingPlanPath, '--cwd', repo], {
      encoding: 'utf8',
    });
    assert.equal(missingRun.status, 1);
    const missingJson = JSON.parse(missingRun.stdout);
    assert.equal(missingJson.ok, false);
    assert.match(missingJson.errors[0], /Plan file not found/);

    const badArgsRun = spawnSync(process.execPath, [SCRIPT_PATH, '--unknown'], {
      encoding: 'utf8',
    });
    assert.equal(badArgsRun.status, 2);
  });
});
