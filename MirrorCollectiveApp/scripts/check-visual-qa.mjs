#!/usr/bin/env node
/**
 * Visual-QA gate — a UI change can't land without proof it was compared to
 * Figma on a device.
 *
 *   node scripts/check-visual-qa.mjs --staged          (pre-commit)
 *   node scripts/check-visual-qa.mjs --base=origin/main (CI, PR diff)
 *
 * For every changed UI file (src/screens, src/components, src/features/*\/components):
 *   1. The file declares its report:   // @visual-qa <slug>
 *      or opts out with a reason:      // @visual-qa none: <why this isn't Figma-driven>
 *   2. docs/visual-qa/<slug>.md exists, links Dev-Master-File (screens), and has
 *      no unticked "- [ ]" boxes.
 *   3. docs/visual-qa/<slug>/ has at least one <state>-figma.png and every one
 *      has a matching <state>-rn.png (device capture).
 *   4. If the diff touches layout/styling, at least one <slug>/*-rn.png is part
 *      of the same change — i.e. the app was re-captured after the edit.
 *
 * Escape hatch (logged, use for genuine non-visual emergencies only):
 *   pre-commit: VISUAL_QA_SKIP="reason" git commit …
 *   CI:         add the `visual-qa-skip` label to the PR
 */

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const QA_DIR = join(ROOT, 'docs', 'visual-qa');
const CANONICAL_FILE_KEY = 'xn6MdQV0gGGeedaFtHWWCo'; // Dev-Master-File
const SKIP_LABEL = 'visual-qa-skip';

const UI_FILE = /^src\/(screens|components|features\/[^/]+\/components)\/.+\.tsx$/;
const NOT_UI = /(\.test\.tsx$|\.figma\.tsx$|\/__tests__\/|\/_dev\/)/;
const TAG = /@visual-qa\s+(none:\s*(.+)|([a-z0-9][a-z0-9-]*))/;
const VISUAL_LINE =
  /style|StyleSheet|<\/?[A-Z]|palette\.|spacing\.|radius\.|font(Size|Family|Weight)|lineHeight|border|margin|padding|width|height|color|gradient|shadow|opacity|scale\(|position|flex|gap|align|justify/i;

function git(args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
}

function parseMode(argv) {
  if (argv.includes('--staged')) return { kind: 'staged', range: ['--cached'] };
  const base = argv.find(a => a.startsWith('--base='));
  if (base) return { kind: 'ci', range: [`${base.slice(7)}...HEAD`] };
  console.error('usage: check-visual-qa.mjs --staged | --base=<ref>');
  process.exit(2);
}

function skipReason(mode) {
  if (mode.kind === 'staged') return process.env.VISUAL_QA_SKIP?.trim() || null;
  const eventPath = process.env.GITHUB_EVENT_PATH;
  if (!eventPath || !existsSync(eventPath)) return null;
  const labels = JSON.parse(readFileSync(eventPath, 'utf8')).pull_request?.labels ?? [];
  return labels.some(l => l.name === SKIP_LABEL) ? `PR label "${SKIP_LABEL}"` : null;
}

function changedFiles(mode) {
  return git(['diff', '--relative', '--name-only', '--diff-filter=ACMR', ...mode.range])
    .split('\n')
    .filter(Boolean);
}

function touchesVisuals(mode, file) {
  const diff = git(['diff', '--relative', '-U0', ...mode.range, '--', file]);
  return diff
    .split('\n')
    .filter(l => /^[+-]/.test(l) && !/^(\+\+\+|---)/.test(l))
    .some(l => VISUAL_LINE.test(l));
}

function checkReport(slug, file) {
  const errors = [];
  const report = join(QA_DIR, `${slug}.md`);
  if (!existsSync(report)) {
    return [`missing docs/visual-qa/${slug}.md (copy .claude/skills/figma-to-rn/references/report-template.md)`];
  }
  const text = readFileSync(report, 'utf8');
  if (file.startsWith('src/screens/') && !text.includes(CANONICAL_FILE_KEY)) {
    errors.push(`docs/visual-qa/${slug}.md does not link Dev-Master-File (${CANONICAL_FILE_KEY})`);
  }
  const unticked = text.split('\n').filter(l => /^\s*[-*] \[ \]/.test(l));
  if (unticked.length) {
    errors.push(`docs/visual-qa/${slug}.md has ${unticked.length} unticked box(es): ${unticked[0].trim()}`);
  }
  return errors;
}

function checkCaptures(slug) {
  const dir = join(QA_DIR, slug);
  if (!existsSync(dir)) return [`missing docs/visual-qa/${slug}/ (run npm run figma:pull)`];
  const files = readdirSync(dir);
  const states = files.filter(f => f.endsWith('-figma.png')).map(f => f.replace(/-figma\.png$/, ''));
  if (states.length === 0) return [`docs/visual-qa/${slug}/ has no <state>-figma.png`];
  return states
    .filter(s => !files.includes(`${s}-rn.png`))
    .map(s => `docs/visual-qa/${slug}/${s}-rn.png missing (npm run qa:capture -- ${slug} ${s})`);
}

function checkFile(mode, file, changed) {
  const source = readFileSync(join(ROOT, file), 'utf8');
  const tag = source.match(TAG);
  if (!tag) {
    return [`no "// @visual-qa <slug>" tag (or "// @visual-qa none: <reason>")`];
  }
  if (tag[2]) {
    return tag[2].trim().length >= 10 ? [] : ['"@visual-qa none:" needs a real reason (≥10 chars)'];
  }
  const slug = tag[3];
  const errors = [...checkReport(slug, file), ...checkCaptures(slug)];
  const recaptured = changed.some(f => f.startsWith(`docs/visual-qa/${slug}/`) && f.endsWith('-rn.png'));
  if (!recaptured && touchesVisuals(mode, file)) {
    errors.push(
      `styling/layout changed but no docs/visual-qa/${slug}/*-rn.png was re-captured in this change`,
    );
  }
  return errors;
}

function main() {
  const mode = parseMode(process.argv.slice(2));
  const changed = changedFiles(mode);
  const uiFiles = changed.filter(f => UI_FILE.test(f) && !NOT_UI.test(f));
  if (uiFiles.length === 0) return;

  const failures = uiFiles
    .map(file => ({ file, errors: checkFile(mode, file, changed) }))
    .filter(r => r.errors.length);

  if (failures.length === 0) {
    console.log(`✓ visual-qa: ${uiFiles.length} UI file(s) have device-verified reports`);
    return;
  }

  const reason = skipReason(mode);
  const header = reason ? '⚠ visual-qa gate SKIPPED' : '✗ visual-qa gate failed';
  console.error(`\n${header} — UI changes need a Figma-vs-device report.\n`);
  for (const { file, errors } of failures) {
    console.error(`  ${file}`);
    for (const e of errors) console.error(`    - ${e}`);
  }
  console.error('\n  Workflow: .claude/skills/figma-to-rn/SKILL.md');
  if (reason) {
    console.error(`  Skip reason: ${reason}\n`);
    return;
  }
  console.error(
    '  Non-visual emergency only: VISUAL_QA_SKIP="reason" git commit …  (CI: label the PR visual-qa-skip)\n',
  );
  process.exit(1);
}

main();
