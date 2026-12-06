/**
 * Action-label guard (handoff V1.1 §7, §10): Mirror Moment shows the
 * snapshot's `action_label`; no screen or component may hardcode one.
 *
 * The labels come from the shared rr-1.1 fixtures (the backend's own
 * output), so the guard follows the contract instead of a local matrix.
 * The V1 `labelFor` matrix it used to read is removed with the V1 data path.
 */

import fs from 'fs';
import path from 'path';

const FIXTURES_DIR = path.resolve(__dirname, '..', 'v11', '__fixtures__');

const SCREENS_DIR = path.resolve(
  __dirname,
  '..',
  '..',
  '..',
  'screens',
  'reflectionRoom',
);
const COMPONENTS_DIR = path.resolve(__dirname, '..', 'components');
const SCAN_DIRS = [SCREENS_DIR, COMPONENTS_DIR];

function listFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      // Skip generated / vendor / build trees.
      if (
        entry.name === 'node_modules' ||
        entry.name === 'generated' ||
        entry.name === '__snapshots__' ||
        entry.name === 'coverage'
      ) {
        continue;
      }
      out.push(...listFiles(p));
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      out.push(p);
    }
  }
  return out;
}

function fixtureActionLabels(): string[] {
  const labels = new Set<string>();
  for (const name of fs.readdirSync(FIXTURES_DIR)) {
    if (!name.endsWith('.json')) continue;
    const body = JSON.parse(
      fs.readFileSync(path.join(FIXTURES_DIR, name), 'utf8'),
    ) as { loops?: { action_label?: unknown }[] };
    for (const loop of body.loops ?? []) {
      if (typeof loop.action_label === 'string') labels.add(loop.action_label);
    }
  }
  return [...labels].sort();
}

const MATRIX_LABELS = fixtureActionLabels();

describe('action-label guard — no hardcoded snapshot labels in screens', () => {
  it('reads labels from the fixtures', () => {
    expect(MATRIX_LABELS.length).toBeGreaterThanOrEqual(6);
  });

  const screenFiles = SCAN_DIRS.flatMap(d => listFiles(d));

  it.each(MATRIX_LABELS)(
    '"%s" never appears as a string literal in a screen/component',
    matrixLabel => {
      const offenders: string[] = [];
      for (const file of screenFiles) {
        const contents = fs.readFileSync(file, 'utf8');
        if (
          contents.includes(`"${matrixLabel}"`) ||
          contents.includes(`'${matrixLabel}'`) ||
          contents.includes(`\`${matrixLabel}\``)
        ) {
          offenders.push(path.basename(file));
        }
      }
      expect(offenders).toEqual([]);
    },
  );
});
