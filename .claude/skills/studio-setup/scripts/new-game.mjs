#!/usr/bin/env node
// Copies the base project into an empty folder:  node new-game.mjs ../my-game
// Nothing is overwritten: a folder with anything but .git is refused. The files that make the starter a plugin stay behind.
import { constants, copyFileSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const BASE = ['.agents/skills', '.claude/licencas-plugin', '.claude/settings.json', '.claude/skills', '.claude/tools', '.codex', '.gitattributes', '.gitignore',
  'AGENTS.md', 'CLAUDE.md', 'CREDITS.md', 'PROGRESSO.md', 'README.md', 'README.pt-BR.md', 'docs', 'game-assets.json', 'index.html', 'package-lock.json', 'package.json',
  'public', 'src', 'tests', 'tools', 'tsconfig.json', 'vite.config.ts'];
/** Maintains the plugin itself, or is made on each machine. */
export const LEFT = ['tools/plugin.mjs', 'tests/plugin.test.mjs', 'tools/bin', 'public/basis', '.claude/settings.local.json'];
const junk = /(^|\/)(node_modules|__pycache__|\.git|\.DS_Store|\.env(\..*)?|[^/]*\.pyc)$/;

/** Files of the base under `root`, and the entries of the base that are not there. */
export function baseFiles(root) {
  const files = [], missing = [];
  const walk = (path) => {
    if (LEFT.includes(path) || junk.test(path)) return;
    const entry = lstatSync(join(root, path));
    if (entry.isDirectory()) for (const name of readdirSync(join(root, path))) walk(`${path}/${name}`);
    else if (entry.isFile()) files.push(path);
  };
  for (const path of BASE) if (existsSync(join(root, path))) walk(path); else missing.push(path);
  return { files, missing };
}

export function createGame(root, target) {
  const { files, missing } = baseFiles(root);
  if (missing.length) throw new Error(`The base is incomplete in ${root}: ${missing.join(', ')}. Install the plugin again`);
  if (existsSync(target)) {
    if (!lstatSync(target).isDirectory()) throw new Error(`${target} is not a folder`);
    const found = readdirSync(target).filter((name) => name !== '.git');
    if (found.length) throw new Error(`${target} is not empty (${found.slice(0, 5).join(', ')}${found.length > 5 ? ', ...' : ''}). Nothing was written`);
  }
  // The nearest folder that exists decides where the target really is.
  let parent = resolve(target); while (!existsSync(parent)) parent = dirname(parent);
  const inside = relative(realpathSync(root), join(realpathSync(parent), relative(parent, resolve(target))));
  if (inside.split(sep)[0] !== '..' && !isAbsolute(inside)) throw new Error(`${target} is inside the starter. Choose a folder outside it`);
  for (const path of files) {
    mkdirSync(dirname(join(target, path)), { recursive: true });
    if (path !== 'package.json') { copyFileSync(join(root, path), join(target, path), constants.COPYFILE_EXCL); continue; }
    const text = readFileSync(join(root, path), 'utf8');
    writeFileSync(join(target, path), text.replace(/^ *"plugin": .*\r?\n/m, ''), { flag: 'wx' });
  }
  return files.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const [target, ...more] = process.argv.slice(2);
  if (!target || target.startsWith('-') || more.length) { console.error('Use: new-game.mjs <empty folder>'); process.exit(2); }
  try {
    const count = createGame(fileURLToPath(new URL('../../../../', import.meta.url)), resolve(target));
    console.log(`${count} files in ${resolve(target)}\nNext: git init (if there is no repository), npm ci with the user's yes, npm run check, and the checklist "Starting a Game" in README.md`);
  } catch (error) { console.error(error.message); process.exit(1); }
}
