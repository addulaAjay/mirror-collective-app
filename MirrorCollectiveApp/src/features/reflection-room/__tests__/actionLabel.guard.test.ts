/**
 * Action-label guard (handoff V1.1 §7, §10): Mirror Moment shows the
 * snapshot's `action_label`; no screen or component may hardcode one.
 *
 * The labels come from the backend's display content (handoff §10 table),
 * copied verbatim into `v11/__content__/content.rr-1.1.yaml` by
 * `node scripts/sync-rr-fixtures.mjs` (`--check` catches drift): every
 * family × trend label plus every first-observed label, so the guard covers
 * the whole §10 set, not just the labels a fixture happens to use. The
 * fixtures' labels must all be in that set too.
 */

import fs from 'fs';
import path from 'path';

const FIXTURES_DIR = path.resolve(__dirname, '..', 'v11', '__fixtures__');
const CONTENT_FILE = path.resolve(
  __dirname,
  '..',
  'v11',
  '__content__',
  'content.rr-1.1.yaml',
);

/** Handoff §10: 6 families × 3 trends, plus 6 first-observed labels. */
const TREND_LABEL_COUNT = 18;
const FIRST_OBSERVED_LABEL_COUNT = 6;
/** Distinct labels: first-observed reuses Ease Pressure and Ease Overwhelm. */
const DISTINCT_LABEL_COUNT = 22;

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

/**
 * Reads the labels without a YAML dependency: each trend entry is a
 * one-line flow map with `label: "…"`; first-observed labels are the
 * `family: "…"` lines under `first_observed.labels`. The counts below pin
 * the parse, so a format change fails loudly instead of shrinking the set.
 */
function contentLabels(): { trend: string[]; firstObserved: string[] } {
  const text = fs.readFileSync(CONTENT_FILE, 'utf8');
  const trend = [...text.matchAll(/\blabel:\s*"([^"]+)"/g)].map(m => m[1]);
  const block =
    /first_observed:\n(?:.*\n)*?\s+labels:\n((?:\s{4,}\w+:\s*"[^"]+"\n)+)/.exec(
      text,
    );
  const firstObserved = block
    ? [...block[1].matchAll(/\w+:\s*"([^"]+)"/g)].map(m => m[1])
    : [];
  return { trend, firstObserved };
}

const CONTENT = contentLabels();
const MATRIX_LABELS = [
  ...new Set([...CONTENT.trend, ...CONTENT.firstObserved]),
].sort();

describe('action-label guard — no hardcoded snapshot labels in screens', () => {
  it('reads the full §10 label set from the backend content', () => {
    expect(CONTENT.trend).toHaveLength(TREND_LABEL_COUNT);
    expect(CONTENT.firstObserved).toHaveLength(FIRST_OBSERVED_LABEL_COUNT);
    expect(MATRIX_LABELS).toHaveLength(DISTINCT_LABEL_COUNT);
  });

  it('every fixture label is in the §10 set', () => {
    const unknown = fixtureActionLabels().filter(
      l => !MATRIX_LABELS.includes(l),
    );
    expect(unknown).toEqual([]);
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
