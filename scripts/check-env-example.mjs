#!/usr/bin/env node
// Checks that the root .env.example mirrors contracts/env.md: every variable present with the same default,
// and nothing extra. Run with `pnpm check:env`; tested by tests/env-example.test.mjs (`make test`).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const VAR_NAME = /^[A-Z][A-Z0-9_]*$/;

/** Strips one pair of surrounding backticks; `*(none ...)*` / `*(unset)*` / `*(empty)*` mean an empty default. */
function parseDefault(cell) {
  const text = cell.trim();
  if (/as above/i.test(text)) return { reference: true };
  if (/^\*\(.*\)\*$/.test(text)) return { reference: false, value: '' };
  const code = text.match(/^`([^`]*)`$/);
  if (code) return { reference: false, value: code[1] };
  return { reference: false, value: text };
}

/**
 * Parses the variable tables in contracts/env.md.
 * @returns {Map<string, { defaults: string[], referenceOnly: boolean }>}
 */
export function parseEnvContract(markdown) {
  const vars = new Map();
  for (const line of markdown.split('\n')) {
    if (!line.startsWith('|')) continue;
    const cells = line.split('|').slice(1, -1);
    if (cells.length < 2) continue;
    const names = [...(cells[0] ?? '').matchAll(/`([^`]+)`/g)]
      .map((m) => m[1])
      .filter((name) => VAR_NAME.test(name));
    if (names.length === 0) continue;
    const parsed = parseDefault(cells[1] ?? '');
    for (const name of names) {
      const entry = vars.get(name) ?? { defaults: [], referenceOnly: true };
      if (!parsed.reference) {
        entry.referenceOnly = false;
        if (!entry.defaults.includes(parsed.value)) entry.defaults.push(parsed.value);
      }
      vars.set(name, entry);
    }
  }
  return vars;
}

/**
 * Parses .env.example: active `NAME=value` lines and documented-only `# NAME=value` lines.
 * @returns {{ active: Map<string, string[]>, documented: Map<string, string[]> }}
 */
export function parseEnvExample(text) {
  const active = new Map();
  const documented = new Map();
  const push = (map, name, value) => map.set(name, [...(map.get(name) ?? []), value]);
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    const activeMatch = line.match(/^([A-Z][A-Z0-9_]*)=(.*)$/);
    if (activeMatch) {
      push(active, activeMatch[1], activeMatch[2]);
      continue;
    }
    const docMatch = line.match(/^#\s*([A-Z][A-Z0-9_]*)=(\S*)$/);
    if (docMatch) push(documented, docMatch[1], docMatch[2]);
  }
  return { active, documented };
}

/** @returns {string[]} problems; empty when .env.example mirrors the contract. */
export function compareEnv(contract, example) {
  const problems = [];
  for (const [name, { defaults, referenceOnly }] of contract) {
    const values = example.active.get(name) ?? [];
    if (values.length === 0) {
      problems.push(`${name} is in contracts/env.md but missing from .env.example`);
      continue;
    }
    if (values.length > 1) problems.push(`${name} is set ${values.length} times in .env.example`);
    if (referenceOnly) continue;
    const value = values[0];
    for (const expected of defaults) {
      if (expected === value) continue;
      // A variable with two different defaults (PORT: backend 9000, storefront 3100) can only hold one value;
      // the other must be documented as a `# NAME=value` comment.
      const documentedValues = example.documented.get(name) ?? [];
      if (defaults.length > 1 && documentedValues.includes(expected)) continue;
      problems.push(`${name} default is "${value}" in .env.example but "${expected}" in contracts/env.md`);
    }
  }
  for (const name of example.active.keys()) {
    if (!contract.has(name)) problems.push(`${name} is in .env.example but not in contracts/env.md`);
  }
  return problems;
}

export function checkFiles(repoRoot) {
  const contract = parseEnvContract(readFileSync(join(repoRoot, 'contracts/env.md'), 'utf8'));
  const example = parseEnvExample(readFileSync(join(repoRoot, '.env.example'), 'utf8'));
  return compareEnv(contract, example);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = checkFiles(join(dirname(fileURLToPath(import.meta.url)), '..'));
  if (problems.length > 0) {
    for (const problem of problems) process.stderr.write(`✗ ${problem}\n`);
    process.exit(1);
  }
  process.stdout.write('.env.example mirrors contracts/env.md\n');
}
