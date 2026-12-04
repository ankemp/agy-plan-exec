import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseFrontmatter, FORBIDDEN_TERMS } from './helpers.mjs';

describe('helpers.mjs parseFrontmatter and FORBIDDEN_TERMS', () => {
  it('parses YAML flow arrays and block lists into string arrays', () => {
    const flowDoc = [
      '---',
      'name: sample-agent',
      'mainAgent: false',
      'tools: [read_file, "send_message", \'run_command\']',
      '---',
      '# Body',
    ].join('\n');
    const flow = parseFrontmatter(flowDoc);
    assert.deepEqual(flow.data.tools, ['read_file', 'send_message', 'run_command']);
    assert.equal(flow.data.mainAgent, false);

    const blockDoc = [
      '---',
      'name: sample-agent',
      'tools:',
      '  - read_file',
      '  - send_message',
      'subagent: true',
      '---',
      '# Body',
    ].join('\n');
    const block = parseFrontmatter(blockDoc);
    assert.deepEqual(block.data.tools, ['read_file', 'send_message']);
    assert.equal(block.data.subagent, true);
  });

  it('handles empty flow arrays, quoted block items, and trailing block lists', () => {
    const doc = [
      '---',
      'empty: []',
      'blank:',
      'next: value',
      'description: >-',
      '  Multi-line',
      '  folded text',
      'tools:',
      '  - "read_file"',
      '  - \'send_message\'',
      '---',
      'Body',
    ].join('\n');
    const parsed = parseFrontmatter(doc);
    assert.deepEqual(parsed.data.empty, []);
    assert.equal(parsed.data.blank, '');
    assert.equal(parsed.data.next, 'value');
    assert.equal(parsed.data.description, 'Multi-line folded text');
    assert.deepEqual(parsed.data.tools, ['read_file', 'send_message']);
    assert.equal(parsed.body, 'Body');
  });

  it('includes legacy Cascade and foreign agent tool names in FORBIDDEN_TERMS', () => {
    const samples = [
      'view_file',
      'write_to_file',
      'replace_file_content',
      'multi_replace_file_content',
      'notify_user',
      'task_boundary',
      'Agent tool',
      'spawn_agent',
      'isolated subagents',
    ];
    for (const sample of samples) {
      assert.ok(
        FORBIDDEN_TERMS.some((pattern) => pattern.test(sample)),
        `Expected FORBIDDEN_TERMS to match ${JSON.stringify(sample)}`
      );
    }
  });
});
