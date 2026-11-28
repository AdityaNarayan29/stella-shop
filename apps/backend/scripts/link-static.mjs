#!/usr/bin/env node
/**
 * Points the built server's upload dir at apps/backend/static.
 *
 * Medusa's file-local provider writes uploads to <cwd>/static and the HTTP server serves /static from the same
 * place. The seed (and `medusa develop`) run from apps/backend, so images land in apps/backend/static, while
 * `medusa start` from .medusa/server (the E2E harness, the production container) serves .medusa/server/static.
 * Locally we link .medusa/server/static to apps/backend/static so every start path reads and writes one
 * directory. The production container mounts its own volume at .medusa/server/static and does not run this.
 *
 * Usage: node apps/backend/scripts/link-static.mjs (from any cwd). Idempotent. Run after `medusa build`, which
 * recreates .medusa/server.
 */
import { cpSync, existsSync, lstatSync, mkdirSync, readlinkSync, rmSync, symlinkSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BACKEND_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UPLOAD_DIR = path.join(BACKEND_DIR, 'static');
const SERVER_DIR = path.join(BACKEND_DIR, '.medusa', 'server');
const SERVED_DIR = path.join(SERVER_DIR, 'static');
// Relative, so the link survives moving the checkout.
const TARGET = path.relative(SERVER_DIR, UPLOAD_DIR);

function lstatSafe(file) {
  try {
    return lstatSync(file);
  } catch (error) {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  }
}

if (!existsSync(SERVER_DIR)) {
  process.stderr.write(`link-static: ${SERVER_DIR} does not exist. Run the backend build first.` + '\n');
  process.exit(1);
}

mkdirSync(UPLOAD_DIR, { recursive: true });

const current = lstatSafe(SERVED_DIR);
if (current?.isSymbolicLink()) {
  if (path.resolve(SERVER_DIR, readlinkSync(SERVED_DIR)) === UPLOAD_DIR) process.exit(0);
  rmSync(SERVED_DIR);
} else if (current?.isDirectory()) {
  // Files uploaded while the server ran from .medusa/server: keep them, without overwriting existing ones.
  cpSync(SERVED_DIR, UPLOAD_DIR, { recursive: true, force: false, errorOnExist: false });
  rmSync(SERVED_DIR, { recursive: true });
} else if (current) {
  process.stderr.write(`link-static: ${SERVED_DIR} exists and is not a directory or symlink.` + '\n');
  process.exit(1);
}

symlinkSync(TARGET, SERVED_DIR, 'dir');
process.stdout.write(`link-static: ${path.relative(BACKEND_DIR, SERVED_DIR)} -> ${TARGET}` + '\n');
