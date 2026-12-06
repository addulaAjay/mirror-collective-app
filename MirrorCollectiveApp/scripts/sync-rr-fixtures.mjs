#!/usr/bin/env node
/**
 * Copy the Reflection Room rr-1.1 contract fixtures from the backend repo.
 *
 *   node scripts/sync-rr-fixtures.mjs [path/to/mirror_collective_python_api]
 *
 * The backend generates them from its real scorer
 * (`python -m scripts.generate_rr_fixtures`) and tests that they don't drift.
 * The app's mock client and tests read these copies, so both sides are
 * tested against the same payloads. `--check` exits 1 if the copies differ.
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DEST = join(APP, 'src/features/reflection-room/v11/__fixtures__');
const args = process.argv.slice(2);
const check = args.includes('--check');
const backend = resolve(
  args.find(a => !a.startsWith('--')) ??
    process.env.MC_BACKEND_REPO ??
    join(APP, '../../mirror_collective_python_api'),
);
const SRC = join(backend, 'contracts/rr-1.1/fixtures');

if (!existsSync(SRC)) {
  console.error(`✗ no fixtures at ${SRC} (pass the backend repo path)`);
  process.exit(1);
}

mkdirSync(DEST, { recursive: true });
const files = readdirSync(SRC).filter(f => f.endsWith('.json')).sort();
let drift = 0;
for (const f of files) {
  const body = readFileSync(join(SRC, f), 'utf8');
  const target = join(DEST, f);
  const current = existsSync(target) ? readFileSync(target, 'utf8') : null;
  if (current === body) continue;
  drift += 1;
  if (check) {
    console.error(`✗ ${f} differs from backend`);
  } else {
    writeFileSync(target, body);
    console.log(`✓ ${f}`);
  }
}
if (check && drift) process.exit(1);
console.log(`${files.length} fixture(s) ${check ? 'checked' : 'synced'}; ${drift} changed`);
