#!/usr/bin/env node
/**
 * Build a review sheet for every <state>-figma.png / <state>-rn.png pair.
 *
 *   npm run qa:compare -- <slug>
 *
 * For each state writes docs/visual-qa/<slug>/<state>-compare.png:
 *   [ Figma | App | 50% overlay | diff heat-map ]
 * and prints a mismatch % per state.
 *
 * The mismatch % is a pointer for where to look, NOT a pass/fail number:
 * glow, blur and font rasterisation differ between Figma and iOS. Read the
 * sheet, then mark each row of the spec table pass/fail in the report.
 *
 * The Figma render must be the FULL device frame (e.g. "Reflection Room Q1",
 * 393×852), not an inner content frame, or the two images will not line up.
 */

import { readdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const PANEL_WIDTH = 393 * 2; // iPhone point width @2x
const DIFF_THRESHOLD = 48; // per-pixel luminance delta counted as a mismatch
const GAP = 16;

function fail(msg) {
  console.error(`✗ qa:compare: ${msg}`);
  process.exit(1);
}

async function toPanel(file, height) {
  const img = sharp(file).resize({ width: PANEL_WIDTH });
  const resized = height
    ? img.resize({ width: PANEL_WIDTH, height, fit: 'contain', position: 'top', background: '#000' })
    : img;
  return resized.removeAlpha().raw().toBuffer({ resolveWithObject: true });
}

async function compareState(dir, state) {
  const figmaFile = join(dir, `${state}-figma.png`);
  const rnFile = join(dir, `${state}-rn.png`);

  const figmaMeta = await sharp(figmaFile).metadata();
  const height = Math.round((figmaMeta.height / figmaMeta.width) * PANEL_WIDTH);

  const figma = await toPanel(figmaFile, height);
  const rn = await toPanel(rnFile, height);
  const { width, channels } = figma.info;

  const overlay = Buffer.alloc(figma.data.length);
  const diff = Buffer.alloc(figma.data.length);
  let mismatched = 0;
  for (let i = 0; i < figma.data.length; i += channels) {
    let delta = 0;
    for (let c = 0; c < 3; c++) {
      overlay[i + c] = (figma.data[i + c] + rn.data[i + c]) >> 1;
      delta = Math.max(delta, Math.abs(figma.data[i + c] - rn.data[i + c]));
    }
    const hit = delta > DIFF_THRESHOLD;
    if (hit) mismatched++;
    // Dim copy of the app render, with mismatches painted magenta.
    diff[i] = hit ? 255 : rn.data[i] >> 2;
    diff[i + 1] = hit ? 0 : rn.data[i + 1] >> 2;
    diff[i + 2] = hit ? 255 : rn.data[i + 2] >> 2;
  }

  const raw = { width, height, channels };
  const panels = [figma.data, rn.data, overlay, diff];
  const out = join(dir, `${state}-compare.png`);
  await sharp({
    create: {
      width: width * panels.length + GAP * (panels.length - 1),
      height,
      channels: 3,
      background: '#202020',
    },
  })
    .composite(panels.map((buf, i) => ({ input: buf, raw, left: i * (width + GAP), top: 0 })))
    .png()
    .toFile(out);

  const pct = ((mismatched / (width * height)) * 100).toFixed(1);
  console.log(`  ${state.padEnd(20)} mismatch ${pct.padStart(5)}%  → ${out.replace(ROOT + '/', '')}`);
}

async function main() {
  const slug = process.argv[2];
  if (!slug || !/^[a-z0-9][a-z0-9-]*$/.test(slug)) fail('usage: npm run qa:compare -- <slug>');
  const dir = join(ROOT, 'docs', 'visual-qa', slug);
  if (!existsSync(dir)) fail(`${dir} does not exist — run figma:pull first`);

  const states = readdirSync(dir)
    .filter(f => f.endsWith('-figma.png'))
    .map(f => f.replace(/-figma\.png$/, ''));
  if (states.length === 0) fail('no <state>-figma.png files — run figma:pull first');

  console.log(`[ Figma | App | overlay | diff ]  ${slug}`);
  let missing = 0;
  for (const state of states) {
    if (!existsSync(join(dir, `${state}-rn.png`))) {
      console.log(`  ${state.padEnd(20)} ✗ no ${state}-rn.png — run: npm run qa:capture -- ${slug} ${state}`);
      missing++;
      continue;
    }
    await compareState(dir, state);
  }
  if (missing) process.exit(1);
}

main().catch(e => fail(e.message));
