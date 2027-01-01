import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { compareLight, measure } from '../.claude/skills/visual-gate/scripts/light.mjs';

const node = (script, ...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
const folder = t => { const d = mkdtempSync(join(tmpdir(), 'media-')); t.after(() => rmSync(d, { recursive: true, force: true })); return d; };

test('light compares a capture with its reference and names the difference', async t => {
  const dir = folder(t), a = join(dir, 'a.png'), b = join(dir, 'b.png'), out = join(dir, 'sheet.jpg');
  const flat = (background, file) => sharp({ create: { width: 40, height: 20, channels: 3, background } }).png().toFile(file);
  await flat({ r: 120, g: 120, b: 120 }, a); await flat({ r: 220, g: 160, b: 100 }, b);
  const notes = compareLight(await measure(a), await measure(b)).map(r => r.note);
  for (const note of ['picture too light', 'colour too strong', 'too warm']) assert.ok(notes.includes(note), note);
  assert.ok(compareLight(await measure(a), await measure(a)).every(r => r.note === ''));
  const script = '.claude/skills/visual-gate/scripts/light.mjs';
  assert.equal(node(script, a, b, '--sheet', out).status, 0);
  assert.equal((await sharp(out).metadata()).width, 1080 * 2 + 12);
  assert.equal(node(script, a).status, 2);
});
