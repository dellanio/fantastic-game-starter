#!/usr/bin/env node
// Cuts, joins and levels sounds from a table, then measures the finished files: node prepare.mjs sounds.json
// The table is described in the SKILL.md. Exit: 0 clean, 1 a sound needs another source or cut, 2 wrong use or no ffmpeg.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const RATE = 48000, KINDS = {
  bed: { channels: 2, lufs: -23, join: 1, ext: 'm4a', codec: ['-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart'] },
  loop: { channels: 1, lufs: -18, join: 0.25, ext: 'flac', codec: ['-c:a', 'flac', '-sample_fmt', 's16'] },
  shot: { channels: 1, peak: -3, join: 0, ext: 'm4a', codec: ['-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart'] },
};
const gain = (db) => 10 ** (db / 20);
const peakOf = (x) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
const scale = (x, k) => { for (let i = 0; i < x.length; i++) x[i] *= k; };
const bytes = (x) => Buffer.from(x.buffer, x.byteOffset, x.byteLength);

function ffmpeg(args, input) {
  const r = spawnSync('ffmpeg', ['-hide_banner', ...args], { input, maxBuffer: 1 << 30 });
  if (r.error) throw new Error(r.error.code === 'ENOENT' ? 'ffmpeg was not found. Install it first.' : r.error.message);
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr.toString().slice(-500)}`);
  return r;
}
const raw = (channels) => ['-f', 'f32le', '-ar', String(RATE), '-ac', String(channels)];
function read(file, channels, start, length) {
  const cut = start === undefined ? [] : ['-ss', String(start), '-t', String(length)];
  const { stdout } = ffmpeg(['-v', 'error', ...cut, '-i', file, '-map', '0:a:0', ...raw(channels), '-']);
  return new Float32Array(new Uint8Array(stdout).buffer); // a copy, aligned to 4 bytes
}
function level(x, channels) {
  const text = ffmpeg([...raw(channels), '-i', '-', '-af', 'ebur128=peak=true', '-f', 'null', '-'], bytes(x)).stderr.toString().split('Summary:').at(-1);
  const value = (re) => Number(text.match(re)?.[1] ?? -Infinity);
  return { lufs: value(/I:\s*(-?[\d.]+)/), peak: value(/Peak:\s*(-?[\d.]+)/) };
}

function prepare(item, base, out) {
  const kind = KINDS[item.kind], notes = [];
  if (!kind || !/^[\w-]+$/.test(item.id ?? '') || !(item.start >= 0) || !(item.length > 0)) throw new Error(`${item.id ?? 'item'}: needs id, from, start, length and kind (bed, loop or shot)`);
  const { channels } = kind, source = resolve(base, item.from);
  let fade = Math.min(kind.join, item.length / 4);
  if (item.start < fade) { notes.push(`start at ${fade} s or later, to have sound to join the loop with`); fade = 0; }
  let x = read(source, channels, item.start - fade, item.length + fade);
  if (!x.length || peakOf(x) < 1e-4) return { id: item.id, notes: ['empty or silent: check the start'], bad: true };
  if (x.length < (item.length + fade) * RATE * channels * 0.98) notes.push('the source ended early');
  if (x.reduce((n, v) => n + (Math.abs(v) >= 0.999 ? 1 : 0), 0) / x.length > 0.0005) notes.push('the source is clipped: find another');

  const ramp = (frames, f) => { for (let i = 0; i < frames; i++) for (let c = 0; c < channels; c++) f(i * channels + c, frames > 1 ? i / (frames - 1) : 1); };
  if (fade) {
    // The end becomes, at equal power, the sound that comes right before the start. Playing it again continues the recording.
    const frames = Math.round(fade * RATE), head = x.slice(0, frames * channels);
    x = x.slice(frames * channels);
    const tail = x.length - head.length;
    ramp(frames, (i, t) => { x[tail + i] = x[tail + i] * Math.cos(t * Math.PI / 2) + head[i] * Math.sin(t * Math.PI / 2); });
  } else if (item.kind === 'shot') {
    const end = Math.min(Math.floor(x.length / 8), Math.round(0.02 * RATE)), tail = x.length - end;
    ramp(end, (i, t) => { x[tail + i] *= 1 - t; });
    ramp(Math.min(48, x.length), (i, t) => { x[i] *= t; });
  }

  if (item.kind === 'shot') scale(x, gain(item.peak ?? kind.peak) / peakOf(x));
  else { const { lufs } = level(x, channels); if (lufs > -70) scale(x, gain((item.lufs ?? kind.lufs) - lufs)); }
  const file = join(out, `${item.id}.${kind.ext}`);
  let now = level(x, channels);
  if (now.peak > -1.5) { scale(x, gain(-1.5 - now.peak)); notes.push('gain lowered to keep the peak under -1.5 dBTP'); }
  for (let i = 0; i < 3; i++) { // compression can raise the peak: measure the finished file
    ffmpeg(['-y', '-v', 'error', ...raw(channels), '-i', '-', ...kind.codec, file], bytes(x));
    now = level(read(file, channels), channels);
    if (now.peak <= -1) break;
    scale(x, gain(-1.6 - now.peak));
  }
  let seam = '';
  if (item.kind !== 'shot') {
    const steps = new Float32Array(x.length - channels);
    for (let i = 0; i < steps.length; i++) steps[i] = Math.abs(x[i + channels] - x[i]);
    steps.sort();
    let jump = 0;
    for (let c = 0; c < channels; c++) jump = Math.max(jump, Math.abs(x[c] - x[x.length - channels + c]));
    const ratio = jump / (steps[Math.floor(steps.length * 0.999)] + 1e-6);
    seam = `${ratio.toFixed(1)}x`;
    if (ratio > 2) notes.push('probable click where it repeats');
  }
  return { id: item.id, file, seconds: +(x.length / channels / RATE).toFixed(2), lufs: Number.isFinite(now.lufs) && now.lufs > -69 ? now.lufs : 'short', peak: now.peak, seam, notes, bad: notes.some((n) => /ended|clipped|click|start at/.test(n)) };
}

try {
  if (process.argv.length !== 3) throw new Error('Use: prepare.mjs sounds.json');
  const table = resolve(process.argv[2]), { out, items } = JSON.parse(readFileSync(table, 'utf8'));
  if (!out || !items?.length) throw new Error('The table needs "out" and "items"');
  const base = dirname(table), folder = resolve(base, out);
  mkdirSync(folder, { recursive: true });
  const rows = items.map((item) => prepare(item, base, folder));
  console.table(rows.map(({ id, seconds, lufs, peak, seam, notes }) => ({ id, seconds, lufs, peak, seam, notes: notes.join('; ') })));
  console.log('This measures, it does not hear. Somebody must listen, and each file needs its line in CREDITS.md.');
  process.exitCode = rows.some((r) => r.bad) ? 1 : 0;
} catch (e) { console.error(e.message); process.exitCode = 2; }
