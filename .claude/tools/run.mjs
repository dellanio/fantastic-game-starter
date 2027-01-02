#!/usr/bin/env node
// Runs a command of the starter in any game, from the folder of the game:
//   node run.mjs captura play "camera=play"     same name and arguments as npm run captura -- play "camera=play"
//   node run.mjs tools/kit/pack.mjs in.glb out.glb     a file the guides mention
// It reads and writes in the current folder. The names are those of package.json, beside the skills.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const { scripts } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const portable = Object.fromEntries(Object.entries(scripts).flatMap(([name, line]) => {
  const words = line.split(' ');
  return words[0] === 'node' && !line.includes('&') && /^(\.claude\/skills\/[\w-]+\/scripts|tools)\/[\w/-]+\.mjs$/.test(words[1]) ? [[name, words.slice(1)]] : [];
}));
/** What only makes sense inside the starter or belongs to the code of each game. */
const OWN = {
  'skills:sync': 'It maintains the starter itself.', plugin: 'It maintains the starter itself.',
  'tools/preparar-nuvem.sh': 'It installs the packages of the starter. For Blender and Rocketbox ask the user (about 820 MB) and run tools/kit/setup.sh.',
  sim: 'It plays the rules of this game without a browser: write it with the gameplay-feel skill.',
};
const stop = (text, code = 2) => { console.error(text); process.exit(code); };

const [name, ...args] = process.argv.slice(2).filter((word, i) => !(i === 1 && word === '--'));
const names = `Names: ${Object.keys(portable).filter((n) => !OWN[n]).join(', ')}`;
if (name === 'list') { console.log(names); process.exit(0); }
if (!name) stop(`Use: run.mjs <name or file> [arguments]\n${names}`);
if (OWN[name] || (scripts[name] && !portable[name])) stop(`${name} has no version for other projects. ${OWN[name] ?? 'Use the command this game has for it.'}`);

const file = posix.normalize(name.replaceAll('\\', '/'));
const [target, ...fixed] = portable[name] ?? [file];
if (!portable[name] && (!/^(tools\/|\.claude\/skills\/[\w-]+\/scripts\/)[\w/-]+\.(mjs|sh|py)$/.test(file) || !existsSync(join(root, file)))) stop(`${name}: unknown. Run "run.mjs list"`);
if (!existsSync(join(process.cwd(), 'package.json')) && !existsSync(join(process.cwd(), 'index.html'))) console.error(`note  no package.json or index.html in ${process.cwd()}: run this from the folder of the game`);

const script = resolve(root, target);
const python = process.env.BLENDER_PYTHON ?? join(homedir(), 'blender', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
if (script.endsWith('.py') && !existsSync(python)) stop(`Blender as a Python module not found: ${python}. Set BLENDER_PYTHON, or ask the user (about 820 MB) and run tools/kit/setup.sh`, 4);
const program = script.endsWith('.py') ? python : script.endsWith('.sh') ? 'sh' : process.execPath;
// A value given on the command line replaces the fixed one (npm run peso ends in "dist").
const run = spawnSync(program, [script, ...(args.length ? args : fixed)], { stdio: 'inherit' });
if (run.error) stop(`${program}: ${run.error.message}`, 1);
process.exit(run.status ?? 1);
