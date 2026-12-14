/**
 * Figma's Pledge frames carry placeholder copy ("XYZ", "(insert winning
 * cause name here)", "$88K"). None of it may ship: names and amounts come
 * from the server. Also pins the money wording to "2% of net subscription revenue"
 * (product decision 2026-12-13) and forbids "net proceeds".
 */
import { readFileSync, readdirSync, statSync } from 'fs';
import { join, relative } from 'path';

const ROOT = join(__dirname, '..', '..', '..', '..');
const SCANNED_DIRS = ['src/features/pledge'];
const SCANNED_FILES = [
  'src/screens/MirrorPledgeHomeScreen.tsx',
  'src/screens/MirrorPledgeLedgerScreen.tsx',
  'src/screens/MirrorPledgeCausesScreen.tsx',
  'src/screens/MirrorPledgeVoteConfirmationScreen.tsx',
  'src/screens/MirrorPledgeVoteErrorScreen.tsx',
  'src/screens/TheMirrorPledgeCommingsoonScreen.tsx',
  'src/screens/FAQScreen.tsx',
];
const PLACEHOLDERS = [
  /XYZ/,
  /\(insert/i,
  /\$88K/i,
  /\(selected cause/i,
  /Mary Kay Ash/i,
  /Name of Profit/i,
  /Updated live/i,
];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === '__tests__' ? [] : walk(p);
    // Code Connect files name Figma layers and are never bundled.
    return name.endsWith('.figma.tsx') ? [] : [p];
  });
}

const files = [
  ...SCANNED_DIRS.flatMap(d => walk(join(ROOT, d))),
  ...SCANNED_FILES.map(f => join(ROOT, f)),
];

describe('Mirror Pledge placeholder guard', () => {
  it('scans the pledge module and screens', () => {
    expect(files.length).toBeGreaterThan(10);
  });

  it.each(files.map(f => [relative(ROOT, f), f]))(
    '%s ships no Figma placeholder',
    (_rel, file) => {
      const text = readFileSync(file, 'utf8');
      for (const re of PLACEHOLDERS) {
        expect({ file: _rel, match: text.match(re)?.[0] ?? null }).toEqual({
          file: _rel,
          match: null,
        });
      }
    },
  );

  it.each(files.map(f => [relative(ROOT, f), f]))(
    '%s states money only as "2% of net subscription revenue"',
    (_rel, file) => {
      const text = readFileSync(file, 'utf8');
      expect(text).not.toMatch(/net proceeds/i);
      expect(text).not.toMatch(/of\s+your\s+subscription/i);
      // Product schedule: voting closes on the 15th, results on the 20th,
      // so results are never tied to the end of the quarter.
      expect(text).not.toMatch(/closes\s+at\s+end\s+of\s+quarter/i);
      for (const m of text.matchAll(/\d+%\s+of(\s+[a-z]+){1,3}/gi)) {
        expect(m[0].replace(/\s+/g, ' ')).toBe(
          '2% of net subscription revenue',
        );
      }
    },
  );
});
