// Builds the plugin for Claude Code and Codex from the committed files: npm run plugin -- <new empty folder>
// The folder is a local marketplace for both. The hooks of prompt-first go in the two manifests.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const target = process.argv[2] && resolve(process.argv[2]);
if (!target) { console.error('Use: npm run plugin -- <new empty folder>'); process.exit(2); }
if (existsSync(target) && readdirSync(target).length) { console.error(`${target} is not empty`); process.exit(1); }
const git = (...args) => execFileSync('git', args, { maxBuffer: 1 << 30 });
const commit = git('rev-parse', 'HEAD').toString().trim(), name = 'fantastic-game-starter';
const version = `0.1.0-local.${commit.slice(0, 7)}`, files = {};
const put = (path, data) => { mkdirSync(dirname(join(target, path)), { recursive: true }); writeFileSync(join(target, path), typeof data === 'object' && !Buffer.isBuffer(data) ? JSON.stringify(data, null, 2) + '\n' : data); };

for (const path of git('ls-tree', '-r', '-z', '--name-only', 'HEAD', '--', '.agents', '.claude/skills', '.claude/tools', '.claude/licencas-plugin', 'tools', 'CREDITS.md', 'game-assets.json', 'package.json', 'package-lock.json').toString().split('\0').filter(Boolean)) {
  const data = git('show', `HEAD:${path}`);
  files[path] = createHash('sha256').update(data).digest('hex');
  put(`starter/${path}`, data);
}
const description = `Fantastic Game Starter - original skills from dellanio/${name} ${commit}`;
for (const agent of ['claude', 'codex']) {
  put(`starter/.${agent}-plugin/plugin.json`, { name, version, description, skills: './.claude/skills/', hooks: `./.claude/skills/prompt-first/hooks/${agent}.json` });
}
put('starter/SOURCE.json', { commit, repository: `https://github.com/dellanio/${name}`, files });
put('.claude-plugin/marketplace.json', { name: 'dellanio-starter-local', owner: { name: 'dellanio' }, plugins: [{ name, source: './starter', version, description }] });
put('.agents/plugins/marketplace.json', { name: 'dellanio-starter-local', interface: { displayName: 'Dellânio Starter Local' }, plugins: [{ name, source: './starter', policy: { installation: 'AVAILABLE', authentication: 'ON_INSTALL' }, category: 'Productivity' }] });
console.log(`${version}: ${Object.keys(files).length} files in ${target}`);
