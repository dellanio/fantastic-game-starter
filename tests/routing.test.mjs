// The way people ask, without the name of a technique. `unseen` was written by somebody who had not read the rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { selectTask } from '../.claude/skills/game-director/scripts/plan.mjs';
import { SKILLS, frontmatter } from '../.claude/tools/lib/rules.mjs';

const { none, ...sets } = JSON.parse(readFileSync('tests/routing.json', 'utf8'));
const pairs = Object.values(sets).flat();

test('everyday requests reach their skill without a long list of guesses', () => {
  const missed = pairs.filter(([text, skill]) => !selectTask(text).includes(skill));
  assert.deepEqual(missed, []);
  const suggested = pairs.reduce((n, [text]) => n + selectTask(text).length, 0) / pairs.length;
  assert.ok(suggested < 2.2, `${suggested.toFixed(1)} skills per request: the rules are too loose`);
  for (const text of none) assert.deepEqual(selectTask(text), [], text);
});

test('every skill is covered and its description works when only the first line is shown', () => {
  const covered = new Set(pairs.map(([, skill]) => skill));
  // Guides that people do not ask for by symptom.
  const guides = ['prompt-first', 'threejs-aaa-graphics-builder', 'threejs-lighting', 'threejs-shaders'];
  assert.deepEqual(SKILLS.filter((s) => !covered.has(s)).sort(), guides);
  const starts = new Set();
  for (const name of SKILLS) {
    const { description } = frontmatter(readFileSync(`.claude/skills/${name}/SKILL.md`, 'utf8'));
    assert.ok(description.length <= 420, `${name}: ${description.length} characters`);
    assert.match(description, /\bUse\b.*\b(when|for|to|first)\b/, `${name} does not say when to use it`);
    const start = description.slice(0, 60);
    assert.ok(!starts.has(start) && (guides.includes(name) || !/Three\.js|WebGPU/.test(description.slice(0, 40))), `${name}: start with what the user sees`);
    starts.add(start);
    for (const [, other] of description.matchAll(/(?:\(|use |with |by )([a-z]+(?:-[a-z]+)+)\)?/g)) if (/^(threejs|realistic|game|light|visual|art|water|dynamic|cloud|sound|playtest|humanoit|character|performance|first)-/.test(other)) assert.ok(SKILLS.includes(other) || !/-/.test(other), `${name} sends to ${other}, which does not exist`);
  }
});
