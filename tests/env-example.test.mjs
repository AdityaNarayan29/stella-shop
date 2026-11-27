import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkFiles, compareEnv, parseEnvContract, parseEnvExample } from '../scripts/check-env-example.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const contractMd = readFileSync(join(repoRoot, 'contracts/env.md'), 'utf8');
const exampleText = readFileSync(join(repoRoot, '.env.example'), 'utf8');

describe('.env.example mirrors contracts/env.md', () => {
  test('every contract variable is present with the same default', () => {
    assert.deepEqual(checkFiles(repoRoot), []);
  });

  test('the contract parser finds every documented variable', () => {
    const contract = parseEnvContract(contractMd);
    for (const name of [
      'NPM_TOKEN',
      'POSTGRES_PORT',
      'DATABASE_URL',
      'SEED_MODE',
      'MEDIA_HOSTS',
      'E2E_BASE_URL',
    ]) {
      assert.ok(contract.has(name), `${name} parsed`);
    }
    assert.deepEqual(contract.get('POSTGRES_PORT')?.defaults, ['5442']);
    assert.deepEqual(contract.get('NPM_TOKEN')?.defaults, ['']);
    assert.deepEqual(contract.get('PORT')?.defaults, ['9000', '3100']);
  });
});

describe('compareEnv catches drift', () => {
  const contract = parseEnvContract(contractMd);

  test('a missing variable', () => {
    const text = exampleText.replace(/^REDIS_PORT=.*$/m, '');
    assert.deepEqual(compareEnv(contract, parseEnvExample(text)), [
      'REDIS_PORT is in contracts/env.md but missing from .env.example',
    ]);
  });

  test('a changed default', () => {
    const text = exampleText.replace(/^POSTGRES_PORT=.*$/m, 'POSTGRES_PORT=5432');
    assert.deepEqual(compareEnv(contract, parseEnvExample(text)), [
      'POSTGRES_PORT default is "5432" in .env.example but "5442" in contracts/env.md',
    ]);
  });

  test('an extra variable not in the contract', () => {
    const text = `${exampleText}\nSURPRISE=1\n`;
    assert.deepEqual(compareEnv(contract, parseEnvExample(text)), [
      'SURPRISE is in .env.example but not in contracts/env.md',
    ]);
  });

  test('a duplicate assignment', () => {
    const text = `${exampleText}\nSEED_MODE=full\n`;
    assert.deepEqual(compareEnv(contract, parseEnvExample(text)), [
      'SEED_MODE is set 2 times in .env.example',
    ]);
  });

  test('a second default that is not documented', () => {
    const text = exampleText.replace(/^#\s*PORT=3100$/m, '');
    assert.deepEqual(compareEnv(contract, parseEnvExample(text)), [
      'PORT default is "9000" in .env.example but "3100" in contracts/env.md',
    ]);
  });
});
