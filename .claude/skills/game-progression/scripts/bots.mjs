#!/usr/bin/env node
// Can every level be won? node bots.mjs [adapter, tools/bots.ts] [--seeds 20] [--first 0.7]
// The adapter is described in the SKILL.md. Exit: 0 pass, 1 a level failed, 2 no usable adapter.
import { existsSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

function random(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const finite = (v) => typeof v === 'number' ? Number.isFinite(v) : !v || typeof v !== 'object' || Object.values(v).every(finite);

export function runBots(game, { seeds = 20, first = 0.7 } = {}) {
  for (const k of ['levels', 'limit', 'actions', 'STEP', 'create', 'step', 'outcome', 'expert']) if (game[k] === undefined) throw new Error(`The adapter does not export ${k}`);
  if (!game.levels.length || !game.actions.length) throw new Error('The adapter needs at least one level and one action');
  const steps = Math.ceil(game.limit / game.STEP), errors = [], rows = [];
  const play = (state, bot, count) => {
    for (let i = 0; i < count; i++) {
      const end = game.outcome(state);
      if (end) return end;
      game.step(state, bot(state, i));
      if (i % 30 === 0 && !finite(state)) return 'broken';
    }
    return finite(state) ? game.outcome(state) : 'broken';
  };
  // Sees the game 250 ms late and, every half second, has a 15% chance of holding a random input.
  const novice = (seed) => {
    const r = random(seed), late = Math.round(0.25 / game.STEP), slot = Math.round(0.5 / game.STEP), queue = []; let wrong = null;
    return (state, i) => {
      if (i % slot === 0) wrong = r() < 0.15 ? game.actions[Math.floor(r() * game.actions.length)] : null;
      queue.push(structuredClone(game.expert(state)));
      const seen = queue.length > late ? queue.shift() : queue[0];
      return wrong ?? seen;
    };
  };
  const chaos = (seed) => {
    const r = random(seed); let input = game.actions[0], left = 0;
    return () => { if (left-- <= 0) { input = game.actions[Math.floor(r() * game.actions.length)]; left = 5 + Math.floor(r() * 40); } return input; };
  };
  game.levels.forEach((level, index) => {
    const row = { level, expert: 0, novice: 0, trapped: 0 };
    for (let seed = 1; seed <= seeds; seed++) {
      const a = game.create(level, seed), b = game.create(level, seed);
      const end = play(a, game.expert, steps); play(b, game.expert, steps);
      if (JSON.stringify(a) !== JSON.stringify(b)) errors.push(`${level}, seed ${seed}: the same inputs gave two results`);
      if (end === 'win') row.expert++; else errors.push(`${level}, seed ${seed}: the expert ended with ${end ?? 'no result'}`);
      if (play(game.create(level, seed), novice(seed), steps) === 'win') row.novice++;
      const state = game.create(level, seed), early = play(state, chaos(seed), Math.floor(steps / 3));
      const after = early ?? play(state, game.expert, steps);
      if (!after || after === 'broken') { row.trapped++; errors.push(`${level}, seed ${seed}: after random input the match ${after ? 'has a number that is not finite' : 'cannot end'}`); }
    }
    if (index === 0 && row.novice / seeds < first) errors.push(`${level}: the novice won ${row.novice} of ${seeds}; the first level needs ${Math.round(first * 100)}%`);
    rows.push(row);
  });
  return { rows, errors };
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { seeds: { type: 'string', default: '20' }, first: { type: 'string', default: '0.7' } } });
  const file = resolve(positionals[0] ?? 'tools/bots.ts'), seeds = Number(values.seeds), first = Number(values.first);
  try {
    if (!existsSync(file)) throw new Error(`${file} does not exist. Write the adapter described in the game-progression skill.`);
    if (!Number.isInteger(seeds) || seeds < 1 || !(first >= 0 && first <= 1)) throw new Error('--seeds is a whole number from 1, --first a fraction from 0 to 1');
    const { rows, errors } = runBots(await import(pathToFileURL(file).href), { seeds, first });
    console.table(rows);
    for (const e of errors.slice(0, 20)) console.error(e);
    if (errors.length > 20) console.error(`and ${errors.length - 20} more`);
    console.log(errors.length ? 'FAIL' : `ok, ${seeds} seeds per level. Bots prove it can be won, not that it is fun.`);
    process.exitCode = errors.length ? 1 : 0;
  } catch (e) { console.error(e.message); process.exitCode = 2; }
}
