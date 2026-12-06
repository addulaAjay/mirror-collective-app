#!/usr/bin/env node
/**
 * figma-pull — fetch everything needed to implement ONE Figma state, via the
 * local Figma Dev Mode MCP (http://127.0.0.1:3845/mcp, no token needed).
 *
 *   npm run figma:pull -- "<figma url>" --slug=<slug> [--state=<state>]
 *
 * Writes:
 *   docs/visual-qa/<slug>/<state>-figma.png          reference render (committed)
 *   design/.figma-export/<slug>/<state>/design.tsx   generated reference code (gitignored)
 *   design/.figma-export/<slug>/<state>/metadata.xml layer tree, ids, sizes (gitignored)
 *   design/.figma-export/<slug>/<state>/variables.json  variables used (gitignored)
 *   design/.figma-export/<slug>/<state>/assets/      raw hash-named exports (gitignored)
 *
 * Guards:
 *   - Rejects URLs that are not in the canonical screens file (Dev-Master-File)
 *     unless --allow-other-file is passed (component-library nodes).
 *   - Never lets the MCP write into src/: assets go to design/.figma-export/,
 *     which must be on Figma's allowlist (Dev Mode → MCP → Allowed directories).
 *   - Fails loudly if anything under src/ changed during the pull.
 */

import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MCP_URL = process.env.FIGMA_MCP_URL || 'http://127.0.0.1:3845/mcp';
const CANONICAL_FILE_KEY = 'xn6MdQV0gGGeedaFtHWWCo'; // Dev-Master-File (screens source of truth)
const EXPORT_ROOT = join(ROOT, 'design', '.figma-export');
const TIMEOUT_MS = 180_000;

function fail(msg) {
  console.error(`\n✗ figma-pull: ${msg}\n`);
  process.exit(1);
}

function parseArgs(argv) {
  const args = { url: null, slug: null, state: 'default', allowOtherFile: false };
  for (const a of argv) {
    if (a.startsWith('--slug=')) args.slug = a.slice(7);
    else if (a.startsWith('--state=')) args.state = a.slice(8);
    else if (a === '--allow-other-file') args.allowOtherFile = true;
    else if (!a.startsWith('--')) args.url = a;
  }
  if (!args.url || !args.slug) {
    fail('usage: npm run figma:pull -- "<figma url>" --slug=<slug> [--state=<state>] [--allow-other-file]');
  }
  if (!/^[a-z0-9][a-z0-9-]*$/.test(args.slug) || !/^[a-z0-9][a-z0-9-]*$/.test(args.state)) {
    fail('--slug and --state must be kebab-case (a-z, 0-9, -)');
  }
  return args;
}

function parseFigmaUrl(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    fail(`not a URL: ${raw}`);
  }
  const fileKey = url.pathname.split('/')[2];
  const nodeParam = url.searchParams.get('node-id');
  if (!fileKey || !nodeParam) fail('URL must be a Figma design link with ?node-id=');
  return { fileKey, nodeId: nodeParam.replace('-', ':') };
}

function srcStatus() {
  try {
    return execSync('git status --porcelain -- src', { cwd: ROOT, encoding: 'utf8' });
  } catch {
    return '';
  }
}

let sessionId = null;
let rpcId = 0;

async function rpc(method, params, { notify = false } = {}) {
  const body = { jsonrpc: '2.0', method, ...(params ? { params } : {}) };
  if (!notify) body.id = ++rpcId;
  const res = await fetch(MCP_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      ...(sessionId ? { 'mcp-session-id': sessionId } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!sessionId) sessionId = res.headers.get('mcp-session-id');
  if (notify) return null;
  const text = await res.text();
  const dataLine = text.split('\n').find(l => l.startsWith('data:'));
  const payload = JSON.parse(dataLine ? dataLine.slice(5) : text);
  if (payload.error) throw new Error(`${method}: ${JSON.stringify(payload.error)}`);
  return payload.result;
}

async function callTool(name, args) {
  const result = await rpc('tools/call', {
    name,
    arguments: { clientLanguages: 'typescript', clientFrameworks: 'react-native', ...args },
  });
  if (result.isError) {
    const msg = result.content?.map(c => c.text).join('\n') || 'unknown error';
    throw new Error(`${name}: ${msg}`);
  }
  return result.content || [];
}

const textOf = content => content.filter(c => c.type === 'text').map(c => c.text);

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const { fileKey, nodeId } = parseFigmaUrl(args.url);

  if (fileKey !== CANONICAL_FILE_KEY && !args.allowOtherFile) {
    fail(
      `URL is from file ${fileKey}, not Dev-Master-File (${CANONICAL_FILE_KEY}).\n` +
        '  Screens must be implemented from Dev-Master-File. Ask the designer for the Dev-Master link,\n' +
        '  or pass --allow-other-file if this is a component-library node.',
    );
  }

  const exportDir = join(EXPORT_ROOT, args.slug, args.state);
  const assetDir = join(exportDir, 'assets');
  const qaDir = join(ROOT, 'docs', 'visual-qa', args.slug);
  mkdirSync(assetDir, { recursive: true });
  mkdirSync(qaDir, { recursive: true });

  const srcBefore = srcStatus();

  try {
    await rpc('initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'figma-pull', version: '1.0.0' },
    });
    await rpc('notifications/initialized', null, { notify: true });
  } catch (e) {
    fail(`cannot reach Figma Dev Mode MCP at ${MCP_URL} — is the Figma desktop app open with Dev Mode MCP enabled?\n  ${e.message}`);
  }

  console.log(`→ ${args.slug}/${args.state}  node ${nodeId}  (make sure Dev-Master-File is the ACTIVE Figma tab)`);

  // 1. Metadata — layer tree with ids + sizes. Cheap; also validates the node exists.
  const meta = textOf(await callTool('get_metadata', { nodeId })).join('\n');
  if (/No node could be found/i.test(meta)) {
    fail(`node ${nodeId} not found in the active Figma tab. Open Dev-Master-File and retry.`);
  }
  writeFileSync(join(exportDir, 'metadata.xml'), meta);

  // 2. Screenshot — the visual reference, committed with the QA report.
  const shot = await callTool('get_screenshot', { nodeId });
  const img = shot.find(c => c.type === 'image');
  if (!img) fail('get_screenshot returned no image');
  const figmaPng = join(qaDir, `${args.state}-figma.png`);
  writeFileSync(figmaPng, Buffer.from(img.data, 'base64'));

  // 3. Variables — the token names the design actually binds.
  try {
    const vars = textOf(await callTool('get_variable_defs', { nodeId })).join('\n');
    writeFileSync(join(exportDir, 'variables.json'), vars);
  } catch (e) {
    console.warn(`  ! get_variable_defs failed: ${e.message}`);
  }

  // 4. Design context — reference code + exact values. Assets go to the gitignored export dir.
  try {
    const ctx = textOf(await callTool('get_design_context', { nodeId, dirForAssetWrites: assetDir }));
    writeFileSync(join(exportDir, 'design.tsx'), ctx[0] || '');
    if (ctx.length > 1) writeFileSync(join(exportDir, 'design-notes.txt'), ctx.slice(1).join('\n\n'));
  } catch (e) {
    if (/allowed directories|Cannot write/i.test(e.message)) {
      fail(
        `Figma refused to write assets to ${EXPORT_ROOT}.\n` +
          '  One-time fix: Figma desktop → Dev Mode → MCP settings → Allowed directories → add that path.\n' +
          '  Do NOT point the export at src/ — the MCP overwrites tracked files there.',
      );
    }
    throw e;
  }

  const srcAfter = srcStatus();
  if (srcAfter !== srcBefore) {
    fail(
      'files under src/ changed during the pull — the MCP wrote outside the export dir.\n' +
        '  Inspect `git status -- src` and restore with `git checkout -- <file>` before continuing.',
    );
  }

  console.log(`✓ reference render  ${figmaPng.replace(ROOT + '/', '')}`);
  console.log(`✓ spec + code       ${exportDir.replace(ROOT + '/', '')}/`);
}

main().catch(e => fail(e.message));
