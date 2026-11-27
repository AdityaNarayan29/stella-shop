// Env comes from the package scripts (dotenv-cli: .env, then .env.example); see contracts/env.md.
// Medusa loads modules, migrations and the config with native import(), so the integration run needs
// NODE_OPTIONS=--experimental-vm-modules (set by the test:integration package script).
const TEST_MATCH = {
  unit: ['**/src/**/__tests__/**/*.unit.spec.[jt]s'],
  'integration:http': ['**/integration-tests/http/*.spec.[jt]s'],
};

const testType = process.env.TEST_TYPE;
if (!testType || !TEST_MATCH[testType]) {
  throw new Error(`Set TEST_TYPE to one of: ${Object.keys(TEST_MATCH).join(', ')}`);
}

module.exports = {
  // testEnvironment node, transforms Medusa's ESM-only dependencies, resolver for import-only exports.
  preset: '@medusajs/test-utils',
  transform: {
    '^.+\\.[jt]s$': [
      '@swc/jest',
      {
        jsc: {
          parser: { syntax: 'typescript', decorators: true },
          target: 'es2022',
        },
      },
    ],
  },
  moduleFileExtensions: ['js', 'ts', 'json'],
  modulePathIgnorePatterns: ['dist/', '<rootDir>/.medusa/'],
  setupFiles: ['./integration-tests/setup.js'],
  testMatch: TEST_MATCH[testType],
};
