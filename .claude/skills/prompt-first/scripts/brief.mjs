#!/usr/bin/env node
// The execution prompt of one item, written before the code is touched.
//   node brief.mjs new wet-street "the street looks dry after the rain"
//   node brief.mjs open wet-street      checks it and unlocks only the files it lists; repeat after a new message about the same item
//   node brief.mjs done wet-street      needs every check marked and the result written
//   node brief.mjs list                 [--dir <game>]
//   node brief.mjs on                   the hooks of the plugin protect this folder from now on. Only when the user asks for it
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { selectTask } from '../../game-director/scripts/plan.mjs';
import { FOLDER, ON, briefText, briefRoot, causeOf, gameState, json, parse, problems, save, unfinished } from './lib.mjs';

const { values, positionals: [command, slug, ...words] } = parseArgs({ allowPositionals: true, options: { dir: { type: 'string', default: '.' } } });
const root = briefRoot(values.dir);
const stop = (text, code = 1) => { console.error(text); process.exit(code); };
const file = slug && join(root, FOLDER, slug + '.md');

if (command === 'on') {
  const marker = join(resolve(values.dir), ON);
  if (!existsSync(marker)) writeFileSync(marker, 'The prompt-first plugin protects this game: a file opens for editing only through a brief in docs/briefs. Delete this file to stop.\n');
  console.log(`${marker}\nProtected from now on, where the hooks run. The user turns it off by deleting this file.`);
  process.exit(0);
}
if (command === 'list') {
  const open = json(gameState(root));
  const all = existsSync(join(root, FOLDER)) ? readdirSync(join(root, FOLDER)).filter((f) => f.endsWith('.md')) : [];
  for (const f of all) { const s = f.slice(0, -3); console.log(`${open[s] ? 'open ' : unfinished(briefText(root, s)).length ? 'draft' : 'done '} ${s}`); }
  process.exit(0);
}
if (!['new', 'open', 'done'].includes(command) || !/^[a-z0-9][a-z0-9-]{1,60}$/.test(slug ?? '')) stop('Use: brief.mjs new <item-name> "request" | open <item-name> | done <item-name> | list | on  [--dir <game>]', 2);

if (command === 'new') {
  const request = words.join(' ').replace(/\s+/g, ' ').trim();
  if (!request) stop('Give the words of the user for this item', 2);
  if (existsSync(file)) stop(`${FOLDER}/${slug}.md already exists: continue it, or choose another name`);
  const skills = selectTask(request);
  mkdirSync(join(root, FOLDER), { recursive: true });
  writeFileSync(file, `# ${slug}

Request: ${request}
Skills: ${skills.join(', ') || '...'}
Reference: ...

## Files
- ...

## Cause
...
- path:line \`code\`

## Parameters
| What | Now | Change to |
| --- | --- | --- |
| ... | ... | ... |

## Keep
- ...

## Acceptance
- [ ] ... | ...
- [ ] ... | ...

## Result
`);
  console.log(`${FOLDER}/${slug}.md\nRead first: ${skills.join(', ') || 'choose the skill of the subject'}`);
} else {
  const text = briefText(root, slug);
  if (!text) stop(`${FOLDER}/${slug}.md does not exist: start with "new"`);
  const state = json(gameState(root)), cause = causeOf(text);
  const wrong = problems(root, text, { seen: state[slug]?.cause === cause });
  if (command === 'done') wrong.push(...unfinished(text));
  if (wrong.length) stop(`${slug} is not ready:\n- ${wrong.join('\n- ')}`);
  const files = parse(text).files.map((f) => f.path);
  if (command === 'open') state[slug] = { at: Date.now(), cause, files };
  else delete state[slug];
  save(gameState(root), state);
  if (command === 'open') console.log(`${slug} open. Unlocked:\n- ${files.join('\n- ')}`);
  else console.log(`${slug} done.${/^- \[!\]/m.test(text) ? ' Tell the user about the checks marked [!].' : ''}`);
}
