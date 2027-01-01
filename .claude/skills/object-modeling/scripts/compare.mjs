#!/usr/bin/env node
// Puts the model beside its reference, view by view:  node compare.mjs source/barrel.glb barrel [--out sheet.png]
// The percentages say where to look. They never approve a model: generated pictures are not exact drawings.
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { FOLDER, findBlender } from './reference.mjs';

// As a global plugin this file lives away from the game: then sharp comes from the game's own packages.
const sharp = await import('sharp').then((m) => m.default).catch(() => {
  try { return createRequire(join(process.cwd(), 'package.json'))('sharp'); } catch { return null; }
});

export const VIEWS = ['front', 'left', 'back', 'top'];
const CELL = 560, GRID = 96;

/** Which pixels belong to the object: alpha when there is one, otherwise different from the corners. */
async function mask(input) {
  const { data, info: { width: w, height: h } } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const at = (x, y) => (y * w + x) * 4, clear = data[3] < 128;
  const corners = [at(2, 2), at(w - 3, 2), at(2, h - 3), at(w - 3, h - 3)];
  const ground = [0, 1, 2].map((c) => corners.reduce((n, i) => n + data[i + c], 0) / 4);
  const on = new Uint8Array(w * h);
  for (let i = 0; i < on.length; i++) on[i] = clear ? data[i * 4 + 3] > 128 : Math.max(...ground.map((g, c) => Math.abs(data[i * 4 + c] - g))) > 26;
  // A row or column counts only with more than stray pixels in it.
  const few = Math.max(2, Math.round(Math.min(w, h) * 0.006)), rows = Array(h).fill(0), cols = Array(w).fill(0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on[y * w + x]) { rows[y]++; cols[x]++; }
  const range = (list) => [list.findIndex((n) => n >= few), list.findLastIndex((n) => n >= few)];
  const [top, bottom] = range(rows), [left, right] = range(cols);
  return top < 0 || left < 0 ? null : { on, w, left, top, width: right - left + 1, height: bottom - top + 1 };
}

/** Overlap of the two outlines, 0 to 1, after fitting both to the same height and the same centre. */
export async function overlap(a, b) {
  const [p, q] = [await mask(a), await mask(b)];
  if (!p || !q) return null;
  const wide = Math.ceil(GRID * Math.max(p.width / p.height, q.width / q.height)), sample = (m, x, y) => {
    const s = m.height / GRID, px = Math.floor(m.left + m.width / 2 + (x + 0.5 - wide / 2) * s), py = Math.floor(m.top + (y + 0.5) * s);
    return px >= m.left && px < m.left + m.width && m.on[py * m.w + px];
  };
  let both = 0, any = 0;
  for (let y = 0; y < GRID; y++) for (let x = 0; x < wide; x++) { const i = sample(p, x, y), j = sample(q, x, y); both += i && j ? 1 : 0; any += i || j ? 1 : 0; }
  return { same: both / any, reference: p.width / p.height, model: q.width / q.height };
}

/** The four cells of a 2x2 sheet. */
export async function cells(file) {
  const { width, height } = await sharp(file).metadata(), w = Math.floor(width / 2), h = Math.floor(height / 2);
  return Promise.all([[0, 0], [w, 0], [0, h], [w, h]].map(([left, top]) => sharp(file).extract({ left, top, width: w, height: h }).png().toBuffer()));
}

async function main() {
  const { values, positionals: [model, name] } = parseArgs({ allowPositionals: true, options: { out: { type: 'string' } } });
  if (!model || !name || !existsSync(model)) throw new Error('compare.mjs source/barrel.glb barrel [--out sheet.png]');
  const record = join(FOLDER, name + '.json');
  if (!existsSync(record)) throw new Error(`There is no reference called ${name}. Make it first with reference.mjs`);
  const reference = JSON.parse(readFileSync(record, 'utf8'));
  if (!reference.approved) throw new Error('The user has not approved this reference yet');
  if (!sharp) throw new Error('This project has no sharp package. Run: npm install --save-dev sharp');
  const blender = findBlender();
  if (!blender) throw new Error('Blender was not found. Install it or set BLENDER to its executable');
  const dir = mkdtempSync(join(tmpdir(), 'views-'));
  try {
    const r = spawnSync(blender, ['-b', '--factory-startup', '--python-exit-code', '1', '-P', fileURLToPath(new URL('./views.py', import.meta.url)), '--', model, dir], { encoding: 'utf8', timeout: 180_000 });
    if (r.status !== 0) throw new Error(`Blender failed: ${(r.stderr || r.stdout || r.error?.message || '').trim().split('\n').slice(-3).join(' ')}`);
    const n = JSON.parse(readFileSync(join(dir, 'numbers.json'), 'utf8')), m = (x) => x.toFixed(2);
    console.log(`${model}: ${n.triangles} triangles, ${m(n.width)} m wide, ${m(n.depth)} m deep, ${m(n.height)} m tall, lowest point at ${m(n.bottom)} m`);
    if (reference.size) console.log(`asked for: ${reference.size}`);
    console.log(`parts: ${n.objects.join(', ')}`);
    const renders = VIEWS.map((v) => join(dir, v + '.png')), sheet = reference.views === 'object' && reference.origin.startsWith('generated');
    const pair = sheet ? await cells(join(FOLDER, reference.file)) : null, layers = [];
    if (pair) for (const [i, v] of VIEWS.entries()) {
      const o = await overlap(pair[i], renders[i]);
      console.log(o ? `${v.padEnd(6)} outline ${Math.round(o.same * 100)}% the same, width/height ${m(o.reference)} in the reference and ${m(o.model)} in the model${o.same < 0.85 ? '   <- look here' : ''}` : `${v.padEnd(6)} no outline found`);
      layers.push({ input: await sharp(pair[i]).resize(CELL, CELL, { fit: 'contain', background: '#dcdcdc' }).toBuffer(), left: i * CELL, top: 0 }, { input: renders[i], left: i * CELL, top: CELL });
    } else {
      console.log('The reference is not a four-view sheet: compare by eye.');
      layers.push({ input: await sharp(join(FOLDER, reference.file)).resize(CELL * 4, CELL, { fit: 'contain', background: '#dcdcdc' }).toBuffer(), left: 0, top: 0 }, ...renders.map((input, i) => ({ input, left: i * CELL, top: CELL })));
    }
    const out = values.out ?? join('docs/game/capturas', `modelo-${name}.png`); mkdirSync(dirname(out), { recursive: true });
    await sharp({ create: { width: CELL * 4, height: CELL * 2, channels: 3, background: '#dcdcdc' } }).composite(layers).png().toFile(out);
    console.log(`${out}: reference above, model below. Look at it and list the differences.`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try { await main(); } catch (e) { console.error(`STOP: ${e.message}`); process.exitCode = 1; }
}
