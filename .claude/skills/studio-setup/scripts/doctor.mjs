#!/usr/bin/env node
// Lists what this machine has and what is missing: node doctor.mjs [--dir project] [--json]
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: { dir: { type: 'string', default: '.' }, json: { type: 'boolean', default: false } } });
const dir = resolve(values.dir);
const atLeast = (v, min) => { const a = v.split('.').map(Number), b = min.split('.').map(Number); for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); return true; };
const run = (cmd) => { try { return execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 15_000 }).trim(); } catch { return ''; } };
const installed = (p) => { try { return JSON.parse(readFileSync(join(dir, 'node_modules', p, 'package.json'))).version; } catch { return ''; } };

function chrome() {
  const e = process.env;
  const places = [e.CHROME, '/opt/pw-browsers/chromium', '/usr/bin/chromium', '/usr/bin/chromium-browser', ...[e.PROGRAMFILES, e['PROGRAMFILES(X86)'], e.LOCALAPPDATA].filter(Boolean).map((p) => join(p, 'Google/Chrome/Application/chrome.exe')),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/opt/google/chrome/chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable'];
  return places.find((p) => p && existsSync(p)) ?? '';
}

const checks = [];
const add = (id, required, found, ok, fix) => checks.push({ id, required, found: found || 'not found', ok: Boolean(ok), ...(ok ? {} : { fix }) });
const node = process.versions.node;
add('node', true, node, atLeast(node, '22.18.0'), 'Install Node 22.18 or newer from nodejs.org');
const npm = run('npm --version');
add('npm', true, npm, npm, 'It comes with Node');
const git = run('git --version');
add('git', false, git, git, 'Install git, so every stage can be undone');
add('chrome', true, chrome() && 'installed', chrome(), 'Install Chrome or Chromium and set CHROME to its executable');
for (const [p, min] of [['three', '0.188.0'], ['vite', '8.0.0'], ['playwright-core', '1.60.0'], ['gltfpack', '1.0.0'], ['@gltf-transform/cli', '4.0.0']]) {
  const v = installed(p);
  add(p, true, v, v && atLeast(v, min), `npm install --save-dev ${p}@^${min}`);
}
const native = ['gltfpack', 'gltfpack.exe'].some((f) => existsSync(join(dir, 'tools/bin', f)));
add('gltfpack with KTX2', false, native && 'tools/bin', native, 'The npm build packs geometry only. For textures run get-gltfpack.mjs from the light-assets skill');

if (values.json) console.log(JSON.stringify(checks, null, 2));
else {
  for (const c of checks) console.log(`${c.ok ? 'ok     ' : c.required ? 'MISSING' : 'note   '} ${c.id.padEnd(20)} ${c.found}${c.fix ? `\n        ${c.fix}` : ''}`);
}
process.exitCode = checks.some((c) => c.required && !c.ok) ? 1 : 0;
