// The repository is also a plugin: manifests, commands that work away from the starter, and the copy that starts a new game.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { SKILLS } from '../.claude/tools/lib/rules.mjs';
import { BASE, LEFT, baseFiles, createGame } from '../.claude/skills/studio-setup/scripts/new-game.mjs';
import { manifests, outdated } from '../tools/plugin.mjs';

const root = resolve(import.meta.dirname, '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
// A game made with "Use this template" changes the name in step 2 of the checklist. From then on it is not the plugin.
const starter = { skip: pkg.name !== 'nome-do-jogo' && 'this repository is a game, not the starter' };
const folder = (t) => { const dir = mkdtempSync(join(tmpdir(), 'plugin-')); t.after(() => rmSync(dir, { recursive: true, force: true })); return dir; };
const put = (dir, path, data) => { mkdirSync(dirname(join(dir, path)), { recursive: true }); writeFileSync(join(dir, path), data); };
const launch = (from, cwd, ...args) => spawnSync(process.execPath, [join(from, '.claude/tools/run.mjs'), ...args], { cwd, encoding: 'utf8' });

/** The plugin as it is installed: away from the game and without packages. */
function installed(t) {
  const dir = join(folder(t), 'cache with space/plugin');
  for (const path of ['.claude/skills', '.claude/tools', 'tools', 'package.json']) cpSync(join(root, path), join(dir, path), { recursive: true });
  return dir;
}

test('the manifests are those of tools/plugin.mjs, and every path in them exists', starter, () => {
  assert.deepEqual(outdated(root), [], 'run npm run plugin');
  const files = Object.fromEntries(Object.entries(manifests()).map(([path, text]) => [path, JSON.parse(text)]));
  for (const agent of ['claude', 'codex']) {
    const plugin = files[`.${agent}-plugin/plugin.json`];
    assert.equal(plugin.name, 'fantastic-game-starter');
    assert.match(plugin.version, /^\d+\.\d+\.\d+$/);
    for (const path of [plugin.skills, plugin.hooks]) assert.ok(path.startsWith('./') && existsSync(join(root, path)), path);
  }
  for (const path of ['.claude-plugin/marketplace.json', '.agents/plugins/marketplace.json']) {
    assert.equal(files[path].name, 'fantastic-game-starter');
    assert.deepEqual(files[path].plugins.map(({ name, source }) => [name, source]), [['fantastic-game-starter', './']]);
  }
  assert.ok(!existsSync(join(root, 'bin')), 'claude.ai refuses a plugin with bin/ at the top');
});

test('every command in a skill exists in the starter or runs from the plugin, and the skill says how', starter, () => {
  const own = ['build', 'check', 'sim', 'test:graphics'], portable = launch(root, root, 'list').stdout;
  for (const name of SKILLS) {
    const dir = join(root, '.claude/skills', name);
    const text = readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.md')).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
    const commands = [...text.matchAll(/npm run ([\w:]+)/g)].map((m) => m[1]).filter((c) => !(name === 'cloud-atlas' && c === 'sky'));
    for (const c of commands) assert.ok(own.includes(c) ? pkg.scripts[c] : portable.match(/[\w:]+/g).includes(c), `${name}: npm run ${c}`);
    const tools = [...text.matchAll(/(?<![\w/.])tools\/(?!bin\/)[\w/-]+\.\w+/g)].map((m) => m[0]).filter((f) => f !== 'tools/bots.ts' && f !== 'tools/sim.ts');
    for (const f of tools) assert.ok(existsSync(join(root, f)), `${name}: ${f}`);
    for (const [, path] of text.matchAll(/\$\{CLAUDE_SKILL_DIR\}\/([\w./-]+\.\w+)/g)) assert.ok(existsSync(join(dir, path)), `${name}: ${path}`);
    assert.doesNotMatch(text, /(node|cp) \.claude\/skills/, `${name}: a path that only exists in the starter`);
    if (commands.length || tools.length || text.includes('${CLAUDE_SKILL_DIR}'))
      assert.match(readFileSync(join(dir, 'SKILL.md'), 'utf8'), /^> `node "\$\{CLAUDE_SKILL_DIR\}\/\.\.\/\.\.\/tools\/run\.mjs" <name or tools\/file>/m, name);
  }
});

test('from the plugin a command reads and writes in the game, with the packages of the game', starter, (t) => {
  const plugin = installed(t), game = folder(t), before = readdirSync(plugin, { recursive: true }).sort();
  put(game, 'package.json', '{"name":"other","scripts":{}}');
  put(game, 'dist/a.js', 'x'.repeat(1000));
  put(game, 'src/main.js', 'new WebGLRenderer()');
  assert.match(launch(plugin, game, 'peso').stdout, /a\.js/);
  assert.match(launch(plugin, game, 'skills:plan', '--', '--task', 'rain').stdout, /cache with space\/plugin\/\.claude\/skills\/realistic-rain\/SKILL\.md/);
  assert.equal(launch(plugin, game, 'prompt', 'new', 'wet', 'the street looks dry').status, 0);
  assert.ok(existsSync(join(game, 'docs/briefs/wet.md')));

  const alone = launch(plugin, game, 'luz', 'a.png', 'b.png');
  assert.equal(alone.status, 4);
  assert.match(alone.stderr, /Missing in .*: sharp\.\nNothing was installed\. Ask the user first.*npm install --save-dev sharp@\^/);
  assert.match(launch(plugin, game, 'captura', 'x').stderr, /playwright-core, sharp, vite/);

  // A package of the game wins, also one that is only an ES module.
  put(game, 'node_modules/sharp/package.json', '{"name":"sharp","type":"module","exports":{"import":"./i.js"}}');
  put(game, 'node_modules/sharp/i.js', 'console.log("sharp of the game"); export default () => { throw new Error("stop"); };');
  assert.match(launch(plugin, game, 'luz', 'a.png', 'b.png').stdout, /sharp of the game/);
  put(game, 'node_modules/sharp/i.js', 'import "absent-inside";');
  assert.match(launch(plugin, game, 'luz', 'a.png', 'b.png').stderr, /absent-inside/, 'a broken package is not called missing');
  assert.deepEqual(readdirSync(plugin, { recursive: true }).sort(), before, 'nothing is written in the plugin');
});

test('the launcher refuses what is not a command of the skills', starter, (t) => {
  const game = folder(t);
  for (const name of ['../x.mjs', 'tools/../../x.mjs', '/etc/x.sh', 'nope', 'src/main.ts']) assert.match(launch(root, game, name).stderr, /unknown/, name);
  for (const name of ['sim', 'build', 'check', 'plugin', 'skills:sync', 'tools/preparar-nuvem.sh']) assert.match(launch(root, game, name).stderr, /no version for other projects/, name);
  assert.deepEqual(readdirSync(game), []);
});

test('a new game gets the whole base without the files of the plugin, and nothing is overwritten', starter, (t) => {
  const game = join(folder(t), 'new/game');
  createGame(root, game);
  for (const path of [...Object.keys(manifests()), 'tools/plugin.mjs', 'tests/plugin.test.mjs', 'node_modules', 'dist']) assert.ok(!existsSync(join(game, path)), path);
  assert.deepEqual(JSON.parse(readFileSync(join(game, 'package.json'), 'utf8')), { ...pkg, scripts: Object.fromEntries(Object.entries(pkg.scripts).filter(([name]) => name !== 'plugin')) });
  assert.deepEqual(readFileSync(join(game, 'src/main.ts')), readFileSync(join(root, 'src/main.ts')));

  writeFileSync(join(game, 'src/main.ts'), 'mine');
  assert.throws(() => createGame(root, game), /not empty/);
  assert.equal(readFileSync(join(game, 'src/main.ts'), 'utf8'), 'mine');
  const cloned = folder(t); mkdirSync(join(cloned, '.git'));
  assert.ok(createGame(root, cloned) > 300, 'a repository just created is empty');
  assert.throws(() => createGame(root, join(root, 'public/novo')), /inside the starter/);
});

test('no committed file is forgotten by the copy', starter, (t) => {
  let tracked;
  try { tracked = execFileSync('git', ['-C', root, 'ls-files', '-z'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\0').filter(Boolean); } catch { return t.skip('no git here'); }
  const { files, missing } = baseFiles(root), copied = new Set(files);
  assert.deepEqual(missing, []);
  const plugin = [...Object.keys(manifests()), ...LEFT, 'LICENSE'];
  assert.deepEqual(tracked.filter((path) => existsSync(join(root, path)) && !copied.has(path) && !plugin.includes(path)), [], `add it to BASE (${BASE.length} entries) or LEFT in new-game.mjs`);
});
