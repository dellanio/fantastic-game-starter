#!/usr/bin/env node
// Says whether a stage may start. node stage.mjs start <1-10> [--unattended] [--dir <project>]   or   node stage.mjs status
// Exit code: 0 may start, 1 something before it is missing, 2 wrong command.
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { review } from './review.mjs';
import { coreStages, skillPath, verifyPlan } from './plan.mjs';

const STAGES = ['01-gdd', '02-art-direction', '03-scenes', '04-prototype', '05-assets', '06-vertical-slice', '07-visual-gate', '08-production', '09-playtest', '10-release'];
let args;
try { args = parseArgs({ allowPositionals: true, options: { dir: { type: 'string', default: '.' }, unattended: { type: 'boolean', default: false } } }); } catch (e) { console.error(e.message); process.exit(2); }
const { values, positionals: [command, which] } = args;

/** What is wrong with the file a stage left, or null. */
function problem(name, draft = false) {
  const path = join(resolve(values.dir), 'docs/game', `${name}.md`), label = `docs/game/${name}.md`;
  if (!existsSync(path)) return `${label} is missing`;
  const text = readFileSync(path, 'utf8').replaceAll('\r\n', '\n').trim();
  const statuses = [...text.matchAll(/^Status:.*$/gm)];
  if (statuses.length !== 1) return label + ' needs exactly one Status line';
  const status = statuses[0][0].slice(7).trim();
  const content = text.replace(/^Status:.*$/m, '').split(/^## Self-review/m)[0].trim();
  if (content.replace(/^#.*$/gm, '').trim().length < 15) return `${label} is empty or incomplete`;
  const error = review(name, content, values.dir);
  if (error) return label + ': ' + error;
  if (name === '01-gdd' && text.split('\n').length > 60) return `${label} has more than 60 lines`;
  if (name === '07-visual-gate' && !/^Verdict: PASS$/m.test(text)) return `${label} has no "Verdict: PASS": fix the picture and run the visual gate again`;
  if (name === '07-visual-gate') {
    const gate = fileURLToPath(new URL('../../visual-gate/scripts/gate.mjs', import.meta.url));
    const check = spawnSync(process.execPath, [gate, '--dir', values.dir, '--verify'], { encoding: 'utf8' });
    if (check.status !== 0) return check.stderr?.trim() || 'Run the visual gate again with all twelve realism checks';
  }
  if (status === 'approved' || (draft && status === 'draft')) return null;
  if (status !== 'self-approved') return `${label} is not approved (Status: ${status ?? 'none'})`;
  if (!values.unattended) return `${label} is self-approved, which counts only in the unattended mode the user asked for`;
  const selfReview = text.split(/^## Self-review[ \t]*$/m)[1]?.split(/^## /m)[0].replace(/^Status:.*$/m, '').trim() ?? '';
  return selfReview.length < 40 ? `${label} is self-approved without a written "## Self-review"` : null;
}

function checkStages(count) {
  const errors = STAGES.slice(0, count).map((name, index) => problem(name, command === 'check' && index === count - 1));
  let active = Object.entries(coreStages).filter(([, stage]) => stage === count + 1).map(([name]) => name);
  if (count >= 3 && !errors.slice(0, 3).some(Boolean)) {
    const firstError = errors.findIndex(Boolean);
    const through = firstError < 0 ? count : firstError;
    try {
      const plan = verifyPlan(values.dir, through);
      active = Object.keys(plan).filter(name => plan[name].use && plan[name].stage === count + 1);
    } catch (error) {
      errors[through - 1] = 'Check docs/game/skills-plan.json with npm run skills:plan. ' + error.message;
    }
  }
  if (command === 'start' && !errors.some(Boolean)) {
    for (const name of active) console.log('Read ' + skillPath(name, values.dir));
  }
  return errors;
}

if (command === 'start' || command === 'check') {
  const n = Number(which);
  if (!Number.isInteger(n) || n < 1 || n > 10) { console.error('Give a stage from 1 to 10'); process.exit(2); }
  const checking = command === 'check';
  const missing = checkStages(checking ? n : n - 1).filter(Boolean);
  if (missing.length) { console.error(`Stage ${n} blocked:\n- ${missing.join('\n- ')}`); process.exit(1); }
  if (checking) console.log(`Stage ${n} evidence checked. Approval status unchanged.`);
  else console.log(`Stage ${n} may start. It must leave docs/game/${STAGES[n - 1]}.md`);
} else if (command === 'status') {
  const states = checkStages(STAGES.length), next = states.findIndex(Boolean);
  STAGES.forEach((name, i) => console.log(`${states[i] ? '·' : '✓'} ${i + 1}. ${name}${states[i] ? `: ${states[i].replace(`docs/game/${name}.md `, '')}` : ''}`));
  console.log(next < 0 ? 'All stages done' : `Next: ${next + 1}`);
} else { console.error('Use: stage.mjs start <1-10> [--unattended] [--dir <project>]  or stage.mjs check <1-10> or stage.mjs status'); process.exit(2); }
