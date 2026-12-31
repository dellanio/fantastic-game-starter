#!/usr/bin/env node
// Judges docs/game/visual-gate.json and writes docs/game/07-visual-gate.md. Exit code: 0 pass, 1 fail, 2 the review is not valid.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { backends, webProfile } from '../../game-director/scripts/rendering.mjs';
import { TECHNIQUES } from './techniques.mjs';
import { verifyEvidence } from './evidence.mjs';

const CRITERIA = ['composition', 'silhouette', 'materials', 'lighting', 'people', 'ground', 'depth', 'colour', 'motion', 'readability'];
const AVERAGE = 2.3;

const { values } = parseArgs({ options: { dir: { type: 'string', default: '.' }, verify: { type: 'boolean' } } });
const folder = join(resolve(values.dir), 'docs/game'), file = join(folder, 'visual-gate.json');
const problems = [];
let profile;
try { profile = webProfile(values.dir); }
catch (error) { console.error(error.message); process.exit(2); }
const { modes } = profile;
let sheet;
try { sheet = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { console.error(`Cannot read ${file}: ${e.message}`); process.exit(2); }

if (!sheet || typeof sheet !== 'object') { console.error('Invalid review sheet'); process.exit(2); }
const scores = sheet.scores ?? {};
for (const name of Object.keys(scores)) if (!CRITERIA.includes(name)) problems.push(`${name}: not one of the ten criteria`);
for (const name of CRITERIA) {
  const entry = scores[name];
  if (!entry) { problems.push(`${name}: not scored`); continue; }
  if (!Number.isInteger(entry.score) || entry.score < 0 || entry.score > 3) problems.push(`${name}: the score must be 0, 1, 2 or 3`);
  if (typeof entry.evidence !== 'string' || entry.evidence.trim().length < 15) problems.push(`${name}: evidence is missing: say what differs from the reference`);
}
const realism = sheet.realism ?? {};
const failures = [];
let applicable = 0;
for (const key of Object.keys(realism)) {
  if (!TECHNIQUES.includes(key)) problems.push(`Unknown realism check: ${key}`);
}
for (const key of TECHNIQUES) {
  const entry = realism[key];
  if (!['pass', 'fail', 'na'].includes(entry?.status)) {
    problems.push(`${key}: expected pass, fail or na`);
    continue;
  }
  if (typeof entry.evidence !== 'string' || entry.evidence.trim().length < 15) {
    problems.push(`${key}: explain the comparison or exclusion`);
  }
  if (entry.status === 'na') continue;
  applicable++;
  if (entry.status === 'fail') failures.push(key);
  for (const mode of backends) {
    if (!modes.includes(mode) && mode in entry) problems.push(`${key}: unexpected backend ${mode}`);
  }
  for (const mode of modes) {
    const pair = entry[mode];
    if (!Array.isArray(pair) || pair.length !== 2 || pair[0] === pair[1]) {
      problems.push(`${key}: supply two distinct ${mode} captures`);
    }
  }
}
if (!applicable) problems.push('Evaluate at least one applicable technique');
if (problems.length) { console.error(`Not a valid review:\n- ${problems.join('\n- ')}`); process.exit(2); }
let evidenceDigest;
try {
  evidenceDigest = await verifyEvidence(folder, sheet, profile);
} catch (error) {
  console.error(`Invalid visual evidence: ${error.message}`);
  process.exit(2);
}

const total = CRITERIA.reduce((sum, name) => sum + scores[name].score, 0), zeros = CRITERIA.filter((name) => scores[name].score === 0);
const pass = total / 10 >= AVERAGE - 1e-9 && !zeros.length && !failures.length;
const cell = (text) => text.trim().replace(/\s+/g, ' ').replaceAll('|', '\\|');
const worst = [...CRITERIA].sort((a, b) => scores[a].score - scores[b].score).filter((n) => scores[n].score < 3).slice(0, 3);
const reason = zeros.length ? `zero in ${zeros.join(', ')}` : `average ${(total / 10).toFixed(2)}, needed ${AVERAGE}`;
const realismRows = TECHNIQUES.map((key) => {
  const entry = realism[key];
  const frames = (mode) => entry.status === 'na' ? '-' : entry[mode].map(cell).join(' -> ');
  return `| ${key} | ${entry.status} | ${modes.map(frames).join(' | ')} | ${cell(entry.evidence)} |`;
});
const summary = failures.length ? `Failed realism: ${failures.join(', ')}` : `Realism: ${applicable} passed, ${TECHNIQUES.length - applicable} excluded`;
const report = `# Visual gate

Reference: ${cell(sheet.reference)}
Author: ${cell(sheet.author)}
Reviewer: ${cell(sheet.reviewer)}
Views: ${sheet.views.map(cell).join(', ')}
Motion: ${sheet.motion.map(cell).join(', ')}
Evidence SHA-256: ${evidenceDigest}

| Criterion | Score | Capture | Evidence |
| --- | --- | --- | --- |
${CRITERIA.map((n) => `| ${n} | ${scores[n].score} | ${cell(scores[n].capture)} | ${cell(scores[n].evidence)} |`).join('\n')}

Average: ${(total / 10).toFixed(2)}. Zeros: ${zeros.length ? zeros.join(', ') : 'none'}.
${worst.length ? `Fix first: ${worst.join(', ')}.\n` : ''}
## Realism

Primary: ${profile.primary}. Compare: ${profile.compareBackends}.

| Technique | Status | ${modes.join(' | ')} | Evidence |
| --- | --- | ${modes.map(() => '---').join(' | ')} | --- |
${realismRows.join('\n')}

${summary}

Verdict: ${pass ? 'PASS' : 'FAIL'}
`;
const output = join(folder, '07-visual-gate.md');
if (values.verify) {
  if (!existsSync(output) || !readFileSync(output, 'utf8').replaceAll('\r\n', '\n').startsWith(report)) {
    console.error('The report is outdated. Run the visual gate again.');
    process.exit(2);
  }
  process.exit(pass ? 0 : 1);
}
writeFileSync(output, report + 'Status: draft\n');
console.log(`${pass ? 'PASS' : 'FAIL'}: ${reason}. ${summary}. Written to docs/game/07-visual-gate.md`);
process.exit(pass ? 0 : 1);
