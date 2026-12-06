#!/usr/bin/env node
/**
 * Copy the Reflection Room rr-1.1 contract fixtures from the backend repo.
 *
 *   node scripts/sync-rr-fixtures.mjs [path/to/mirror_collective_python_api]
 *
 * The backend generates them from its real scorer
 * (`python -m scripts.generate_rr_fixtures`) and tests that they don't drift.
 * The app's mock client and tests read these copies, so both sides are
 * tested against the same payloads, including the practice fixtures in
 * practice/. `--check` exits 1 if the copies differ or the app keeps a
 * fixture the backend does not ship.
 *
 * Also copies the backend's display content (`content.rr-1.1.yaml`, the
 * handoff §10 lines and action labels) verbatim; the action-label guard test
 * reads every label from it.
 */

import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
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
const CONTENT_SRC = join(backend, 'src/app/data/patterns/content.rr-1.1.yaml');
const CONTENT_DEST = join(
  APP,
  'src/features/reflection-room/v11/__content__/content.rr-1.1.yaml',
);

if (!existsSync(SRC)) {
  console.error(`✗ no fixtures at ${SRC} (pass the backend repo path)`);
  process.exit(1);
}

/** Relative paths of every .json fixture under `root` (practice/ included). */
function listFixtures(root, sub = '') {
  if (!existsSync(join(root, sub))) return [];
  return readdirSync(join(root, sub), { withFileTypes: true })
    .flatMap(entry => {
      const rel = sub ? `${sub}/${entry.name}` : entry.name;
      if (entry.isDirectory()) return listFixtures(root, rel);
      return entry.name.endsWith('.json') ? [rel] : [];
    })
    .sort();
}

const files = listFixtures(SRC);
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
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, body);
    console.log(`✓ ${f}`);
  }
}
// A fixture the backend no longer ships is drift too: the app would be
// testing against a payload the server never sends.
const extra = listFixtures(DEST).filter(f => !files.includes(f));
for (const f of extra) {
  drift += 1;
  if (check) {
    console.error(`✗ ${f} is not a backend fixture`);
  } else {
    unlinkSync(join(DEST, f));
    console.log(`✗ removed ${f}`);
  }
}
if (!existsSync(CONTENT_SRC)) {
  console.error(`✗ no content file at ${CONTENT_SRC}`);
  process.exit(1);
}
{
  const body = readFileSync(CONTENT_SRC, 'utf8');
  const current = existsSync(CONTENT_DEST)
    ? readFileSync(CONTENT_DEST, 'utf8')
    : null;
  if (current !== body) {
    drift += 1;
    if (check) {
      console.error('✗ content.rr-1.1.yaml differs from backend');
    } else {
      mkdirSync(dirname(CONTENT_DEST), { recursive: true });
      writeFileSync(CONTENT_DEST, body);
      console.log('✓ content.rr-1.1.yaml');
    }
  }
}
if (check && drift) process.exit(1);
console.log(`${files.length} fixture(s) ${check ? 'checked' : 'synced'}; ${drift} changed`);
