import test from 'node:test';
import assert from 'node:assert/strict';
import { createGovernor, createQuality, startLevel } from '../.claude/skills/performance-mobile/assets/quality.js';
import { compareBudget, isSoftware, summary } from '../.claude/skills/performance-mobile/scripts/budget.mjs';

test('high keeps the whole screen and a phone starts on low unless the player chose', () => {
  const q = createQuality();
  assert.equal(q.pixelRatio(3840, 2160, 2), 2);
  q.set('low');
  assert.equal(q.pixelRatio(390, 844, 3) * 390, 720);
  assert.equal(q.pixelRatio(390, 844, 1), 1, 'never draws more than the screen has');
  assert.throws(() => q.set('constructor'), /Unknown/);
  const phone = { touch: true, width: 390, height: 844 };
  assert.equal(startLevel(phone), 'low');
  assert.equal(startLevel({ ...phone, saved: 'high' }), 'high');
  assert.equal(startLevel({ touch: false, width: 1920, height: 500 }), 'high');
});

test('the automatic level is quick to fall, slow to rise and does not retry a level that failed', () => {
  const run = (g, ms, seconds) => { const seen = []; for (let t = 0; t < seconds * 1000; t += ms) { const l = g.update(ms); if (l) seen.push(l); } return seen; };
  const g = createGovernor({ level: 'high', target: 1000 / 60 });
  assert.deepEqual(run(g, 40, 2), []);
  assert.equal(g.update(5000), null); // hidden tab
  assert.deepEqual(run(g, 40, 2), []);
  assert.deepEqual(run(g, 40, 2), ['medium']);
  assert.deepEqual(run(g, 16.6, 60), []);
  const low = createGovernor({ level: 'low', target: 1000 / 60 });
  assert.deepEqual(run(low, 16.6, 14), []);
  assert.deepEqual(run(low, 16.6, 4), ['medium']);
});

test('times need a known graphics card and budgets name what passed them', () => {
  for (const c of ['', 'ANGLE (Google, Vulkan (SwiftShader))', 'llvmpipe', 'Microsoft Basic Render Driver']) assert.ok(isSoftware(c), c);
  assert.ok(!isSoftware('nvidia ampere'));
  assert.throws(() => summary([16]), /Only 1/);
  const frame = summary([...Array(95).fill(16), ...Array(5).fill(50)]);
  assert.deepEqual([frame.p50, frame.p95, frame.worst], [16, 50, 50]);
  assert.deepEqual(compareBudget({ frame, drawCalls: 501, megabytes: 1 }, 'desktop'), ['p95 50, limit 18', 'drawCalls 501, limit 500']);
  assert.deepEqual(compareBudget({ frame: null, drawCalls: 501 }, 'desktop', { drawCalls: 600 }), []);
  assert.throws(() => compareBudget({}, 'tablet'), /Unknown/);
});
