#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const SEMANTIC_SIGNALS = Object.freeze([
  'public API/schema/migration',
  'concurrency/async/shared-state',
  'single-file security/auth/billing/infra',
]);

const TEST_FILE_RE = /(^|\/)(tests?|__tests__)\/|(\.(test|spec)\.[^/]+)$/i;
const NONE_RE = /^["']?(?:none|none listed|n\/a)["']?$/i;

function unquote(value) {
  const trimmed = value.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function extractLinkTarget(rawLinkTarget) {
  let target = rawLinkTarget.trim();
  if (target.startsWith('<')) {
    const endIdx = target.indexOf('>');
    if (endIdx !== -1) {
      target = target.slice(1, endIdx).trim();
    }
  } else {
    target = target.split(/\s+/)[0];
  }
  return target;
}

function resolveRefPath(rawTarget, resolvedCwd) {
  if (!rawTarget) {
    return null;
  }
  if (/^file:\/\//i.test(rawTarget)) {
    return fileURLToPath(rawTarget);
  }
  return path.resolve(resolvedCwd, rawTarget);
}

function extractPathToken(rawText) {
  const trimmed = rawText.trim();
  if (!trimmed || NONE_RE.test(trimmed)) {
    return null;
  }

  const linkMatch = trimmed.match(/^\[[^\]\n]*\]\(([^)\n]+)\)/);
  if (linkMatch) {
    const target = extractLinkTarget(linkMatch[1]);
    return !target || NONE_RE.test(target) ? null : target;
  }

  const backtickMatch = trimmed.match(/^`([^`\n]+)`/);
  if (backtickMatch) {
    const inner = backtickMatch[1].trim();
    return !inner || NONE_RE.test(inner) ? null : inner;
  }

  const firstToken = unquote(trimmed.split(/\s+/)[0]);
  return !firstToken || NONE_RE.test(firstToken) ? null : firstToken;
}

function parseSpecPath(rawValue, resolvedCwd) {
  const trimmed = rawValue.trim();
  if (!trimmed || NONE_RE.test(trimmed)) {
    return null;
  }

  const linkMatch = trimmed.match(/\[[^\]\n]*\]\(([^)\n]+)\)/);
  if (linkMatch) {
    const target = extractLinkTarget(linkMatch[1]);
    return !target || NONE_RE.test(target) ? null : resolveRefPath(target, resolvedCwd);
  }

  const backtickMatch = trimmed.match(/`([^`\n]+)`/);
  if (backtickMatch) {
    const inner = backtickMatch[1].trim();
    return !inner || NONE_RE.test(inner) ? null : resolveRefPath(inner, resolvedCwd);
  }

  const firstToken = unquote(trimmed.split(/\s+/)[0]);
  return !firstToken || NONE_RE.test(firstToken) ? null : resolveRefPath(firstToken, resolvedCwd);
}

function parseFileEntry(rawRest) {
  const token = extractPathToken(rawRest);
  if (!token) {
    return null;
  }

  const rangeMatch = token.match(/^(.+?):(\d+)(?:-(\d+))?$/);
  const rawFile = rangeMatch ? rangeMatch[1] : token;
  const normalizedFile = rawFile.replace(/^\.\//, '');

  if (!rangeMatch) {
    return { file: normalizedFile, range: null };
  }

  const start = Number(rangeMatch[2]);
  const end = rangeMatch[3] !== undefined ? Number(rangeMatch[3]) : start;
  return { file: normalizedFile, range: { start, end } };
}

function splitNonFencedLines(markdown) {
  const rawLines = markdown.split(/\r?\n/);
  const result = [];
  let fenceChar = null;
  let fenceLen = 0;

  for (let i = 0; i < rawLines.length; i += 1) {
    const line = rawLines[i];
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);

    if (fenceChar === null) {
      if (fenceMatch) {
        const marker = fenceMatch[1];
        const rest = line.slice(fenceMatch[0].length);
        if (marker[0] === '~' || !rest.includes('`')) {
          fenceChar = marker[0];
          fenceLen = marker.length;
          continue;
        }
      }
      result.push({ lineNumber: i + 1, text: line });
      continue;
    }

    if (
      fenceMatch &&
      fenceMatch[1][0] === fenceChar &&
      fenceMatch[1].length >= fenceLen &&
      /^\s*(`{3,}|~{3,})\s*$/.test(line)
    ) {
      fenceChar = null;
      fenceLen = 0;
    }
  }

  return result;
}

function discoverAuthoritativePaths(resolvedCwd) {
  const found = [];
  const agentsMd = path.join(resolvedCwd, 'AGENTS.md');
  if (fs.existsSync(agentsMd) && fs.statSync(agentsMd).isFile()) {
    found.push(agentsMd);
  }

  const rulesDir = path.join(resolvedCwd, '.agents', 'rules');
  if (fs.existsSync(rulesDir) && fs.statSync(rulesDir).isDirectory()) {
    const entries = fs
      .readdirSync(rulesDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
      .sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      found.push(path.join(rulesDir, entry.name));
    }
  }

  return found;
}

function countLines(content) {
  if (content === '') {
    return 0;
  }
  return content.replace(/\r?\n$/, '').split(/\r?\n/).length;
}

function resolvePlanInputPath(planPath, resolvedCwd) {
  if (!planPath) {
    return path.resolve(resolvedCwd, '');
  }
  if (path.isAbsolute(planPath)) {
    return path.normalize(planPath);
  }
  const fromCwd = path.resolve(resolvedCwd, planPath);
  if (fs.existsSync(fromCwd)) {
    return fromCwd;
  }
  const fromProcess = path.resolve(planPath);
  if (fs.existsSync(fromProcess)) {
    return fromProcess;
  }
  return fromCwd;
}

function addUnique(list, seen, value) {
  if (!seen.has(value)) {
    seen.add(value);
    list.push(value);
  }
}

/**
 * Deterministically validates an implementation plan's structure, paths, line ranges,
 * interfaces, authoritative rules, and Adaptive Gate signals prior to Goldfish review.
 */
export function verifyPlan(planPath, { cwd = process.cwd() } = {}) {
  const resolvedCwd = path.resolve(cwd);
  const resolvedPlanPath = resolvePlanInputPath(planPath, resolvedCwd);

  const emptyAdaptiveGate = {
    taskCountMet: false,
    touchedFilesMet: false,
    hasUnverified: false,
    triggersGoldfish: false,
    semanticSignalsToCheck: [...SEMANTIC_SIGNALS],
  };

  if (!planPath || !fs.existsSync(resolvedPlanPath) || !fs.statSync(resolvedPlanPath).isFile()) {
    return {
      ok: false,
      planPath: resolvedPlanPath,
      cwd: resolvedCwd,
      status: null,
      specPath: null,
      authoritativePaths: [],
      missingAuthoritativePaths: [],
      taskCount: 0,
      touchedFiles: [],
      missingPaths: [],
      invalidLineRanges: [],
      tasksMissingInterfaces: [],
      unverifiedTags: [],
      ackTags: [],
      adaptiveGate: emptyAdaptiveGate,
      errors: [`Plan file not found: ${resolvedPlanPath}`],
    };
  }

  const markdown = fs.readFileSync(resolvedPlanPath, 'utf8');
  const lines = splitNonFencedLines(markdown);

  let status = null;
  let specPath = null;
  let inConsultedSection = false;
  let currentTask = null;

  const authoritativePaths = [];
  const authoritativeSeen = new Set();
  const missingAuthoritativePaths = [];
  const missingAuthSeen = new Set();

  const tasks = [];
  const touchedFiles = [];
  const touchedSeen = new Set();
  const missingPaths = [];
  const missingPathSeen = new Set();
  const invalidLineRanges = [];
  const lineCountCache = new Map();

  const unverifiedTags = [];
  const ackTags = [];
  const errors = [];

  const finalizeTask = () => {
    if (currentTask) {
      tasks.push(currentTask);
      currentTask = null;
    }
  };

  for (const { lineNumber, text } of lines) {
    for (const match of text.matchAll(/\[UNVERIFIED(?:\s*:[^\]]*)?\]/g)) {
      unverifiedTags.push({ line: lineNumber, text: match[0] });
    }
    for (const match of text.matchAll(/\[ACK:[^\]]*\]/g)) {
      ackTags.push({ line: lineNumber, text: match[0] });
    }

    if (status === null) {
      const statusMatch = text.match(/^\s*\*\*Status:\*\*\s*(.+)$/);
      if (statusMatch) {
        status = statusMatch[1].trim() || null;
      }
    }

    if (specPath === null) {
      const specMatch = text.match(/^\s*\*\*Spec:\*\*\s*(.+)$/);
      if (specMatch) {
        specPath = parseSpecPath(specMatch[1], resolvedCwd);
      }
    }

    if (/^\s*##\s+Consulted Skills & Rules\s*$/i.test(text)) {
      finalizeTask();
      inConsultedSection = true;
      continue;
    }

    const taskHeadingMatch = text.match(/^\s*###\s+(Task\s+\d+\s*:.*)$/i);
    if (taskHeadingMatch) {
      inConsultedSection = false;
      finalizeTask();
      currentTask = {
        heading: taskHeadingMatch[1].trim(),
        hasConsumes: false,
        hasProduces: false,
      };
      continue;
    }

    if (/^\s*#{1,2}\s+/.test(text) || /^\s*---\s*$/.test(text)) {
      inConsultedSection = false;
      if (/^\s*#{1,2}\s+/.test(text)) {
        finalizeTask();
      }
      continue;
    }

    if (inConsultedSection) {
      const bulletMatch = text.match(/^\s*[-*]\s+(.+)$/);
      if (bulletMatch) {
        const token = extractPathToken(bulletMatch[1]);
        if (token) {
          const resolvedAuth = resolveRefPath(token, resolvedCwd);
          if (resolvedAuth) {
            if (fs.existsSync(resolvedAuth)) {
              addUnique(authoritativePaths, authoritativeSeen, resolvedAuth);
            } else {
              addUnique(missingAuthoritativePaths, missingAuthSeen, resolvedAuth);
            }
          }
        }
      }
      continue;
    }

    if (currentTask) {
      if (/^\s*(?:[-*]\s+)?(?:\*\*)?Consumes\b\s*:/i.test(text)) {
        currentTask.hasConsumes = true;
      }
      if (/^\s*(?:[-*]\s+)?(?:\*\*)?Produces\b\s*:/i.test(text)) {
        currentTask.hasProduces = true;
      }

      const fileMatch = text.match(/^\s*[-*]\s+(?:\*\*)?(Create|Modify|Delete|Test):(?:\*\*)?\s+(.+)$/i);
      if (fileMatch) {
        const action = fileMatch[1].toLowerCase();
        const entry = parseFileEntry(fileMatch[2]);
        if (!entry) {
          continue;
        }

        if (action === 'test') {
          continue;
        }

        const isTestFile = TEST_FILE_RE.test(entry.file.replace(/\\/g, '/'));
        if (!isTestFile) {
          addUnique(touchedFiles, touchedSeen, entry.file);
        }

        if (action === 'modify' || action === 'delete') {
          const absFile = path.resolve(resolvedCwd, entry.file);
          if (!fs.existsSync(absFile) || !fs.statSync(absFile).isFile()) {
            addUnique(missingPaths, missingPathSeen, entry.file);
          } else if (entry.range !== null) {
            let lineCount = lineCountCache.get(absFile);
            if (lineCount === undefined) {
              lineCount = countLines(fs.readFileSync(absFile, 'utf8'));
              lineCountCache.set(absFile, lineCount);
            }
            const { start, end } = entry.range;
            if (start < 1 || start > end || end > lineCount) {
              invalidLineRanges.push({ file: entry.file, start, end, lineCount });
            }
          }
        }
      }
    }
  }

  finalizeTask();

  for (const discovered of discoverAuthoritativePaths(resolvedCwd)) {
    addUnique(authoritativePaths, authoritativeSeen, discovered);
  }

  const tasksMissingInterfaces = tasks
    .filter((task) => !task.hasConsumes || !task.hasProduces)
    .map((task) => task.heading);

  if (specPath !== null && (!fs.existsSync(specPath) || !fs.statSync(specPath).isFile())) {
    errors.push(`Spec file not found: ${specPath}`);
  }
  for (const missingAuth of missingAuthoritativePaths) {
    errors.push(`Missing authoritative path: ${missingAuth}`);
  }
  if (tasks.length === 0) {
    errors.push('No tasks found (expected "### Task N:" headings)');
  }
  for (const missingFile of missingPaths) {
    errors.push(`Missing path referenced in Modify/Delete: ${missingFile}`);
  }
  for (const range of invalidLineRanges) {
    errors.push(
      `Invalid line range ${range.file}:${range.start}-${range.end} (file has ${range.lineCount} lines)`,
    );
  }
  for (const heading of tasksMissingInterfaces) {
    errors.push(`Task missing Consumes or Produces interface: ${heading}`);
  }

  const taskCount = tasks.length;
  const taskCountMet = taskCount >= 3;
  const touchedFilesMet = touchedFiles.length >= 2;
  const hasUnverified = unverifiedTags.length > 0;
  const triggersGoldfish = taskCountMet || touchedFilesMet || hasUnverified;

  return {
    ok: errors.length === 0,
    planPath: resolvedPlanPath,
    cwd: resolvedCwd,
    status,
    specPath,
    authoritativePaths,
    missingAuthoritativePaths,
    taskCount,
    touchedFiles,
    missingPaths,
    invalidLineRanges,
    tasksMissingInterfaces,
    unverifiedTags,
    ackTags,
    adaptiveGate: {
      taskCountMet,
      touchedFilesMet,
      hasUnverified,
      triggersGoldfish,
      semanticSignalsToCheck: [...SEMANTIC_SIGNALS],
    },
    errors,
  };
}

function parseCliArgs(argv) {
  let planPath = null;
  let cwd = process.cwd();

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--cwd') {
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        return null;
      }
      cwd = next;
      i += 1;
    } else if (arg.startsWith('--cwd=')) {
      const val = arg.slice('--cwd='.length);
      if (!val) {
        return null;
      }
      cwd = val;
    } else if (arg.startsWith('-')) {
      return null;
    } else if (planPath === null) {
      planPath = arg;
    } else {
      return null;
    }
  }

  if (!planPath) {
    return null;
  }

  return { planPath, cwd };
}

const isMain =
  Boolean(process.argv[1]) &&
  fs.existsSync(process.argv[1]) &&
  fs.realpathSync(fileURLToPath(import.meta.url)) === fs.realpathSync(process.argv[1]);

if (isMain) {
  const parsed = parseCliArgs(process.argv.slice(2));
  if (!parsed) {
    process.stderr.write('Usage: verify-plan.mjs <planPath> [--cwd <repoDir>]\n');
    process.exit(2);
  }

  const result = verifyPlan(parsed.planPath, { cwd: parsed.cwd });
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  process.exit(result.ok ? 0 : 1);
}
