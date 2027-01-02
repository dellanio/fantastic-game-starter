// The plugin for Claude Code and Codex. The repository itself is the plugin and its marketplace: the manifests at the root point to .claude/skills.
//   npm run plugin                       writes the four manifests. Raise VERSION first: an installed plugin only updates when it changes
//   npm run plugin -- --check            fails when one is missing or outdated
//   npm run plugin -- <new empty folder> a local marketplace with the committed files, to try a version before publishing it
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { SKILLS } from '../.claude/tools/lib/rules.mjs';

export const VERSION = '0.2.0';
const name = 'fantastic-game-starter', displayName = 'Fantastic Game Starter', owner = 'dellanio';
const repository = `https://github.com/${owner}/${name}`;
const description = `${SKILLS.length} skills to build, fix and prove realistic 3D browser games in Three.js, and a base project for a new one.`;
const keywords = ['game', 'threejs', 'webgpu', 'webgl', '3d', 'browser-game'];

/** Path -> text of every manifest. */
export function manifests({ version = VERSION, source = './', marketplace = name, marketplaceName = displayName } = {}) {
  const plugin = (agent, more) => ({ name, version, description, author: { name: owner, url: `https://github.com/${owner}` }, homepage: repository, repository, keywords,
    skills: './.claude/skills/', hooks: `./.claude/skills/prompt-first/hooks/${agent}.json`, ...more });
  const files = {
    '.claude-plugin/plugin.json': plugin('claude', {}),
    '.claude-plugin/marketplace.json': { name: marketplace, owner: { name: owner }, metadata: { description }, plugins: [{ name, source, description, version, category: 'development' }] },
    '.codex-plugin/plugin.json': plugin('codex', { interface: { displayName, shortDescription: 'Realistic 3D browser games in Three.js', longDescription: description, developerName: owner, category: 'Productivity', websiteURL: repository } }),
    '.agents/plugins/marketplace.json': { name: marketplace, interface: { displayName: marketplaceName }, plugins: [{ name, source, policy: { installation: 'AVAILABLE', authentication: 'ON_INSTALL' }, category: 'Productivity' }] },
  };
  return Object.fromEntries(Object.entries(files).map(([path, data]) => [path, JSON.stringify(data, null, 2) + '\n']));
}

/** Manifests that are missing or differ from the script. */
export const outdated = (root) => Object.entries(manifests()).filter(([path, text]) =>
  !existsSync(join(root, path)) || readFileSync(join(root, path), 'utf8').replaceAll('\r\n', '\n') !== text).map(([path]) => path);

function main([argument]) {
  const root = join(import.meta.dirname, '..');
  const put = (folder, path, data) => { mkdirSync(dirname(join(folder, path)), { recursive: true }); writeFileSync(join(folder, path), data); };
  if (argument === '--check') {
    const wrong = outdated(root);
    if (wrong.length) { console.error(`Missing or outdated: ${wrong.join(', ')}. Run npm run plugin`); process.exitCode = 1; }
    return;
  }
  if (!argument) {
    for (const [path, text] of Object.entries(manifests())) put(root, path, text);
    console.log(`${name} ${VERSION}: ${Object.keys(manifests()).join(', ')}`);
    return;
  }
  if (argument.startsWith('-')) { console.error('Use: npm run plugin [-- --check | <new empty folder>]'); process.exitCode = 2; return; }
  const target = resolve(argument);
  if (existsSync(target) && readdirSync(target).length) { console.error(`${target} is not empty`); process.exitCode = 1; return; }
  const git = (...args) => execFileSync('git', args, { cwd: root, maxBuffer: 1 << 30 });
  const commit = git('rev-parse', 'HEAD').toString().trim(), version = `${VERSION}-local.g${commit.slice(0, 7)}`, files = {};
  const texts = manifests({ version, source: './starter', marketplace: 'dellanio-starter-local', marketplaceName: `${displayName} (local)` });
  for (const path of git('ls-tree', '-r', '-z', '--name-only', 'HEAD').toString().split('\0').filter(Boolean)) {
    if (path in texts) continue;
    const data = git('show', `HEAD:${path}`);
    files[path] = createHash('sha256').update(data).digest('hex');
    put(target, `starter/${path}`, data);
  }
  for (const [path, text] of Object.entries(texts)) put(target, path.endsWith('marketplace.json') ? path : `starter/${path}`, text);
  put(target, 'starter/SOURCE.json', JSON.stringify({ commit, repository, files }, null, 2) + '\n');
  console.log(`${version}: ${Object.keys(files).length} files in ${target}`);
}

if (import.meta.main) main(process.argv.slice(2));
