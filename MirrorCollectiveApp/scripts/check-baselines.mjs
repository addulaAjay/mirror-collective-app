/**
 * Ratcheting quality gate.
 *
 * This repo carries pre-existing debt: 19 tsc errors and 638 eslint problems
 * as of 2026-12-06. Failing CI on their mere existence would make every PR
 * red and train people to ignore it; failing only on an INCREASE catches new
 * debt while leaving the old alone.
 *
 * Counts that drop below the baseline are reported as a ratchet opportunity
 * rather than silently accepted, so the numbers in ci-baselines.json actually
 * come down over time instead of drifting upward.
 */
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const baseline = JSON.parse(readFileSync(new URL('../ci-baselines.json', import.meta.url)));

/** Run a command and count matches, tolerating a non-zero exit. */
const count = (cmd, re) => {
  let out = '';
  try {
    out = execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    out = `${e.stdout ?? ''}${e.stderr ?? ''}`;
  }
  return (out.match(re) ?? []).length;
};

const checks = [
  { name: 'tsc', actual: count('npx tsc --noEmit', /error TS/g) },
  { name: 'eslint', actual: count('npx eslint . -f compact', /^.*: line \d+/gm) },
];

let failed = false;
for (const { name, actual } of checks) {
  const max = baseline[name];
  if (actual > max) {
    console.error(`FAIL ${name}: ${actual} (baseline ${max}) — this change adds ${actual - max}`);
    failed = true;
  } else if (actual < max) {
    console.log(`OK   ${name}: ${actual} (baseline ${max}) — ratchet ci-baselines.json down to ${actual}`);
  } else {
    console.log(`OK   ${name}: ${actual} (at baseline)`);
  }
}
process.exit(failed ? 1 : 0);
