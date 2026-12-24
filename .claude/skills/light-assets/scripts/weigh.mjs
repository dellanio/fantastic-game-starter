#!/usr/bin/env node
// Weight per asset, heaviest first. It reports, it does not limit: node weigh.mjs <folder> [--later path,path]
import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({ allowPositionals: true, options: { later: { type: 'string', default: '' } } });
const dir = positionals[0] ?? 'dist';
const later = values.later.split(',').map((s) => s.trim()).filter(Boolean);

const files = readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile())
  .map((e) => { const p = join(e.parentPath, e.name); return { path: relative(dir, p).replaceAll('\\', '/'), bytes: statSync(p).size }; })
  .sort((a, b) => b.bytes - a.bytes);
const isLater = (p) => later.some((l) => p.startsWith(l));
const first = files.filter((f) => !isLater(f.path)).reduce((n, f) => n + f.bytes, 0);
const mb = (b) => (b / 1e6).toFixed(2).padStart(8);

for (const f of files) console.log(`${mb(f.bytes)} MB ${isLater(f.path) ? ' later' : `${((100 * f.bytes) / (first || 1)).toFixed(0).padStart(5)}%`}  ${f.path}`);
console.log(`${mb(first)} MB first scene`);
