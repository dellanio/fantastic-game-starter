import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const node = (script, ...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
const folder = t => { const d = mkdtempSync(join(tmpdir(), 'media-')); t.after(() => rmSync(d, { recursive: true, force: true })); return d; };

test('sounds reach their level, loops join and bad sources fail', { skip: spawnSync('ffmpeg', ['-version']).error && 'ffmpeg is not installed' }, t => {
  const dir = folder(t), table = join(dir, 'sounds.json');
  // 97.3 Hz does not fit the cut, so an untreated loop would click.
  const wav = (name, filter) => assert.equal(spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', filter, join(dir, name)]).status, 0);
  wav('tone.wav', 'sine=f=97.3:d=8:r=48000'); wav('clipped.wav', 'sine=f=200:d=3:r=48000,volume=40dB');
  const run = items => { writeFileSync(table, JSON.stringify({ out: 'out', items })); return node('.claude/skills/game-audio/scripts/prepare.mjs', table); };
  const item = { from: 'tone.wav', start: 2, length: 3 };
  const good = run([{ ...item, id: 'bed', kind: 'bed' }, { ...item, id: 'loop', kind: 'loop' }, { ...item, id: 'shot', kind: 'shot', length: 0.4 }]);
  assert.equal(good.status, 0, good.stdout + good.stderr);
  for (const f of ['bed.m4a', 'loop.flac', 'shot.m4a']) assert.ok(existsSync(join(dir, 'out', f)), f);
  assert.match(good.stdout, /bed'.* -23(\.0)? /); assert.match(good.stdout, /loop'.* -18(\.0)? /);
  for (const [bad, why] of [[{ ...item, id: 'x', kind: 'loop', start: 0 }, /start at/], [{ ...item, id: 'x', kind: 'shot', start: 7 }, /ended early/], [{ ...item, id: 'x', kind: 'shot', from: 'clipped.wav', start: 0, length: 2 }, /clipped/]]) {
    const r = run([bad]); assert.equal(r.status, 1, r.stdout + r.stderr); assert.match(r.stdout, why);
  }
  assert.equal(run([{ ...item, id: '../x', kind: 'loop' }]).status, 2);
});
