import test from 'node:test';
import assert from 'node:assert/strict';
import {
  readPluginFile,
  parseFrontmatter,
  assertLinksResolve,
  assertNoForbiddenTerms,
} from './helpers.mjs';

const ALLOWED_AGENT_TOOLS = new Set(['read_file', 'run_command', 'send_message']);
const EXTRA_FORBIDDEN = [/\bgrep_search\b/, /\bfind_by_name\b/, /\blist_dir\b/];

const AGENT_SPECS = [
  {
    name: 'strategic-zoom-out-goldfish',
    relPath: 'agents/strategic-zoom-out-goldfish.md',
    tools: ['read_file', 'run_command', 'send_message'],
    commandExecutionPolicy: 'sandbox',
  },
  {
    name: 'inventive-catalyst-goldfish',
    relPath: 'agents/inventive-catalyst-goldfish.md',
    tools: ['read_file', 'send_message'],
    commandExecutionPolicy: 'off',
  },
  {
    name: 'plan-readiness-goldfish',
    relPath: 'agents/plan-readiness-goldfish.md',
    tools: ['read_file', 'send_message'],
    commandExecutionPolicy: 'off',
  },
  {
    name: 'codebase-reality-goldfish',
    relPath: 'agents/codebase-reality-goldfish.md',
    tools: ['read_file', 'run_command', 'send_message'],
    commandExecutionPolicy: 'sandbox',
  },
];

const TRIZ_PATTERNS = [
  'Segmentation',
  'Extraction',
  'Preliminary Action',
  'Beforehand Cushioning',
  'Inversion',
  'Dynamics',
  'Blessing in Disguise',
  'Intermediary',
  'Self-Service',
  'Cheap Dispensables',
];

test('all 4 Goldfish agents have valid isolated frontmatter, exact tool allowlists, and send_message output', () => {
  for (const spec of AGENT_SPECS) {
    const raw = readPluginFile(spec.relPath);
    const { data, body, hasFrontmatter } = parseFrontmatter(raw);

    assert.equal(hasFrontmatter, true, `${spec.relPath} must have YAML frontmatter`);
    assert.equal(data.name, spec.name, `${spec.relPath} name must match filename stem`);
    assert.equal(typeof data.description, 'string', `${spec.relPath} requires string description`);
    assert.ok(
      data.description.trim().length > 0 && data.description.length <= 220,
      `${spec.relPath} description must be 1..220 chars (got ${data.description.length})`,
    );

    assert.equal(data.mainAgent, false, `${spec.relPath} must set mainAgent: false`);
    assert.equal(data.subagent, true, `${spec.relPath} must set subagent: true`);
    assert.equal(data.model, 'inherit', `${spec.relPath} must set model: inherit`);
    assert.equal(data.inheritMcp, false, `${spec.relPath} must set inheritMcp: false`);
    assert.equal(
      data.inheritCustomizations,
      false,
      `${spec.relPath} must set inheritCustomizations: false`,
    );

    assert.ok(Array.isArray(data.tools), `${spec.relPath} tools must be a YAML list`);
    assert.deepEqual(data.tools, spec.tools, `${spec.relPath} tools must match exact allowlist`);
    for (const toolName of data.tools) {
      assert.ok(
        ALLOWED_AGENT_TOOLS.has(toolName),
        `${spec.relPath} contains unallowed tool: ${toolName}`,
      );
    }

    assert.equal(
      data.commandExecutionPolicy,
      spec.commandExecutionPolicy,
      `${spec.relPath} commandExecutionPolicy must be ${spec.commandExecutionPolicy}`,
    );

    assert.match(body, /\bsend_message\b/, `${spec.relPath} must require returning via send_message`);
    assertLinksResolve(spec.relPath);
    assertNoForbiddenTerms(spec.relPath, EXTRA_FORBIDDEN);
  }
});

test('plan-readiness-goldfish enforces Paraphrase First (even on LGTM), Zero-Decision, Consumes/Produces, and [ACK: user —] provenance', () => {
  const { body } = parseFrontmatter(readPluginFile('agents/plan-readiness-goldfish.md'));

  assert.match(body, /\[PLAN_PATH\]/);
  assert.match(body, /\[SPEC_PATH\]/);
  assert.match(body, /## Paraphrase First/);
  assert.match(body, /What this plan builds/);
  assert.match(body, /How the existing system works, per this plan/);
  assert.match(body, /always[\s\S]*Paraphrase First[\s\S]*## Findings|## Paraphrase First[\s\S]*always[\s\S]*before[\s\S]*## Findings[\s\S]*LGTM/i);
  assert.match(body, /## Findings/);
  assert.match(body, /Zero-Decision/i);
  assert.match(body, /Consumes/);
  assert.match(body, /Produces/);
  assert.match(body, /\[UNVERIFIED\]/);
  assert.match(body, /tombstone tests?/i);
  assert.match(body, /Pre-Review Exclusions/);
  assert.match(body, /\[ACK:\s*user\s*—/);
  assert.match(body, /unconfirmed/i);
  assert.match(body, /LGTM/);
  assert.match(body, /\[Blocker\]/);
  assert.match(body, /\[Major\]/);
});

test('codebase-reality-goldfish enforces Tier 1 > Tier 2, spec exclusions + legacy drift, read-only shell checks, Create exclusion, and ## Checked proof-of-work', () => {
  const { body } = parseFrontmatter(readPluginFile('agents/codebase-reality-goldfish.md'));

  assert.match(body, /\[PLAN_PATH\]/);
  assert.match(body, /\[AUTHORITATIVE_PATHS\]/);
  assert.match(body, /\[SPEC_PATH\]/);
  assert.match(body, /Pre-Review Exclusions/);
  assert.match(body, /Legacy Drift Decisions/);
  assert.match(body, /Tier 1\s*>\s*Tier 2/);
  assert.match(body, /\[ACK:\s*user\s*—/);
  assert.match(body, /unconfirmed/i);
  assert.match(body, /run_command/);
  assert.match(body, /git grep/);
  assert.match(body, /\brg\b/);
  assert.match(body, /Contradicts the Code/);
  assert.match(body, /Non-Existent References/);
  assert.match(body, /Delete:/);
  assert.match(body, /Create:/);
  assert.match(body, /Tier[- ]1[- ]compliant reuse/i);
  assert.match(body, /## Checked/);
  assert.match(body, /## Findings/);
  assert.ok(
    body.indexOf('## Checked') < body.indexOf('## Findings'),
    'codebase-reality-goldfish must emit ## Checked before ## Findings',
  );
  assert.match(body, /LGTM/);
  assert.match(body, /\[Blocker\]/);
  assert.match(body, /\[Major\]/);
});

test('strategic-zoom-out-goldfish enforces Tier 1 > Tier 2, problem altitude, YAGNI, spec gaps, exclusions check, and ## Checked proof-of-work', () => {
  const { body } = parseFrontmatter(readPluginFile('agents/strategic-zoom-out-goldfish.md'));

  assert.match(body, /\[SPEC_PATH\]/);
  assert.match(body, /\[AUTHORITATIVE_PATHS\]/);
  assert.match(body, /Tier 1\s*>\s*Tier 2/);
  assert.match(body, /problem altitude/i);
  assert.match(body, /\bYAGNI\b/);
  assert.match(body, /spec gaps?/i);
  assert.match(body, /\[LEGACY DRIFT\]/);
  assert.match(body, /Pre-Review Exclusions/);
  assert.match(body, /\[ACK:\s*user\s*—/);
  assert.match(body, /unconfirmed/i);
  assert.match(body, /run_command/);
  assert.match(body, /git grep/);
  assert.match(body, /\brg\b/);
  assert.match(body, /## Checked/);
  assert.match(body, /## Findings/);
  assert.ok(
    body.indexOf('## Checked') < body.indexOf('## Findings'),
    'strategic-zoom-out-goldfish must emit ## Checked before ## Findings',
  );
  assert.match(body, /LGTM/);
  assert.match(body, /\[Blocker\]/);
  assert.match(body, /\[Major\]/);
});

test('inventive-catalyst-goldfish enforces Step 0 trade-off quote, early exit via send_message, <= 2 Major proposals with Secondary Liabilities, and all 10 TRIZ patterns', () => {
  const { body } = parseFrontmatter(readPluginFile('agents/inventive-catalyst-goldfish.md'));

  assert.match(body, /\[SPEC_PATH\]/);
  assert.match(body, /Step 0/);
  assert.match(body, /Approaches \/ Alternatives Weighed/);
  assert.match(body, /No false compromise detected/);
  assert.match(body, /(?:at most 2|<= 2)[\s\S]*\[Major\]/i);
  assert.match(body, /Secondary Liabilities/);
  assert.match(body, /Step 0[\s\S]*send_message|early exit[\s\S]*send_message/i);

  for (const pattern of TRIZ_PATTERNS) {
    assert.ok(body.includes(pattern), `inventive-catalyst-goldfish missing TRIZ pattern: ${pattern}`);
  }
});
