import test from 'node:test';
import assert from 'node:assert/strict';
import { createProgress, createSave } from '../.claude/skills/game-progression/assets/progress.js';
import { runBots } from '../.claude/skills/game-progression/scripts/bots.mjs';

const goals = [{ id: 'finish', text: 'Finish', met: r => r.won }, { id: 'fast', text: 'Under 30 s', met: r => r.won && r.time < 30 }];
const make = cost => createProgress([{ id: 'a', cost: 0, goals }, { id: 'b', cost, goals }]);
const memory = (start = {}) => ({ data: { ...start }, getItem(k) { return this.data[k] ?? null; }, setItem(k, v) { this.data[k] = v; } });

test('medals add up over attempts, open levels and are never lost', () => {
  const p = make(1), start = p.fresh();
  assert.throws(() => p.record(start, 'b', { won: true }), /not open/);
  const lost = p.record(start, 'a', { won: false });
  assert.deepEqual(lost.missing.map(g => g.id), ['finish', 'fast']);
  assert.deepEqual(lost.next, { level: 'a', goal: 'finish', text: 'Finish' });
  const won = p.record(lost.data, 'a', { won: true, time: 50 });
  assert.deepEqual([won.earned, won.opened, won.next.level], [['finish'], ['b'], 'b']);
  assert.deepEqual(p.record(won.data, 'a', { won: false }).data.earned, { a: ['finish'] });
  assert.deepEqual(make(9).open(won.data), ['a', 'b'], 'an update closed a level');
  assert.deepEqual([make(2).audit(1), make(2).audit(2)], [['b'], []]);
});

test('a save survives reload, two tabs, damage, a newer version and blocked storage', () => {
  const p = make(1), storage = memory(), save = createSave({ storage, key: 's', progress: p });
  assert.equal(save.load().status, 'new');
  const a = p.record(p.fresh(), 'a', { won: true, time: 50 }).data;
  assert.ok(save.write(a));
  assert.ok(save.write(p.fresh())); // an old tab
  assert.deepEqual(save.load(), { data: a, status: 'ok' });
  storage.data.s = '{oops';
  assert.equal(save.load().status, 'broken');
  assert.equal(storage.data['s.broken'], '{oops');
  const newer = JSON.stringify({ version: 2, data: a });
  storage.data.s = newer;
  assert.equal(save.write(a), false);
  assert.equal(storage.data.s, newer);
  const next = createSave({ storage: memory({ s: JSON.stringify({ version: 1, data: { done: ['a'] } }) }), key: 's', progress: p, version: 2, migrate: d => ({ earned: { a: ['finish'] }, opened: d.done }) });
  assert.deepEqual(next.load().data.earned, { a: ['finish'] });
  const blocked = createSave({ storage: { getItem() { throw new Error(); }, setItem() { throw new Error(); } }, key: 's', progress: p });
  assert.deepEqual([blocked.load().status, blocked.write(a)], ['blocked', false]);
});

const game = (rules = {}) => ({
  STEP: 1 / 60, limit: 20, levels: ['one'], actions: [{ x: 1 }, { x: -1 }, { x: 0 }],
  create: () => ({ x: 0, time: 0 }), expert: () => ({ x: 1 }),
  step(s, i) { s.x += i.x / 60; s.time += 1 / 60; },
  outcome: s => s.x >= 5 ? 'win' : s.time > 15 ? 'lose' : null, ...rules,
});
test('the bots pass a fair level and reject impossible, harsh, trapping and broken ones', () => {
  const bad = rules => runBots(game(rules), { seeds: 5 }).errors.join('\n');
  assert.equal(bad({}), '');
  assert.match(bad({ outcome: s => s.time > 3 ? 'lose' : null }), /expert ended with lose/);
  assert.match(bad({ outcome: s => s.x >= 5 ? 'win' : s.time > 5.02 ? 'lose' : null }), /novice won 0/);
  assert.match(bad({ step(s, i) { if (s.x > -0.1) s.x += i.x / 60; }, outcome: s => s.x >= 5 ? 'win' : null }), /cannot end/);
  assert.match(bad({ step(s, i) { s.x += i.x < 0 ? NaN : i.x / 60; } }), /not finite/);
  assert.match(bad({ step(s, i) { s.x += i.x / 60; s.noise = Math.random(); } }), /two results/);
  assert.throws(() => runBots({}), /does not export/);
});
