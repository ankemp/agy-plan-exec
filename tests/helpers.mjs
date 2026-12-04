import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PLUGIN_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

export const ALLOWED_MANIFEST_KEYS = new Set([
  'name',
  'displayName',
  'version',
  'description',
  'logo',
  'suggestedPrompts',
  'author',
  'homepage',
  'repository',
  'disabled',
]);

export const FORBIDDEN_TERMS = Object.freeze([
  /superpowers:/,
  /docs\/superpowers\/specs\//,
  /\bTask tool\b/,
  /\bSkill tool\b/,
  /\bTodoWrite\b/,
  /\bAskUserQuestion\b/,
  /\bCLAUDE\.md\b/,
  /\.claude\//,
  /\/Users\//,
  /primeradiant\.com/,
  /file:\/\/\/Users\//,
  /\bview_file\b/,
  /\bwrite_to_file\b/,
  /\breplace_file_content\b/,
  /\bmulti_replace_file_content\b/,
  /\bnotify_user\b/,
  /\btask_boundary\b/,
  /\bAgent tool\b/,
  /\bspawn_agent\b/,
  /\bisolated subagents\b/,
]);

export function readPluginFile(relPath) {
  return fs.readFileSync(path.join(PLUGIN_ROOT, relPath), 'utf8');
}

function unquoteScalar(value) {
  if (
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")))
  ) {
    return value.slice(1, -1);
  }
  return value;
}

export function parseFrontmatter(markdown) {
  const match = markdown.match(/^---\r?\n(?:([\s\S]*?)\r?\n)?---(?:\r?\n|$)/);
  if (!match) {
    return { data: {}, body: markdown, hasFrontmatter: false };
  }

  const rawBlock = match[1] ?? '';
  const body = markdown.slice(match[0].length);
  const data = {};
  const lines = rawBlock.split(/\r?\n/);

  let currentKey = null;
  let blockStyle = null;
  let blockLines = [];

  const flushBlock = () => {
    if (currentKey !== null && blockStyle !== null) {
      const joiner = blockStyle.startsWith('>') ? ' ' : '\n';
      data[currentKey] = blockLines.map((l) => l.trim()).join(joiner).trim();
    }
    currentKey = null;
    blockStyle = null;
    blockLines = [];
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (blockStyle !== null) {
      if (/^\s+/.test(line) || line.trim() === '') {
        blockLines.push(line);
        continue;
      }
      flushBlock();
    }

    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    const kv = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!kv) {
      continue;
    }

    const [, key, rawVal] = kv;
    const val = rawVal.trim();

    if (val === '>' || val === '>-' || val === '|' || val === '|-') {
      currentKey = key;
      blockStyle = val;
      blockLines = [];
      continue;
    }

    if (val.startsWith('[') && val.endsWith(']')) {
      const inner = val.slice(1, -1).trim();
      data[key] = inner
        ? inner
            .split(',')
            .map((item) => unquoteScalar(item.trim()))
            .filter((item) => item.length > 0)
        : [];
      continue;
    }

    if (val === '') {
      const items = [];
      let j = i + 1;
      while (j < lines.length) {
        const nextLine = lines[j];
        const nextTrimmed = nextLine.trim();
        if (nextTrimmed === '' || nextTrimmed.startsWith('#')) {
          j += 1;
          continue;
        }
        const listMatch = nextLine.match(/^\s*-\s+(.+)$/);
        if (!listMatch) {
          break;
        }
        items.push(unquoteScalar(listMatch[1].trim()));
        j += 1;
      }
      if (items.length > 0) {
        data[key] = items;
        i = j - 1;
        continue;
      }
    }

    if (val === 'true') {
      data[key] = true;
    } else if (val === 'false') {
      data[key] = false;
    } else {
      data[key] = unquoteScalar(val);
    }
  }

  flushBlock();
  return { data, body, hasFrontmatter: true };
}

function stripFencedCodeBlocks(markdown) {
  const lines = markdown.split(/\r?\n/);
  const kept = [];
  let fenceChar = null;
  let fenceLen = 0;

  for (const line of lines) {
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (fenceChar === null) {
        fenceChar = marker[0];
        fenceLen = marker.length;
        continue;
      }
      if (marker[0] === fenceChar && marker.length >= fenceLen && /^\s*(`{3,}|~{3,})\s*$/.test(line)) {
        fenceChar = null;
        fenceLen = 0;
        continue;
      }
    }
    if (fenceChar === null) {
      kept.push(line);
    }
  }

  return kept.join('\n');
}

function stripInlineCode(text) {
  return text.replace(/(`+)((?:(?!\1)[^\n])*?)\1/g, 'CODE');
}

const IGNORED_LINK_SCHEME = /^(?:https?:|file:|customization:|conversation:|mailto:)/i;

export function extractRelativeLinks(markdown) {
  const cleaned = stripInlineCode(stripFencedCodeBlocks(markdown));
  const links = [];
  const linkRegex = /\[[^\]\n]*\]\(([^)\n]+)\)/g;

  let match;
  while ((match = linkRegex.exec(cleaned)) !== null) {
    let rawTarget = match[1].trim();
    if (!rawTarget) {
      continue;
    }

    if (rawTarget.startsWith('<')) {
      const endAngle = rawTarget.indexOf('>');
      if (endAngle !== -1) {
        rawTarget = rawTarget.slice(1, endAngle).trim();
      }
    } else {
      // Drop optional markdown link title (e.g. path.md "title")
      rawTarget = rawTarget.split(/\s+/)[0];
    }

    if (!rawTarget || rawTarget.startsWith('#') || IGNORED_LINK_SCHEME.test(rawTarget)) {
      continue;
    }

    const hashIdx = rawTarget.indexOf('#');
    const cleanPath = hashIdx === -1 ? rawTarget : rawTarget.slice(0, hashIdx);
    if (cleanPath) {
      links.push(cleanPath);
    }
  }

  return links;
}

export function assertLinksResolve(relFilePath) {
  const content = readPluginFile(relFilePath);
  const links = extractRelativeLinks(content);
  const baseDir = path.dirname(path.join(PLUGIN_ROOT, relFilePath));

  for (const link of links) {
    const resolved = path.resolve(baseDir, link);
    assert.ok(
      fs.existsSync(resolved),
      `Broken relative link in ${relFilePath}: "${link}" (resolved to ${resolved})`,
    );
  }
}

export function assertNoForbiddenTerms(relFilePath, extraPatterns = []) {
  const content = readPluginFile(relFilePath);
  const patterns = [...FORBIDDEN_TERMS, ...extraPatterns];

  for (const pattern of patterns) {
    assert.doesNotMatch(
      content,
      pattern,
      `Forbidden term ${pattern} found in ${relFilePath}`,
    );
  }
}
