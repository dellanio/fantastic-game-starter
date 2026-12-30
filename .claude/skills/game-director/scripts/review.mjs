import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readTechniques } from '../../visual-gate/scripts/techniques.mjs';

function sections(text) {
  const result = new Map();
  for (const section of text.split(/^## /m).slice(1)) {
    const [title, ...lines] = section.split('\n');
    result.set(title.split(' (')[0].trim(), lines.join('\n').trim());
  }
  return result;
}

function design(text) {
  const parts = sections(text);
  for (const title of ['Fantasy', 'Core loop', 'Pressure', 'Defeat', 'Ending', 'Out of scope', 'Prototype']) {
    const body = parts.get(title);
    if (!body || body.length < 5 || /\{[^}]*\}/.test(body)) return 'Complete the design template section ' + title;
  }
  const exclusions = parts.get('Out of scope').match(/^[-*] .+/gm) ?? [];
  if (new Set(exclusions.map(s => s.slice(2).trim())).size < 5) return 'List five distinct exclusions';
  for (const item of ['Question', 'Keep if', 'Kill if']) {
    if (!new RegExp('^- ' + item + ': .{5,}', 'm').test(parts.get('Prototype'))) return 'Prototype needs ' + item;
  }
}

function playtest(text) {
  const parts = sections(text);
  const reports = new Set();
  for (const n of [1, 2, 3]) {
    const report = parts.get('Person ' + n) ?? '';
    for (const field of ['Machine and browser', 'Where they stopped', 'What they did not understand', 'Tried again']) {
      if (!new RegExp('^- ' + field + ': +\\S', 'm').test(report)) return 'Complete Person ' + n + ' / ' + field;
    }
    if (!/^- Tried again: (yes|no)\b/im.test(report)) return 'Record retry for person ' + n;
    reports.add(report);
  }
  if (reports.size !== 3) return 'Review duplicated playtest records';
  if (!/^- Bot notes .*: +\S/m.test(parts.get('Smoke and bot') ?? '') ||
      (parts.get('What changed') ?? '').length < 10) return 'Complete bot notes and changes';
}

export function review(name, text, dir) {
  if (name === '01-gdd') return design(text);
  if (name === '02-art-direction') {
    try { readTechniques(text); } catch (error) { return error.message; }
  }
  if (name === '04-prototype') {
    const answers = text.match(/^Answer:.*$/gm) ?? [];
    if (answers.length !== 1 || answers[0].trim() !== 'Answer: yes') return 'Prototype needs Answer: yes. A no returns to stage 1.';
    if (!/^Evidence: .{15,}/m.test(text)) return 'Record the observed prototype result under Evidence';
  }
  if (name === '09-playtest') return playtest(text);

  const flags = { '05-assets': ['--plan'], '06-vertical-slice': ['--first-scene'], '08-production': [] };
  if (flags[name]) {
    const script = fileURLToPath(new URL('../../../../tools/kit/assets.mjs', import.meta.url));
    const result = spawnSync(process.execPath, [script, ...flags[name]], { cwd: dir, encoding: 'utf8' });
    if (result.status !== 0) return result.stderr || result.stdout || 'Could not verify the game assets';
  }
}
